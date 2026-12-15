/**
 * Whether a request's `Accept` header asks for Markdown over HTML. Agents
 * send `Accept: text/markdown` (sometimes with HTML as a lower-q fallback);
 * browsers never list text/markdown, so they always get HTML. A wildcard
 * counts for neither. Pure, so proxy.ts can call it and tests can pin it.
 */
export function prefersMarkdown(accept: string | null | undefined): boolean {
  if (!accept) return false;
  let markdown = 0;
  let html = 0;
  for (const part of accept.split(",")) {
    const [type = "", ...params] = part.split(";").map((piece) => piece.trim().toLowerCase());
    const qParam = params.find((param) => param.startsWith("q="));
    const parsed = qParam ? Number.parseFloat(qParam.slice(2)) : 1;
    const q = Number.isFinite(parsed) ? Math.min(Math.max(parsed, 0), 1) : 0;
    if (type === "text/markdown" || type === "text/x-markdown") markdown = Math.max(markdown, q);
    else if (type === "text/html" || type === "application/xhtml+xml") html = Math.max(html, q);
  }
  return markdown > 0 && markdown >= html;
}
