"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

export default function PosApp() {
  const path = usePathname();
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || "electronPOS" in window) return;
    const onInstall = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const clear = () => setInstall(null);
    const check = () => setOffline(!navigator.onLine);
    check();
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("appinstalled", clear);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
        .catch(error => console.warn("POS offline screen unavailable", error));
    }
    return () => {
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("appinstalled", clear);
    };
  }, []);

  if (offline) return (
    <div role="alert" className="fixed inset-x-0 bottom-0 z-[99999] bg-rose-950 px-4 py-2 text-center text-sm font-semibold text-white pointer-events-none">
      Offline · Pause checkout. Keep this window open and check recent orders before retrying.
    </div>
  );
  if (path !== "/login" || !install) return null;
  return (
    <div className="bg-rose-50 pt-5 text-center">
      <button type="button" className="rounded-full bg-rose-950 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-800"
        onClick={async () => {
          setInstall(null);
          try { await install.prompt(); }
          catch { window.alert("Open your browser menu and choose Install app."); }
        }}>
        Install Spill The Tea POS
      </button>
    </div>
  );
}
