// Sets the saved (or system) theme and, from the login cookie, whether someone is signed in, on <html>.
// It runs twice: as a script in the page head, so nothing flashes before the page is drawn, and again in
// components/Session.tsx, because React drops both attributes if it ever has to rebuild the page.
// It becomes script text (see layout.tsx), so it must not use anything from outside itself.
export function pageSetup() {
  const root = document.documentElement;
  let theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  try { theme = localStorage.getItem("theme") || theme; } catch { /* reading can be blocked */ }
  if (!root.hasAttribute("data-theme")) root.setAttribute("data-theme", theme);
  if (/(^|; )sb-[^=;]+-auth-token(\.\d+)?=/.test(document.cookie)) root.setAttribute("data-auth", "in");
  // Netlify adds a line break to <head>. React does not expect it and would rebuild the whole page.
  document.head.childNodes.forEach((node) => { if (node.nodeType === 3) node.remove(); });
}
