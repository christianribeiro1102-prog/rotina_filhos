"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, send } from "@/lib/client";
import { isLocalMode } from "@/lib/local-mode";
import { addDays, todayKey, weekStart } from "@/lib/dates";
import { cacheState, localView, pendingChecks, persistChecks, type Check, type Session } from "@/lib/device";
import type { RoutineDto, StateDto } from "@/lib/types";
import type { ToastData } from "./ui";

export type SaveStatus = "saved" | "saving" | "pending" | "offline" | "unsaved";
export type Notice = Omit<ToastData, "id">;
interface StateResult { state: StateDto; reward?: { xp: number; stars: number; emoji: string } | null }

/** Mantém os dados confirmados separados das alterações ainda não entregues. */
export function useProgress(session: Session, expired: (key: string) => void) {
  const { key } = session;
  const profileId = session.state.profile.id;
  const [saved, setSaved] = useState(session.state);
  const [queue, setQueue] = useState<Check[]>(() => pendingChecks(key));
  const pending = useRef(queue);
  const [durable, setDurable] = useState(true);
  const [today, setToday] = useState(todayKey);
  const [viewDate, setViewDate] = useState(todayKey);
  const [offline, setOffline] = useState(false);
  const [writing, setWriting] = useState(false);
  const lock = useRef(false);
  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [confetti, setConfetti] = useState(0);
  const lastSaved = useRef(session.state);
  const toastId = useRef(0);

  const notify = useCallback((notice: Notice) => setToast({ ...notice, id: ++toastId.current }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const confirm = useCallback((next: StateDto, celebrate = false) => {
    if (next.profile.id !== profileId) return;
    const previous = lastSaved.current;
    if (celebrate && next.stage.level > previous.stage.level) {
      notify({ title: `Evoluiu para ${next.stage.name}!`, subtitle: next.stage.phrase, emoji: "🎉" });
    } else if (celebrate && next.level > previous.level) {
      notify({ title: `Nível ${next.level}!`, subtitle: next.title, emoji: "🚀" });
    }
    lastSaved.current = next;
    cacheState(key, next);
    setSaved(next);
    setOffline(false);
  }, [key, notify, profileId]);

  const store = useCallback((list: Check[]) => {
    pending.current = list;
    setDurable(persistChecks(key, list));
    setQueue(list);
  }, [key]);

  // Grava no mesmo evento do toque, sem esperar um efeito nem o fechamento da aba.
  const toggle = useCallback((task: RoutineDto, completed: boolean, date: string) => {
    if (date > todayKey() || !task.active) return;
    const entry: Check = { id: `${Date.now()}-${Math.random()}`, routineId: task.id, completed, date };
    store([...pending.current, entry]);
    if (completed) setConfetti(v => v + 1);
    if (!isLocalMode() && (!navigator.onLine || offline)) {
      if (navigator.onLine) setRevision(n => n + 1);
      notify({title:"Sem conexão", subtitle:"Vou sincronizar quando a internet voltar.", tone:"info"});
    }
  }, [notify, offline, store]);

  const refresh = useCallback(() => {
    const now = todayKey();
    if (today !== now) {
      setViewDate(now);
      setToday(now);
    }
    setRevision(v => v + 1);
  }, [today]);

  useEffect(() => {
    function visible() { if (document.visibilityState === "visible") refresh(); }
    function lost() { if (!isLocalMode()) setOffline(true); }
    const timer = window.setInterval(visible, 30000);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", lost);
    window.addEventListener("pageshow", visible);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", lost);
      window.removeEventListener("pageshow", visible);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [refresh]);

  // Apenas o primeiro item entra em voo. O próximo só sai quando o banco confirmar
  // o anterior. Reabrir o app repete a operação idempotente sem duplicar pontos.
  const first = queue[0];
  useEffect(() => {
    if (writing) return;
    let active = true;
    async function sync() {
      if (!isLocalMode() && !navigator.onLine) { setOffline(true); return; }
      try {
        const result = first
          ? await send<StateResult>("/api/checkins", {
              method: "POST", body: JSON.stringify({ ...first, viewDate, today: todayKey(), profileId }),
            }, key)
          : await send<StateResult>(`/api/state?profileId=${profileId}&date=${viewDate}&today=${todayKey()}`, {}, key);
        if (!active || lock.current) return;
        if (first && result.reward) {
          notify({title: `Tarefa salva! +${result.reward.xp} XP`, subtitle: `Você ganhou ${result.reward.stars} ${result.reward.stars === 1 ? "estrela" : "estrelas"}.`, emoji:result.reward.emoji});
        } else if (first && !first.completed) {
          notify({ title: "Tarefa desmarcada", subtitle: "Você pode fazer depois.", tone: "info" });
        }
        confirm(result.state, !!first);
        if (first) store(pending.current.filter(item => item.id !== first.id));
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          expired(key);
        } else if (first && error instanceof ApiError && (error.status === 400 || error.status === 409)) {
          store(pending.current.filter(item => item.id !== first.id));
          notify({title: "Confira a tarefa", subtitle: error.message, tone:"warn"});
        } else {
          setOffline(true);
          if (weekStart(viewDate) !== weekStart(lastSaved.current.date) && viewDate !== todayKey()) {
            setViewDate(todayKey());
            notify({title:"Sem conexão", subtitle:"Conecte-se para ver outras semanas.", tone:"info"});
          }
        }
      }
    }
    void sync();
    return () => { active = false; };
  }, [first, writing, revision, viewDate, profileId, key, confirm, store, notify, expired]);

  const mutate = useCallback(async (url: string, method: "PATCH" | "POST" | "DELETE", payload: object = {}, success?: Notice) => {
    if (lock.current) return false;
    if (!isLocalMode() && !navigator.onLine) {
      notify({ title: "Sem conexão", subtitle: "Conecte-se para salvar essa mudança.", tone: "warn" });
      return false;
    }
    lock.current = true;
    setWriting(true);
    try {
      const result = await send<StateResult>(url, { method, body: JSON.stringify({ ...payload, profileId, today: todayKey() }) }, key);
      if (success) notify(success);
      confirm(result.state, true);
      return true;
    } catch (issue) {
      notify({ title:"Não consegui salvar", subtitle: (issue as Error).message, tone:"warn" });
      if (issue instanceof ApiError && !issue.status) setOffline(true);
      return false;
    } finally {
      lock.current = false;
      setWriting(false);
    }
  }, [key, profileId, notify, confirm]);

  const state = useMemo(() => localView(saved, queue, today, viewDate), [saved, queue, today, viewDate]);
  const status: SaveStatus = queue.length && !durable ? "unsaved" : writing ? "saving" : offline ? (queue.length ? "pending" : "offline") : queue.length ? "saving" : "saved";
  function changeWeek(dir: 1 | -1) {
    const date = addDays(viewDate, dir * 7);
    if (weekStart(date) > weekStart(today)) return;
    if (offline) { notify({title:"Conecte-se para ver outras semanas.", tone:"info"}); return; }
    setViewDate(date);
  }
  return {
    state, status, toggle, mutate, toast, notify, confetti, changeWeek, refresh,
    goToday: () => setViewDate(todayKey()),
    busy: offline ? [] : queue.map(record => record.routineId),
    hasPending: !!queue.length || writing,
  };
}
