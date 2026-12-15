# Admin UI design lock (Larkon)

The /admin panel uses the Larkon template look. It is LOCKED. Portal, shop or any other work must never change it.

## Protected files
Listed in `scripts/admin-ui-lock.mjs` (hashes in `scripts/admin-ui-lock.json`): the Larkon CSS files, `larkon-core.ts`,
the admin dashboard layout, AdminLayoutShell, AdminSidebar, AdminSidebarGroup, AdminTopbar, AdminFooter,
AdminThemeProvider and admin-nav-sections.ts.

## Rules
1. Never edit a protected file while working on portals or anything else. The portal has its own components and its
   own CSS (`src/app/portal/portal-larkon.css`, every rule under `#pd-portal-root`).
2. The Larkon CSS is imported ONLY through `src/app/admin/larkon-core.ts`. Admin and portal layouts import that one
   file, so the cascade order is identical everywhere. Never `@import` or import larkon-*.css anywhere else.
3. Admin and portal use different localStorage keys (`pd-admin-ui-v1`, `pd-portal-ui-v1`). Never share them.
4. Navigation items for new features are added as DATA in `admin-nav.tsx` only (not protected, but do not change
   how the sidebar renders or filters).

## Checks
- `npm run check:admin-lock` - fails if a protected file differs from the lock.
- `npx vitest run src/app/admin/larkon-css-order.test.ts` - CSS order / scoping.
- Both run in the git pre-commit hook (`.githooks`, enabled by `npm run prepare`) and in CI.

## Intentional design change (owner approval required)
1. Owner approves the change in writing.
2. Make the change.
3. `ADMIN_UI_CHANGE_REASON="what and why, owner approved" npm run admin-ui:lock-update`
4. Commit the lock file together with the change.
