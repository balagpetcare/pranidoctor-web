# Larkon admin migration — route checklist

Global (applies to every route via the shell, not per page): Larkon tokens (orange primary, grays), sidebar, topbar, breadcrumb, `AdminPageHeader` (Larkon page head), `AdminTable`, `AdminBadge`, `AdminActionButton`, `AdminFormSection`, `AdminModal`, `AdminPagination`.

Status key: `header` = page uses AdminPageHeader; `no-header` = page delegates to a component (check inside); `unavailable-stub` = backend API missing, page shows AdminModuleUnavailable.


| Route | Status | Evidence / gaps |
|---|---|---|
| /admin/ | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/access-denied | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-ops/analytics | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/api-keys | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/failover | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/feed-intelligence | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/feed-intelligence/ingredients | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/feed-intelligence/ingredients/[entityId]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/feed-intelligence/ingredients/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/feed-intelligence/toxic-alerts | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/feed-intelligence/toxic-alerts/[entityId]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/feed-intelligence/toxic-alerts/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/governance | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/health | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-ops/knowledge | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/logs | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-ops/marketplace | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/models | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-ops/operations | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/prompts | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-ops/providers | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-ops/readiness | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-ops/risk | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/routes | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-ops/settings | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-technician-complaints | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-technicians | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-technicians/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-technicians/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-technicians/applications | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/ai-technicians/applications/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/ai-technicians/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/analytics | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/analytics/doctors | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/analytics/farmers | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/analytics/geography | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/analytics/livestock | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/analytics/revenue | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/analytics/system | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/animals | Completed | Filter + empty state verified; tablet 820px no overflow. |
| /admin/appointments | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/areas | Completed | List, filters, pagination verified earlier; mobile no overflow. |
| /admin/areas/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/areas/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/audit | Completed | Auth-audit list works after import fix (API 200 with filter). |
| /admin/billing | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/billing/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/cases | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/customers | Completed | List/search/pagination verified; mobile 390px no overflow. |
| /admin/dev-tools/otp-logs | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/doctors | Completed | Search → empty state → reset verified; breadcrumb/nav active OK. |
| /admin/doctors/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/doctors/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/doctors/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/farm-setup | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-catalog | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-catalog/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-catalog/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-ecosystem | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/analytics | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/categories | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/inventory | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/items | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/items/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-ecosystem/items/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-ecosystem/livestock | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/moderation | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/nutrition | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/recommendations | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/seed | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/vendors | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/feed-ecosystem/vendors/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-ecosystem/vendors/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-items | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-items/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/feed-items/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/knowledge-hub | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/knowledge-hub/categories | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/knowledge-hub/categories/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/knowledge-hub/categories/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/knowledge-hub/posts | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/knowledge-hub/posts/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/knowledge-hub/posts/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/knowledge-hub/posts/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/launch-ops | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/livestock-breeds | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/livestock-breeds/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/livestock-breeds/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/locations | Completed | Card dashboard verified earlier. |
| /admin/locations/missing-coords | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/locations/pending-verification | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/notifications | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/partner-fees | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/partner-verifications | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/partner-verifications/[role]/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/prescriptions | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/prescriptions/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/reports | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/semen-providers | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/semen-providers/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/semen-providers/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/semen-service-templates | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/semen-service-templates/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/semen-service-templates/[id]/edit | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/semen-service-templates/new | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/service-approvals | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/service-catalog | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/service-categories | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/service-media | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/service-requests | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/service-requests/[id] | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/service-reviews | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings | Partially Completed | Opened in browser: renders, header/breadcrumb/sidebar-active OK, no error state, no desktop overflow. Forms, filters, modals/drawers and CRUD NOT exercised. |
| /admin/settings/ai-compliance | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings/ai-disclaimer | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings/ai-escalation-disclosure | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings/billing | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings/emergency-limitation | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings/legal | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings/permissions | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings/roles | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/settings/vet-disclaimer | Not Tested | Only HTTP 200 (SSR) confirmed; not opened in browser. |
| /admin/users | Completed | List, search, role/status filters, pagination verified against live API. |

## Status summary (browser pass, 2026-11-08)
- Completed: 7
- Not Tested: 77
- Partially Completed: 40
- Blocked: 0 (the 4 former stubs now have read-only APIs).
- Session expired mid-audit (`session_invalid`); remaining routes need the user to sign in again.


## Phase 3 — dialog system
- `AdminModal` (form modal), `AdminConfirmDialog` (built on AdminModal), `AdminDrawer` (right-side details/form drawer, full-width on mobile), `AdminPagination` — exported from `components/admin-ui`.
- Existing bespoke overlays (ApplicationReviewPanel, PartnerVerificationQueue, SemenTemplateMediaSection, ServiceInstance* , ImageCropperModal) are preserved; migrating them onto AdminModal/AdminDrawer is not done yet.

## Phase 4 — API audit (static)
- Scanned every `/api/admin/...` literal used by frontend code against `src/app/api/admin/**/route.ts` (231 proxy routes). No frontend call lacked a proxy route (remaining hits were template-string artifacts of the scan, or example paths in comments/tests).
- Not verified: backend-side auth/validation per endpoint, response shapes, pagination/filter behaviour (requires running backend + sign-in).
- The 4 former stubs (users, customers, animals, audit/auth) were investigated: Prisma models exist (User, CustomerProfile, AnimalProfile, AuthAuditEvent) but no admin routes did. Read-only list endpoints were added (see Phase 4b).

