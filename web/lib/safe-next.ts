// Only allow coming back to our own pages after login, never to another website. The address is
// read the way a browser reads it, because browsers treat "/\evil.com" like "//evil.com".
export function safeNext(next: string | null | undefined): string {
  const home = "https://own.site";
  if (!next?.startsWith("/")) return "/dashboard";
  try {
    const url = new URL(next, home);
    const path = url.pathname + url.search + url.hash;
    return url.origin === home && !path.startsWith("//") ? path : "/dashboard";
  } catch {
    return "/dashboard";
  }
}
