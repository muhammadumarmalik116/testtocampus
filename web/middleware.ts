import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSessionCookie } from "@/lib/session-cookie";

// Pages that need an account. The pages check this themselves too; sending signed-out visitors
// to sign in from here is only faster.
const PRIVATE = /^\/(dashboard|account|admin|checkout|plan|topics|revise|review|quiz)(\/|$)/;

// Runs before the pages that can show personal content: keeps the login fresh by renewing its cookies.
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let response = NextResponse.next({ request });
  if (!hasSessionCookie(request.cookies.getAll().map((c) => c.name))) {
    if (request.method === "GET" && PRIVATE.test(pathname)) {
      return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname + search)}`, request.url));
    }
    return response;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Renews the login if it has run out. Pages still confirm the user with Supabase before showing anything.
  await supabase.auth.getClaims();
  return response;
}

// Skips files and the public pages that are the same for everyone, so those come straight from the cache.
// A new public page works without being listed here; listing it only makes it faster.
export const config = {
  matcher: ["/((?!$|_next/static|_next/image|images/|favicon|robots.txt|sitemap.xml|sw.js|manifest.webmanifest|tests|dates|news|prep|calculator|pricing|about|mcqs|corrections|terms|privacy|offline).*)"],
};
