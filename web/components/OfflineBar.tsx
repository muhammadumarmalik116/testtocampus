"use client";
import { useEffect, useState } from "react";

// A strip under the menu while the phone has no internet.
export default function OfflineBar() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const check = () => setOffline(!navigator.onLine);
    check();
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => { window.removeEventListener("online", check); window.removeEventListener("offline", check); };
  }, []);
  return <div role="status">{offline && <p className="offline-bar">You are offline. Pages may be saved copies, and quiz answers stay on this phone until you are back.</p>}</div>;
}
