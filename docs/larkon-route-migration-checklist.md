# Larkon admin migration — route checklist

Global (applies to every route via the shell, not per page): Larkon tokens (orange primary, grays), sidebar, topbar, breadcrumb, `AdminPageHeader` (Larkon page head), `AdminTable`, `AdminBadge`, `AdminActionButton`, `AdminFormSection`, `AdminModal`, `AdminPagination`.

Status key: `header` = page uses AdminPageHeader; `no-header` = page delegates to a component (check inside); `unavailable-stub` = backend API missing, page shows AdminModuleUnavailable.

| Route | Static analysis | Bespoke Larkon work | Browser-verified |
|---|---|---|---|
| /admin/ | no-header | shell-level only | pending (needs user sign-in) |
| /admin/access-denied | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/analytics | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/api-keys | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/failover | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/feed-intelligence | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/feed-intelligence/ingredients | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/feed-intelligence/ingredients/[entityId]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/feed-intelligence/ingredients/new | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/feed-intelligence/toxic-alerts | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/feed-intelligence/toxic-alerts/[entityId]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/feed-intelligence/toxic-alerts/new | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/governance | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/health | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/knowledge | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/logs | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/marketplace | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/models | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/operations | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/prompts | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/providers | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/readiness | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/risk | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/routes | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-ops/settings | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-technician-complaints | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-technicians | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-technicians/[id] | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-technicians/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/ai-technicians/applications | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-technicians/applications/[id] | no-header | shell-level only | pending (needs user sign-in) |
| /admin/ai-technicians/new | header | shell-level only | pending (needs user sign-in) |
| /admin/analytics | no-header | shell-level only | pending (needs user sign-in) |
| /admin/analytics/doctors | no-header | shell-level only | pending (needs user sign-in) |
| /admin/analytics/farmers | no-header | shell-level only | pending (needs user sign-in) |
| /admin/analytics/geography | no-header | shell-level only | pending (needs user sign-in) |
| /admin/analytics/livestock | no-header | shell-level only | pending (needs user sign-in) |
| /admin/analytics/revenue | no-header | shell-level only | pending (needs user sign-in) |
| /admin/analytics/system | no-header | shell-level only | pending (needs user sign-in) |
| /admin/animals | no-header, unavailable-stub | shell-level only | pending (needs user sign-in) |
| /admin/appointments | no-header | shell-level only | pending (needs user sign-in) |
| /admin/areas | header | list/bulk/pagination (done) | pending (needs user sign-in) |
| /admin/areas/[id]/edit | no-header | shell-level only | pending (needs user sign-in) |
| /admin/areas/new | no-header | form (done) | pending (needs user sign-in) |
| /admin/audit | header | shell-level only | pending (needs user sign-in) |
| /admin/billing | header | shell-level only | pending (needs user sign-in) |
| /admin/billing/[id] | header | shell-level only | pending (needs user sign-in) |
| /admin/cases | no-header | shell-level only | pending (needs user sign-in) |
| /admin/customers | no-header, unavailable-stub | shell-level only | pending (needs user sign-in) |
| /admin/dev-tools/otp-logs | header | shell-level only | pending (needs user sign-in) |
| /admin/doctors | header | shell-level only | pending (needs user sign-in) |
| /admin/doctors/[id] | header | shell-level only | pending (needs user sign-in) |
| /admin/doctors/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/doctors/new | no-header | shell-level only | pending (needs user sign-in) |
| /admin/farm-setup | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-catalog | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-catalog/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-catalog/new | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/analytics | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/categories | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/inventory | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/items | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/items/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/items/new | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/livestock | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/moderation | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/nutrition | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/recommendations | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/seed | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/vendors | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/vendors/[id] | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-ecosystem/vendors/new | header | shell-level only | pending (needs user sign-in) |
| /admin/feed-items | no-header | shell-level only | pending (needs user sign-in) |
| /admin/feed-items/[id]/edit | no-header | shell-level only | pending (needs user sign-in) |
| /admin/feed-items/new | no-header | shell-level only | pending (needs user sign-in) |
| /admin/knowledge-hub | header | shell-level only | pending (needs user sign-in) |
| /admin/knowledge-hub/categories | header | shell-level only | pending (needs user sign-in) |
| /admin/knowledge-hub/categories/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/knowledge-hub/categories/new | header | shell-level only | pending (needs user sign-in) |
| /admin/knowledge-hub/posts | header | shell-level only | pending (needs user sign-in) |
| /admin/knowledge-hub/posts/[id] | no-header | shell-level only | pending (needs user sign-in) |
| /admin/knowledge-hub/posts/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/knowledge-hub/posts/new | header | shell-level only | pending (needs user sign-in) |
| /admin/launch-ops | no-header | shell-level only | pending (needs user sign-in) |
| /admin/livestock-breeds | header | shell-level only | pending (needs user sign-in) |
| /admin/livestock-breeds/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/livestock-breeds/new | header | shell-level only | pending (needs user sign-in) |
| /admin/locations | header | card dashboard (done) | pending (needs user sign-in) |
| /admin/locations/missing-coords | header | shell-level only | pending (needs user sign-in) |
| /admin/locations/pending-verification | header | shell-level only | pending (needs user sign-in) |
| /admin/notifications | header | shell-level only | pending (needs user sign-in) |
| /admin/partner-fees | no-header | shell-level only | pending (needs user sign-in) |
| /admin/partner-verifications | no-header | shell-level only | pending (needs user sign-in) |
| /admin/partner-verifications/[role]/[id] | no-header | shell-level only | pending (needs user sign-in) |
| /admin/prescriptions | header | shell-level only | pending (needs user sign-in) |
| /admin/prescriptions/[id] | header | shell-level only | pending (needs user sign-in) |
| /admin/reports | header | shell-level only | pending (needs user sign-in) |
| /admin/semen-providers | header | shell-level only | pending (needs user sign-in) |
| /admin/semen-providers/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/semen-providers/new | header | shell-level only | pending (needs user sign-in) |
| /admin/semen-service-templates | header | shell-level only | pending (needs user sign-in) |
| /admin/semen-service-templates/[id] | header | shell-level only | pending (needs user sign-in) |
| /admin/semen-service-templates/[id]/edit | header | shell-level only | pending (needs user sign-in) |
| /admin/semen-service-templates/new | header | shell-level only | pending (needs user sign-in) |
| /admin/service-approvals | no-header | shell-level only | pending (needs user sign-in) |
| /admin/service-catalog | no-header | shell-level only | pending (needs user sign-in) |
| /admin/service-categories | header | shell-level only | pending (needs user sign-in) |
| /admin/service-media | no-header | shell-level only | pending (needs user sign-in) |
| /admin/service-requests | no-header | shell-level only | pending (needs user sign-in) |
| /admin/service-requests/[id] | header | shell-level only | pending (needs user sign-in) |
| /admin/service-reviews | no-header | shell-level only | pending (needs user sign-in) |
| /admin/settings | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/ai-compliance | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/ai-disclaimer | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/ai-escalation-disclosure | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/billing | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/emergency-limitation | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/legal | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/permissions | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/roles | header | shell-level only | pending (needs user sign-in) |
| /admin/settings/vet-disclaimer | header | shell-level only | pending (needs user sign-in) |
| /admin/users | no-header, unavailable-stub | shell-level only | pending (needs user sign-in) |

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
