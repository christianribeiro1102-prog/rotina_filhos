"use client";

import { useCallback, useEffect, useState } from "react";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function useInstall() {
  const [standalone, setStandalone] = useState(() => typeof window !== "undefined" && (
    window.matchMedia("(display-mode: standalone)").matches || !!(navigator as Navigator & { standalone?: boolean }).standalone
  ));
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const ios = typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

  useEffect(() => {
    const app = window.matchMedia("(display-mode: standalone)");
    const check = () => setStandalone(app.matches || !!(navigator as Navigator & { standalone?: boolean }).standalone);
    const installed = () => { setStandalone(true); setPrompt(null); };
    const ready = (event: Event) => { event.preventDefault(); setPrompt(event as InstallEvent); };
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", installed);
    app.addEventListener?.("change", check);
    if ("serviceWorker" in navigator && window.isSecureContext && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then(() => navigator.serviceWorker.ready)
        .then(reg => {
          const files = performance.getEntriesByType("resource").map(entry => entry.name).filter(file => file.startsWith(location.origin + "/_next/static/"));
          reg.active?.postMessage({ type: "preload", files });
        }).catch(() => { /* Navegadores privados podem recusar o cache, sem bloquear a rotina online. */ });
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", installed);
      app.removeEventListener?.("change", check);
    };
  }, []);

  const install = useCallback(async () => {
    if (!prompt) return false;
    try {
      await prompt.prompt();
      await prompt.userChoice;
      return true;
    } catch { return false; }
    finally { setPrompt(null); }
  }, [prompt]);
  return { ios, standalone, canPrompt: !!prompt, install };
}

export type Installer = ReturnType<typeof useInstall>;
