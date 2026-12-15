# Shared policy (pranidoctor-web)
- The Larkon admin design is locked. Read docs/ADMIN_UI_DESIGN_LOCK.md before touching src/app/admin or src/components/admin-ui.
- Portal work must not modify protected admin files. Run `npm run check:admin-lock` before every commit.
- Never change the production database ownership; never print secrets or tokens.
