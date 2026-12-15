# Portal UI redesign report - 2026-12-15

## Scope

The portal was redesigned in the existing Larkon admin visual language and changed to English-only. Business logic, permissions, API contracts, privacy rules, and security behavior were preserved.

## Reused template parts

- Larkon color, surface, border, radius, shadow, and typography direction from `src/app/admin/larkon-shell.css`.
- Existing Prani Doctor brand mark and admin visual conventions.
- Existing portal BFF helpers in `src/lib/portal/api.ts`.
- Existing portal step-up flow and portal authentication endpoints.
- Existing aggregate usage endpoints and suppression behavior.

The portal CSS is scoped under `#pd-portal-root`; admin pages do not receive portal selectors or styles.

## Portal pages

| Page | Status |
| --- | --- |
| `/portal` | New authenticated shell, header, sidebar, dashboard cards, footer |
| `/portal/medicine` | New page header, Larkon card controls, aggregate table states |
| `/portal/medicine/products` | New shell and catalogue panel styling |
| `/portal/medicine/reports` | New shell, cards, response form, status states |
| `/portal/semen` | New page header, Larkon card controls, aggregate table states |
| `/portal/semen/catalog` | New shell and data card |
| `/portal/semen/tickets` | Existing flow retained; wrapped by new shell/footer |
| `/portal/council/registry` | New page header, responsive form card, records card |
| `/portal/council/cases` | New shell and data card |
| `/portal/authority/disease-surveillance` | New shell and data card |
| `/portal/login` | New auth-page header, centered card, validation/error states, footer |
| `/portal/accept-invite` | New auth-page header, centered card, validation/error states, footer |
| `/portal/reset-password` | Added English auth recovery page with centered card and footer |

## English-only change

- Removed portal language hook and portal message module.

- Removed localStorage language behavior from portal code.
- Removed Bengali strings from portal app/components.
- Added `npm run check:portal-english`, which scans portal source for Bengali characters and removed language code.

## Verification

Passed:

- `npm run check:portal-english`: 23 files scanned.
- `npm run typecheck`.
- `npm run test`: 27 files, 116 tests.
- `npm run build`: Next build completed and all portal routes generated.
- Prior backend full gate remains recorded in `docs/marsai/PORTAL_LOGIN_FIX_2026-12-15.md`.

Not completed in this pass:

- Playwright desktop/mobile screenshots were not captured because no browser automation run was available in this command session.
- Dedicated portal shell/navigation unit tests were not added; the English scan was added as a gate.
- Full browser console/hydration verification was not run.
- The remaining product backlog (live data pages, invitations, sessions, grants, review queues, cases, tickets, P5) was not continued because this redesign pass required additional implementation work.
- Backend files were not changed.

## Git

- Web: `a8692df` (`feat(portal): redesign external portal in Larkon style`)
- Backend documentation: `5ebfd00` (`docs(portal): record English Larkon redesign`)
