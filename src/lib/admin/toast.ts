/** Tiny dependency-free popup (toast) for admin forms. Safe to call from any client code. */
export type ToastKind = "error" | "success" | "info";

const COLORS: Record<ToastKind, { bg: string; fg: string; border: string }> = {
  error: { bg: "#fef2f2", fg: "#991b1b", border: "#fca5a5" },
  success: { bg: "#f0fdf4", fg: "#166534", border: "#86efac" },
  info: { bg: "#eff6ff", fg: "#1e40af", border: "#93c5fd" },
};

/** Removes a leading API error code such as "VERIFY_INCOMPLETE: " so only the Bengali message is shown. */
export function cleanApiMessage(m: string): string {
  return m.replace(/^[A-Z][A-Z0-9_]{2,}:\s*/, "").trim();
}

export function showToast(text: string, kind: ToastKind = "info", ms = 7000): void {
  if (typeof document === "undefined" || !text) return;
  let host = document.getElementById("pd-toast-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "pd-toast-host";
    host.setAttribute("style", "position:fixed;top:16px;right:16px;z-index:100000;display:flex;flex-direction:column;gap:8px;max-width:min(92vw,420px)");
    document.body.appendChild(host);
  }
  const c = COLORS[kind];
  const el = document.createElement("div");
  el.setAttribute("role", kind === "error" ? "alert" : "status");
  el.setAttribute("style", `background:${c.bg};color:${c.fg};border:1px solid ${c.border};border-radius:10px;padding:10px 14px;font-size:14px;line-height:1.5;box-shadow:0 6px 20px rgba(0,0,0,.15);cursor:pointer;white-space:pre-line`);
  el.textContent = text;
  const close = () => el.remove();
  el.addEventListener("click", close);
  host.appendChild(el);
  window.setTimeout(close, ms);
}
