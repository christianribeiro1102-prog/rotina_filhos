"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, send } from "@/lib/client";
import { detectBackend, migrateLocalToCloud, notifyLocalModeChange } from "@/lib/local-mode";
import { activeKey, deviceProfiles, forget, remember, snapshot, type Session } from "@/lib/device";
import { todayKey } from "@/lib/dates";
import { parseActivation } from "@/lib/activation";
import Onboarding, { type StartScreen } from "./Onboarding";
import AppShell from "./AppShell";
import { useInstall } from "./useInstall";

type Screen = StartScreen | "play";

export default function RotinaApp({ activating = false }: { activating?: boolean }) {
  const [session, setSession] = useState<Session | null>(null);
  const [screen, setScreen] = useState<Screen>(activating ? "link" : "new");
  const [linked, setLinked] = useState(false);
  const [busy, setBusy] = useState(activating);
  const [error, setError] = useState("");
  const operation = useRef(0);
  const installer = useInstall();

  const enter = useCallback((next: Session, destination: "ready" | "play", viaLink = false) => {
    remember(next);
    setSession(next);
    setScreen(destination);
    setLinked(viaLink);
    setBusy(false);
    setError("");
    // Mantém a chave fora da barra de endereço e de links enviados sem querer.
    if (location.pathname !== "/" || location.hash || location.search) window.history.replaceState(null, "", "/");
    window.scrollTo(0, 0);
  }, []);

  const expire = useCallback((key: string) => {
    forget(key);
    setSession(null);
    setScreen("link");
    setBusy(false);
    setError("Esse perfil não está disponível. Abra um link de ativação válido.");
  }, []);

  const open = useCallback(async (key?: string, source: "link" | "device" | "resume" = "link") => {
    const current = ++operation.current;
    const cached = key ? snapshot(key) : null;
    if (cached && key && (source === "resume" || !navigator.onLine)) {
      enter({ key, state: cached }, "play", source === "link");
      return;
    }
    setError("");
    if (source !== "resume" || key) setBusy(true);
    try {
      const data = await send<Session>("/api/device", { method: "POST", body: JSON.stringify({ key, today: todayKey() }) });
      if (current !== operation.current) return;
      if (data?.key && data.state) enter(data, "play", source === "link");
    } catch (issue) {
      if (current !== operation.current) return;
      if (key && cached && issue instanceof ApiError && (!issue.status || issue.status >= 500)) {
        enter({ key, state: cached }, "play");
      } else if (source !== "resume" || key) {
        if (issue instanceof ApiError && issue.status === 401 && key) forget(key);
        setScreen("link");
        setError((issue as Error).message);
      }
    } finally {
      if (current === operation.current) setBusy(false);
    }
  }, [enter]);

  useEffect(() => {
    let alive = true;
    function boot() {
      const hash = window.location.hash;
      const query = new URLSearchParams(window.location.search);
      const legacy = query.get("codigo") ?? query.get("code");
      if (hash || legacy || window.location.pathname === "/ativar") {
        const key = parseActivation(hash || legacy || "");
        if (key) { void open(key); return; }
        setScreen("link"); setBusy(false);
        if (hash || legacy) setError("O link está incompleto. Cole o link inteiro para continuar.");
        return;
      }
      void open(activeKey() ?? undefined, "resume");
    }
    // Decide onde os dados serão salvos: banco no servidor (nuvem) ou neste aparelho.
    async function start() {
      const mode = await detectBackend();
      if (!alive) return;
      notifyLocalModeChange();
      if (mode === "cloud") {
        const migrated = await migrateLocalToCloud();
        if (!alive) return;
        if (migrated) { notifyLocalModeChange(); enter(migrated, "play"); return; }
      }
      boot();
    }
    void start();
    window.addEventListener("hashchange", boot);
    return () => { alive = false; window.removeEventListener("hashchange", boot); };
  }, [open, enter]);

  async function create(name: string, creatureId: string) {
    if (busy) return;
    const current = ++operation.current;
    setBusy(true); setError("");
    try {
      const data = await send<Session>("/api/profiles", { method: "POST", body: JSON.stringify({ name, creatureId, today: todayKey() }) });
      if (current === operation.current) enter(data, "ready");
    } catch (issue) {
      if (current === operation.current) { setBusy(false); setError((issue as Error).message); }
    }
  }
  function start(mode: StartScreen) {
    operation.current++;
    setError(""); setBusy(false); setLinked(false); setScreen(mode);
    if (location.hash || location.pathname !== "/") window.history.replaceState(null, "", "/");
    window.scrollTo(0, 0);
  }
  function returnToGame() {
    if (!session) return;
    enter({ key: session.key, state: snapshot(session.key) ?? session.state }, "play");
  }
  function unlinked() {
    if (session) forget(session.key);
    setSession(null); start("new");
    const other = deviceProfiles()[0];
    if (other) void open(other.key, "device");
  }
  if (screen === "play" && session) {
    return <AppShell key={session.key} session={session} linked={linked} installer={installer} onStart={start}
      onSelect={key => void open(key, "device")} switching={busy} onExpired={expire} onUnlinked={unlinked}/>;
  }
  return <Onboarding mode={screen === "play" ? "new" : screen} session={session} busy={busy} error={error}
    installer={installer} onMode={start} onEnter={returnToGame} onCreate={create} onOpen={open} />;
}
