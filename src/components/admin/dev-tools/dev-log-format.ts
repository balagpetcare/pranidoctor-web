/** Shared time formatting for the developer log surfaces (OTP codes and the dev mail outbox). */

export type LogLang = "bn" | "en";

type Numeral = (value: number) => string;

const DATE_TIME: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
};

/** `21 Dec, 22:35:51` — compact enough for a dense table, still unambiguous for an operator. */
export function formatLogTime(iso: string, lang: LogLang): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "—";
  return date.toLocaleString(lang === "en" ? "en-GB" : "bn-BD", DATE_TIME);
}

/** `12 সেকেন্ড আগে` — the second line under the absolute time. */
export function relativeTime(iso: string, now: number, lang: LogLang, n: Numeral): string {
  const date = new Date(iso).getTime();
  if (!Number.isFinite(date)) return "—";
  const seconds = Math.max(0, Math.floor((now - date) / 1000));
  if (seconds < 60) return lang === "en" ? `${n(seconds)}s ago` : `${n(seconds)} সেকেন্ড আগে`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return lang === "en" ? `${n(minutes)}m ago` : `${n(minutes)} মিনিট আগে`;
  const hours = Math.floor(minutes / 60);
  return lang === "en" ? `${n(hours)}h ago` : `${n(hours)} ঘণ্টা আগে`;
}

export type Expiry = {
  text: string;
  live: boolean;
  /** Seconds left; 0 once the code has expired. Drives the "about to expire" tone. */
  secondsLeft: number;
};

/** `4:31` or `expired` — the operator reads this while the same code is on screen elsewhere. */
export function expiryState(iso: string, now: number, lang: LogLang): Expiry {
  const ms = new Date(iso).getTime() - now;
  if (!Number.isFinite(ms) || ms <= 0) {
    return { text: lang === "en" ? "expired" : "মেয়াদ শেষ", live: false, secondsLeft: 0 };
  }
  const secondsLeft = Math.floor(ms / 1000);
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  return {
    text: `${minutes}:${String(seconds).padStart(2, "0")}`,
    live: true,
    secondsLeft,
  };
}
