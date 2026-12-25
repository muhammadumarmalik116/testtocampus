"use client";
import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { pageSetup } from "@/lib/page-setup";

export type Me = { signedIn: false } | { signedIn: true; role: string; premium: boolean; tests: string[] };
const Context = createContext<Me | null>(null);

// Who is signed in, for client components. null while we do not know yet.
export const useMe = () => useContext(Context);

// Public pages are cached and the same for everyone, so the browser asks who is signed in.
// The script in the page head has already set data-auth from the login cookie, which stops the menu flashing.
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  useLayoutEffect(pageSetup, []);
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.auth !== "in") { setMe({ signedIn: false }); return; }
    fetch("/api/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((data: Me) => {
      setMe(data);
      if (!data.signedIn) delete root.dataset.auth;   // the login had run out
    }).catch(() => { /* offline: keep showing the signed-in menu */ });
  }, []);
  return <Context value={me}>{children}</Context>;
}
