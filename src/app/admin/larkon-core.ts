/**
 * LARKON CORE - the ONLY place that imports the Larkon shell CSS.
 * Order matters (later wins). Both /admin and /portal import this file, so the
 * cascade order is identical everywhere. See docs/ADMIN_UI_DESIGN_LOCK.md.
 */
import "./admin-shell.css";
import "./admin-larkon-theme.css";
import "./larkon-shell.css";
import "./larkon-overrides.css";
import "./larkon-components.css";

export {};