## Phase 2b — route status after this pass
- Done with page-specific work: /admin (dashboard), /admin/locations, /admin/areas(+new,[id]/edit), /admin/login, /admin/users, /admin/customers, /admin/animals, /admin/audit (auth audit list).
- Global: `(dashboard)/loading.tsx` adds a route-level loading state to every module; `admin/error.tsx` already provides the error state; breadcrumbs come from the shell.
- **Not done / not verifiable here:** per-route visual review of the remaining ~110 routes (filters, forms, responsive layout). These need the browser pane signed in; no route outside the list above can be called "complete".

## Phase 3b — overlay migration decisions
| Component | Decision |
|---|---|
| PartnerVerificationQueue action dialog | Migrated to `AdminModal` (busy-guard kept: Esc/backdrop ignored while submitting) |
| ApplicationReviewPanel (preview + action dialog) | Kept: bespoke aria-labelledby/describedby wiring, busy-guard and large image preview; migrate only with browser regression testing |
| SemenTemplateMediaSection / ImageCropperModal | Kept: cropper editor with own enter animations and focus handling, not a form modal |
| ServiceInstanceActionSheet | Kept: bottom sheet on mobile (different pattern) |
| ServiceInstanceMediaGallery | Kept: full-screen lightbox |
| ServiceInstancesReviewConsole drawer | Kept: enterprise drawer with own animation; candidate for `AdminDrawer` later |

## Phase 4b — new backend endpoints (pranidoctor-backend, read-only, `requireAdminPanelApiAccess`, zod-validated query, limit<=100)
- `GET /api/admin/users` (role, status, q) — never selects passwordHash
- `GET /api/admin/customers` (q) — with animal/farm counts
- `GET /api/admin/animals` (q, species, active)
- `GET /api/admin/audit/auth` (q, action, channel) — metadata field is not returned
Web proxies and pages added. Not run against a live DB from the sandbox.

## Defects found and fixed in this pass
1. Backend: 45 route files imported modules with one `../` too few (e.g. `routes/admin/feed-items`, `ai-ops/*`, `vendors`, `launch`) -> `ROUTE_MODULE_LOAD_FAILED` on /admin/feed-ecosystem/items. Paths corrected (working tree; files already carried the user's uncommitted edits, so NOT committed). 2 mobile imports remain unresolvable (`feed-analytics`, `feed-recommendation` paths).
2. Web: sidebar had no section for the `feed-ecosystem` nav group, so Feed/Products routes were unreachable from the menu. Added `sec-feed` to `admin-nav-sections.ts`.
3. Web: mobile topbar title was an `<h1>` (duplicate with page title) -> `<p>`.
4. Web: `/admin/ai-ops` breadcrumb read "ড্যাশবোর্ড > ড্যাশবোর্ড" -> nav label "এআই সেন্টার".
5. Backend: auth-audit route imported the wrong symbol (fixed earlier, `35a6cd8`).

## Backend TypeScript errors (tsc -p tsconfig.json, 885 error lines)
- `src/legacy/web/routes/**` is EXCLUDED from tsc in tsconfig.json, so route files (including the 4 new ones and the broken imports above) are never type-checked; only runtime requests caught those defects.
- By area: legacy/web/lib 363 (pre-existing, e.g. admin-ai-technician-applications, doctor-service-requests, admin-semen), modules/ai/* about 470 (medicine 185, feed-advisor 176, feed-knowledge 57, uvkg 29, feed 17), auth/compat 19, other modules about 30.
- Introduced by Larkon work: 0 (no error in admin-directory service, admin-areas, dashboard page-data).
- Top codes: TS2835 (missing .js extension) 120, TS2322 113, TS2339 107, TS2307 95, TS2379 82, TS6133 69. Nothing suppressed.

## Final-audit pass (2026-11-08, afternoon) — status
- Browser session was signed out (`/admin` redirects to login); no further routes could be verified. Counts unchanged: Completed 7, Partially Completed 40, Not Tested 77, Blocked 0.
- Mobile imports: `mobile/analytics/livestock/dashboard` fixed (path depth). `mobile/recommendations/daily` imports `modules/feed-recommendation/index.js`, which does not exist (the module only has `engine/`; `accept` and `preview` routes also depend on it) — **blocked on missing backend module**, not invented. Mobile endpoints could not be requested (need a mobile customer token).
- Security: `tmp-session-check.mjs` contained a hardcoded admin email + 10-char literal password, committed in git history and also present in `prisma/seed-demo.ts` and `docs/SEED_DISCOVERY.md` (demo seed). The admin account exists in the dev DB, so treat it as possibly active. Script now reads `PD_CHECK_EMAIL` / `PD_CHECK_PASSWORD` from env (backend commit 4c1c46d). The old value remains in history: rotate the password and decide on history rewrite before any push.
- Type-check coverage: backend `npm run typecheck:admin-routes` (tsconfig.routes.json) covers the 4 new endpoints, dashboard page-data and areas bulk/[id]/sync; 0 errors in route files, 7 transitive baseline errors elsewhere. Baseline errors in `areas/route.ts:201` and `feed-items/route.ts:29` are excluded by design and unfixed.
