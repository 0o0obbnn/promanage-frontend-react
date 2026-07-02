# CLAUDE.md

This file guides Claude Code (and the team) when working in `promanage-frontend-react`.

> This is the **active React frontend**. The legacy Vue 3 + ant-design-vue frontend is at `../promanage-frontend` (kept for feature reference only). The rewrite has already ported most of the old skeleton — **including several of the old version's worst designs** (see "Ported debt" below). The full audit, with `file:line` evidence and a phased roadmap, is in **`docs/ARCHITECTURE-REVIEW.md`** — read it before large changes.
> Communicate with the user in **Chinese (中文)**.

## Commands

```bash
npm run dev          # Vite dev server on http://localhost:5173 (proxies /api → :8080)
npm run build        # tsc (type-check) THEN vite build — type errors fail the build
npm run type-check   # tsc --noEmit
npm run lint         # eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0
npm run test         # vitest
npx vitest run path/to/file.test.ts
npx playwright test  # E2E (requires dev server)
```

`--max-warnings 0` is already the gate — keep it at zero (the Vue repo tolerated **620** warnings; do not regress to that). `tsconfig.app.json` is already `strict` + `noUncheckedIndexedAccess` + `noUnusedLocals/Parameters` — keep them on. Path alias `@/*` → `src/*`.

## Backend contract

Web client for `../promanage-backend`. Dev proxies `/api` → `http://localhost:8080` (`vite.config.ts`). `request.ts` uses `withCredentials` + XSRF cookie/header and unwraps the `ApiResponse` envelope on **`code === 200`** (backend `ResultCode.SUCCESS = 200`; never `0`). OpenAPI: `../promanage-backend/docs/04-接口/openapi.yaml`. Per-domain endpoints live in `src/api/modules/*.ts` (one file per backend controller).

## Target architecture (what the rewrite SHOULD be)

Data flow is **Component → query/mutation hook → `api/modules` → `request.ts`**. Two state systems, strictly separated:

- **Server state → TanStack Query.** Lists/details = `useQuery` keyed by params; writes = `useMutation` + `invalidateQueries` (or `setQueryData` for optimistic). The `QueryClientProvider` is already in `App.tsx` — **but no code uses it yet (0 `useQuery`/`useMutation`)**. New data access MUST go through Query hooks, not stores.
- **Client state → Zustand.** Only UI/ephemeral state: selected ids, view mode, drag state, unsubmitted filters, theme, locale, role-preview. **Never cache server lists/entities in a Zustand store.**
- **URL state → search params** for shareable filters/sort/pagination/active tab.

### Boundaries & error handling (the two rules the Vue version broke)

1. **Validate at the boundary, ban `any`/`as`.** Add **Zod** (not yet installed). Per resource: `zod schema → z.infer type → adapter (wire⇄domain) → queryFn`. Envelope is `ApiResponse<T = unknown>` — never `any`. No runtime type guards exist today; `get<T>()` is currently an unchecked assertion (same hole as Vue). React src already has `any`=8 / `as`=35 — drive both toward 0.
2. **One error-presentation layer.** `request.ts` must only normalize errors into a typed `ApiError` and throw — **it must NOT call `showError`** (it currently does, ported from Vue). Unexpected errors → a global `QueryCache.onError`/`MutationCache.onError` with a `meta: { silent: true }` opt-out. Expected domain errors → handled in the component. The `Result<T,string>` type (`types/result.ts`) is fine ONLY for expected domain outcomes; it is NOT an excuse for the interceptor or a store to toast.

## Roles, permissions & routing

