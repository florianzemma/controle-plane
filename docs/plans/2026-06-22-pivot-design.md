# Pivot design — Cockpit v2

## Contexte

Le cockpit v1 avait deux responsabilités : agréger GitLab+Jira **et** lancer/superviser des sessions Claude via tmux. La partie supervision (daemon WS, `capture-pane`, SSE output, écran Sessions actives) s'est révélée lourde et inutile — Claude Code a déjà le MCP Jira + CLI GitLab, il récupère le contexte seul.

**Pivot : on garde l'agrégation, on supprime la supervision, on simplifie le launch.**

## Produit cible

Un seul écran, 4 sections fixes, 1 clic → terminal iTerm s'ouvre avec Claude déjà lancé sur le bon ticket. Le cockpit ne sait pas ce que Claude fait ensuite.

## Architecture

Trois processus aux responsabilités étanches :

```
┌─────────────┐   HTTP (data)    ┌──────────────────────┐
│  dashboard  │ ───────────────▶ │  control-plane       │
│  (Next.js)  │                  │  (NestJS)            │
│             │   HTTP (launch)  │  poll GitLab + Jira  │
│             │ ────────┐        │  API /api/daily      │
└─────────────┘         │        └──────────────────────┘
                        ▼            déployable en prod
               ┌──────────────────┐
               │  launcher        │  toujours local
               │  apps/launcher   │
               │  POST /launch    │
               │  → cd repo       │
               │  → git checkout  │
               │  → open iTerm    │
               └──────────────────┘
```

- **control-plane** : poll + agrégation + calcul vue + API. Aucun side-effect OS. Déployable tel quel plus tard.
- **launcher** : seul à toucher la machine (filesystem, git, iTerm). Reste local par nature. Auth par token partagé `.env.local`.
- **dashboard** : parle au control-plane pour les données, au launcher pour les clics « Lancer ▶ ».

## Écran principal — 4 sections fixes

```
┌─ MES MRs OUVERTES ──────────────────────────────────────────┐
│  !212  Fix auth token refresh    backend-api  🔴 Pipeline    │
│  !198  Add pagination            frontend     ✅ Vert         │
│                                              [ Lancer ▶ ]    │
├─ EN ATTENTE DE MA REVIEW ───────────────────────────────────┤
│  !215  Refactor billing module   billing-api                 │
│  !209  Update deps               shared-lib                  │
├─ MES TICKETS EN COURS ──────────────────────────────────────┤
│  PROJ-456  Fix auth token        In Progress                 │
│  PROJ-423  Dashboard perf        In Review                   │
├─ PIPELINES CASSÉS ──────────────────────────────────────────┤
│  feat/auth-refresh   backend-api   échec depuis 18 min       │
└─────────────────────────────────────────────────────────────┘
```

- Sections vides = masquées.
- Chaque ligne = clic détail + bouton `Lancer ▶`.
- Pas de scoring, pas d'algo — ordre alphabétique dans chaque section.

## Flux "Lancer ▶"

1. Dashboard : `POST launcher:PORT/launch { repo, branch, ticket }`
2. Launcher :
   ```bash
   cd ~/repos/<repo>
   git fetch && git checkout <branch>
   osascript → ouvre iTerm avec : claude "bosse sur <ticket>"
   ```
3. Claude récupère le ticket via MCP Jira + contexte GitLab seul.
4. Le cockpit ne surveille rien. L'item disparaît/bouge naturellement au prochain poll GitLab/Jira.

## Ce qu'on supprime du code v1

| Supprimé | Pourquoi |
|---|---|
| `apps/daemon/` (package entier) | Remplacé par `apps/launcher` (~80 lignes) |
| `DaemonWsService` + `daemon.module.ts` | Plus de WS entrant |
| `SessionsService` + `SessionsController` + SSE | Plus de supervision |
| `session.repository.ts` | Plus d'état de session |
| `sessions.module.ts` | idem |
| `shared/ws-commands.ts` + `ws-events.ts` | Schémas WS obsolètes |
| Hook `useSseStream` | Plus de SSE |
| Écran `/sessions` dashboard | Remplacé par 1 écran unique |
| Écrans `/repos` et `/daily` séparés | Fusionnés en 1 écran |

## Ce qu'on garde

- Tranche 0 : monorepo, tsconfig, package shared (models.ts)
- Tranche 2 : clients GitLab + Jira, polling, in-memory stores
- Tranche 3 (partiel) : design system, TopBar, DetailDrawer

## Plan d'implémentation

### Tranche A — Nettoyage
- Supprimer `apps/daemon/`
- Supprimer `sessions.*`, `daemon.*` du control-plane
- Nettoyer `shared` (supprimer ws-commands, ws-events)
- Verify : `pnpm build` vert

### Tranche B — Control-plane : vue agrégée
- Implémenter les clients GitLab + Jira (poll 2min)
- Endpoint `GET /api/view` → `{ myMrs, pendingReview, myTickets, brokenPipelines }`
- Endpoint `POST /api/launch` → proxy vers launcher
- Verify : curl retourne les 4 sections

### Tranche C — Launcher
- `apps/launcher/src/main.ts` : serveur HTTP local, `POST /launch`
- Auth token partagé
- Ouvre iTerm avec la commande claude
- Verify : clic depuis terminal → iTerm s'ouvre

### Tranche D — Dashboard refonte
- 1 seul écran avec les 4 sections
- Polling `GET /api/view` toutes les 30s
- Bouton `Lancer ▶` → POST launcher
- Verify : écran complet, tsc --noEmit vert
