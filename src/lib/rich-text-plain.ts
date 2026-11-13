/** Visible text of the sanitized service-description HTML (for lists, diffs and length counters). */
const ENT: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

export function richHtmlToPlain(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h2|h3|blockquote)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENT[e] ?? e)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const MAX_DESCRIPTION_PLAIN_CHARS = 3000;