- **Role model is decided (2026-06-12): RBAC is the permission authority; personas (PM/Dev/QA/Exec…) are *derived workbench views*, not permission roles.** See `docs/REACT-REWRITE-SCOPE.md` §1. Define roles as a **string-literal union** (not a TS `enum`); include only roles with a real permission surface + UI. The Vue `UserRole` enum had duplicate values (`TESTER='QA'`) and ghost roles (`VIEWER`, a second PM) — do not reproduce. **Caveat:** the backend role authority isn't canonicalized yet (`tb_role` has no prod seed; `ROLE_*` codes overlap/duplicate), so normalize backend `roleCode` → the FE union in a **boundary adapter** (Zod-validated) — never `roleCode.substring(5)`.
- **One permission vocabulary** shared by routes, nav, and components (Vue had three divergent sets). One canonical permission per action.
- Guards (`src/routes/guards.tsx`): keep them small and composable (`requireAuth` / `requirePermissions` / `requireRoles`). Decide **AND vs ANY explicitly per route** (Vue silently used ANY). Centralize the SUPER_ADMIN bypass in **one** predicate (Vue appended it to every route's role list).
- `hooks/useEffectiveRole.ts` already implements `previewRole ?? userRole` — good, keep it as the single source. Derive any `activeRole` from it in one place; never set it imperatively in leaf components (Vue did this in `onMounted`, inconsistently).

## Workbenches, layout & theme

- **Workbenches must be config-driven**, not one bespoke page per role. Today there are **11 workbench files (~3,500 LOC)** ported from Vue, including dead `PMWorkbench.tsx` (642L) and ghost `ViewerWorkbench.tsx` (47L). Target: **one `<Workbench>` shell** (header + grid + loading/empty/skeleton + optional DnD) + a per-role **config** (`{ widgets: WidgetSpec[] }`); each widget a small data-driven component.
- **Layout**: `DefaultLayout` → chassis `AppShell` (`src/layouts/chassis/`). This is the one layout system (Vue had two behind a flag) — keep it single.
- **Theme**: one controller writes `data-theme` + `data-role` (use the installed `next-themes`); never let multiple effects fight over them (Vue had 3 writers + case mismatches). Role accent comes from a **token** (`data-role → --role-accent`), never per-role forked CSS/button classes. Define the full surface scale for every theme (Vue left `--surface-elevated` undefined in dark mode).

## Component organization

- `components/ui/*` — headless/base primitives (Radix + `class-variance-authority` + `utils/cn.ts`). No business logic.
- `components/<domain>/*` — business components, grouped by domain.
- Page-private components live beside the page (`pages/<area>/components/*`, as `AIDraftOverlay/` already does — good).
- Keep files focused (< ~300–400 lines). Vue had 14+ SFCs over 600 lines (up to 1509); do not recreate mega-components.

## Ported debt — FIX, do not copy (verified in this repo)

These were carried over from Vue and currently embody the anti-patterns from the audit. Treat as tech-debt to remediate, not as the pattern to follow:

- `src/api/request.ts` — calls `showError` in the interceptor (remove; see error rule above).
- `src/utils/requestDeduplication.ts` (85L) — broken "dedup" that is actually last-wins cancellation (drops the first caller's data). **Delete it**; TanStack Query dedups by `queryKey` natively.
- `src/utils/tokenRefreshManager.ts` (95L) — dual concurrency path with a subscriber-stranding race. Collapse to a single module-level `refreshPromise` all 401s await (~15 lines).
- `src/stores/useAgentStore.ts` (**712L**) — the Vue agent "god store" (mock AI simulation) ported nearly verbatim. Do not build on it; isolate the demo behind a flag returning fixtures through the query layer, real agent state via Query + a thin slice.
- `src/services/notification.ts` (64L) **and** `src/services/notificationService.ts` (118L) — two overlapping notification services; consolidate to one `toast`/`useConfirm` primitive (the app uses `sonner`).
- `src/config/menuConfig.ts` — single nav source is good, but in Vue its permission strings diverged from routes; reconcile to the one permission vocabulary and only list nav whose routes exist.
- **TanStack Query unused (0 call sites)** and **Zod not installed** — the two highest-leverage patterns are set up but not adopted. Adopt them as you touch each domain.

## Quality gates

- ESLint: keep `--max-warnings 0`; add and set to **error**: `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-non-null-assertion`, `@typescript-eslint/consistent-type-assertions`, and `no-restricted-imports` to forbid components/pages importing `@/api/*` directly (Vue had 31 such leaks — go through hooks).
- No `console.*` in committed code (Vue had 239); use a logger or remove.
- Tests: prefer testing pure logic (adapters, hooks, utils) and component behavior (Testing Library). Don't lower coverage gates to pass.
