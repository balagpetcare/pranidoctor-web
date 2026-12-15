# DESIGN LOCK - READ FIRST
The Larkon-style /admin design is LOCKED. Do NOT modify, restyle, simplify or "clean up" the admin shell
(src/app/admin/*.css, src/app/admin/larkon-core.ts, src/components/admin-ui/AdminSidebar*, AdminTopbar, AdminFooter,
AdminLayoutShell, AdminThemeProvider, admin-nav-sections.ts) while doing any other work (portal, shop, features).
Larkon CSS is imported only via src/app/admin/larkon-core.ts. Run `npm run check:admin-lock` before committing.
Details and the approved-change procedure: docs/ADMIN_UI_DESIGN_LOCK.md

> Shared canonical policy: `.project-policy/shared-policy.md` | precedence: `.project-policy/skill-precedence.md`

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
