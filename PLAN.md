# Cockpit v2 — Plan

## Décisions arrêtées
- Pas de Postgres/Prisma → in-memory, swap facile plus tard
- Pas de Redis → `setInterval` polling simple
- Providers : GitLab + Jira
- **Pas de daemon/supervision** → launcher local ~80 lignes (fire-and-handoff)
- 1 seul écran dashboard, 4 sections fixes, pas de scoring
- Design doc : `docs/plans/2026-06-22-pivot-design.md`

## Tranches

### ✅ Tranche 0 — Scaffolding
- [x] Monorepo pnpm + Turborepo, tsconfig strict, package shared, stubs apps

### ✅ Tranche 1–4 (v1) — Archivé
Implémentation daemon+tmux+SSE terminée mais abandonnée — trop lourde, inutile.
Voir git log pour l'historique.

---

## v2 — À implémenter

### Tranche A — Nettoyage
- [ ] Supprimer `apps/daemon/`
- [ ] Supprimer `sessions.*`, `daemon.*` du control-plane
- [ ] Supprimer `shared/ws-commands.ts` + `ws-events.ts`
- [ ] Supprimer écrans `/sessions` et `/repos` du dashboard
- Verify : `pnpm build` vert, `tsc --noEmit` vert

### Tranche B — Control-plane : vue agrégée
- [ ] Client GitLab : poll MRs assignées + pipeline status (setInterval 2min)
- [ ] Client Jira : poll tickets assignés (setInterval 2min)
- [ ] Endpoint `GET /api/view` → `{ myMrs, pendingReview, myTickets, brokenPipelines }`
- [ ] Endpoint `POST /api/launch` → proxy vers launcher local
- Verify : `curl /api/view` retourne les 4 sections avec données réelles

### Tranche C — Launcher
- [ ] `apps/launcher/src/main.ts` : serveur HTTP local, `POST /launch { repo, branch, ticket }`
- [ ] Auth token partagé (même mécanique qu'avant)
- [ ] Ouvre iTerm2 via osascript avec `claude "bosse sur <ticket>"`
- Verify : POST manuel → iTerm s'ouvre avec Claude lancé sur le bon repo/branche

### ✅ Tranche D — Dashboard refonte
- [x] 1 seul écran avec 4 sections fixes (myMrs / pendingReview / myTickets / brokenPipelines)
- [x] Polling `GET /api/view` toutes les 30s
- [x] Bouton `Lancer ▶` sur chaque row → POST launcher local
- [x] Sections vides masquées
- Verify : `pnpm build` vert 4/4

## Déploiement futur (checklist)
- Le launcher reste toujours local (touche la machine)
- Le control-plane est déployable tel quel (zéro side-effect OS)
- Ajouter Prisma : voir section archivée dans l'ancien PLAN
