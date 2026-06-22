# Cockpit dev — Plan

## Décisions arrêtées
- Pas de Postgres/Prisma au MVP → Repository interfaces in-memory, swap facile
- Pas de Redis → `setInterval` polling simple
- Auth daemon : token statique par workspace (Option A)
- Providers : GitLab + Jira
- Daemon : Node/TS (Bun packaging en fin de projet)

## Tranches

### ✅ Tranche 0 — Scaffolding
- [x] Monorepo pnpm + Turborepo
- [x] `tsconfig.base.json` strict
- [x] Package `shared` : schémas Zod WS + Repository interfaces + domain types
- [x] Stubs apps (control-plane, dashboard, daemon)
- Verify : `pnpm build` vert, types `shared` importables

### ✅ Tranche 1 — Canal WS daemon ↔ control-plane + spawn tmux
- [x] NestJS bootstrap + DaemonWsService (WS raw, auth par SHA256 token)
- [x] Daemon : connexion sortante WSS + reconnect exponentiel (1s→30s)
- [x] Commande `open_session` de bout en bout
- [x] Daemon : écrit `.claude/task-context.md` → tmux → lance `claude` avec CLAUDE_CONFIG_DIR
- [x] Observer : `tmux capture-pane` → push `session_output` → strip ANSI → excerpt 500 chars
- Verify : ✅ testé en live — tmux `task-TEST-42` créé, pid 12337, output_excerpt mis à jour

### ✅ Tranche 2 — Providers polling (Git + Tickets)
- [ ] GitLab client : poll MRs + pipeline status (setInterval 2min)
- [ ] Jira client : poll tickets assignés (setInterval 2min)
- [ ] Normalisation → modèles partagés
- [ ] In-memory store (implémentation des Repository interfaces)
- Verify : MRs et tickets apparaissent via GET /api/daily

### ✅ Tranche 3 — Écrans dashboard (UI)
- [x] Design system Helm v2 (fonts, couleurs, composants) — Geist + tokens #f5f6f8 / #6366f1
- [x] Layout TopBar (logo, workspace, nav, recherche, notifs, avatar)
- [x] Écran Daily — colonnes CI/MR/Tickets/Sessions + mode flux
- [x] Écran Repos — regroupement par repo, expand/collapse, search
- [x] Écran Sessions actives — filtres par statut, output_excerpt, timer
- [x] DetailDrawer — contexte injecté + bouton "Lancer une session Claude"
- [x] Bouton "Lancer la session IA" → POST /api/sessions/open
- Verify : 3 pages HTTP 200, tsc --noEmit vert

### ✅ Tranche 4 — SSE output live
- [x] `Subject<{workspace_id, event}>` dans SessionsService — émis à chaque daemon event
- [x] `streamForWorkspace(id)` → Observable<MessageEvent> filtré par workspace
- [x] `@Sse('stream')` sur `GET /api/sessions/stream?workspace_id=` dans SessionsController
- [x] Hook `useSseStream(workspaceId, onEvent)` côté dashboard — EventSource + reconnect 3s
- [x] Page Sessions branchée : `session_output` patch output_excerpt en live, `session_updated` patch statut
- [x] Output affiché dans terminal sombre (dark box) avec curseur clignotant + timer live
- Verify : tsc --noEmit vert CP + dashboard, page /sessions HTTP 200

## Ajouter Prisma plus tard (checklist)
1. `pnpm add prisma @prisma/client` dans control-plane
2. Écrire `prisma/schema.prisma` (mapper les types de `shared/models.ts`)
3. Implémenter `PrismaSessionRepository implements SessionRepository`
4. Implémenter `PrismaWorkspaceRepository implements WorkspaceRepository`
5. Rebind dans le module NestJS (`{ provide: SESSION_REPOSITORY, useClass: PrismaSessionRepository }`)
6. Rien d'autre à toucher — les services appellent les interfaces, pas les implémentations
