/** Accept only normalized same-site return paths for login and OAuth. */
export function safeReturnPath(input: unknown): string {
  if (typeof input !== "string" || !input.startsWith("/") || input.startsWith("//")) return "";
  if (/[\\\u0000-\u0020\u007f]/.test(input) || /^\/(?:%2f|%5c)/i.test(input)) return "";
  try {
    const base = "https://local-return.invalid";
    const url = new URL(input, base);
    const decodedPath = decodeURIComponent(url.pathname);
    if (url.origin !== base || !url.pathname.startsWith("/") || url.pathname.startsWith("//") || decodedPath.startsWith("//") || decodedPath.includes("\\")) return "";
    return url.pathname + url.search + url.hash;
  } catch {
    return "";
  }
}
