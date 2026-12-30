import { useSyncExternalStore } from "react";
import { ApiError } from "./api-error";
import { addDays, formatShort, isDayKey, isoDay, relativeLabel, todayKey, weekKeys, weekStart } from "./dates";
import {
  BADGES, CREATURES, DAY_LABELS, DEFAULT_GOALS, DEFAULT_ROUTINES, FREE_PALETTES, ITEM_BY_ID,
  SHOP_ITEMS, levelInfo, missionForDate, nextStage, stageFromWeekXp, starsForXp, titlesForLevel,
} from "./game";
import { forget, type Session } from "./device";
import type { DayDto, GoalDto, OwnedItemDto, RoutineDto, StateDto } from "./types";

/* -------------------------------------------------------------------------- */
/* Armazenamento local (funciona até em navegador sem localStorage)           */
/* -------------------------------------------------------------------------- */

const DATA_KEY = "rotina.v4.local";
const MODE_KEY = "rotina.v4.mode";
const memory = new Map<string, string>();

function readRaw(name: string): string | null {
  try {
    const value = globalThis.localStorage?.getItem(name);
    if (value !== undefined && value !== null) return value;
  } catch { /* modo privado / sem storage */ }
  return memory.get(name) ?? null;
}
function writeRaw(name: string, value: string | null) {
  if (value === null) memory.delete(name); else memory.set(name, value);
  try {
    if (value === null) globalThis.localStorage?.removeItem(name);
    else globalThis.localStorage?.setItem(name, value);
  } catch { /* segue com a cópia em memória */ }
}

/* -------------------------------------------------------------------------- */
/* Detecção do modo: banco configurado no servidor ou gravação no aparelho?   */
/* -------------------------------------------------------------------------- */

let modeCache: "cloud" | "local" | null = null;

export function isLocalMode(): boolean {
  if (modeCache === null) modeCache = readRaw(MODE_KEY) === "local" ? "local" : "cloud";
  return modeCache === "local";
}

function setMode(mode: "cloud" | "local") {
  modeCache = mode;
  writeRaw(MODE_KEY, mode);
}

/** Pergunta ao servidor se o banco está pronto. Sem banco → modo local. */
export async function detectBackend(): Promise<"cloud" | "local"> {
  try {
    const response = await fetch("/api/diagnostico", { cache: "no-store" });
    if (!response.ok) return isLocalMode() ? "local" : "cloud";
    const data = (await response.json()) as { ok?: boolean };
    const next: "cloud" | "local" = data?.ok ? "cloud" : "local";
    setMode(next);
    return next;
  } catch {
    return isLocalMode() ? "local" : "cloud";
  }
}

const listeners = new Set<() => void>();
export function notifyLocalModeChange() { for (const fn of listeners) fn(); }

/** Hook para a interface mostrar (ou não) o aviso de "modo neste aparelho". */
export function useLocalMode(): boolean {
  return useSyncExternalStore(
    (callback) => { listeners.add(callback); return () => listeners.delete(callback); },
    () => isLocalMode(),
    () => false,
  );
}

/* -------------------------------------------------------------------------- */
/* "Banco de dados" do aparelho                                               */
/* -------------------------------------------------------------------------- */

interface LocalProfile { id: number; key: string; name: string; creatureId: string; paletteId: string; createdAt: string; cloudKey?: string | null }
interface LocalRoutine {
  id: number; profileId: number; kind: string; title: string; emoji: string; description: string | null;
  period: string; color: string; xp: number; days: string; weeklyTarget: number; goalRoutineId: number | null;
  isMission: boolean; active: boolean; archived: boolean; position: number; createdAt: string;
}
interface LocalLog { id: number; profileId: number; routineId: number; logDate: string; xpAwarded: number; kind: string }
interface LocalItem { id: number; profileId: number; itemId: string; equipped: boolean }
export interface LocalDb { v: 1; nextId: number; profiles: LocalProfile[]; routines: LocalRoutine[]; logs: LocalLog[]; items: LocalItem[] }

function emptyDb(): LocalDb { return { v: 1, nextId: 1, profiles: [], routines: [], logs: [], items: [] }; }

export function loadLocalDb(): LocalDb {
  const raw = readRaw(DATA_KEY);
  if (!raw) return emptyDb();
  try {
    const parsed = JSON.parse(raw) as LocalDb;
    if (parsed && parsed.v === 1 && Array.isArray(parsed.profiles) && Array.isArray(parsed.routines)) return parsed;
  } catch { /* dado corrompido → começa vazio */ }
  return emptyDb();
}
function saveLocalDb(db: LocalDb) { writeRaw(DATA_KEY, JSON.stringify(db)); }
function nextId(db: LocalDb) { const id = db.nextId; db.nextId += 1; return id; }
function newKey(): string {
  try { return crypto.randomUUID(); } catch { /* navegador antigo */ }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const clampInt = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);

function addRoutine(db: LocalDb, row: Omit<LocalRoutine, "id" | "createdAt">): LocalRoutine {
  const created: LocalRoutine = { ...row, id: nextId(db), createdAt: new Date().toISOString() };
  db.routines.push(created);
  return created;
}

/** Mesmo modelo de rotina do servidor (tarefas da manhã/tarde/noite + metas). */
function seedLocalRoutines(db: LocalDb, profileId: number): number {
  const existing = db.routines.filter(row => row.profileId === profileId && !row.archived);
  const taskIds = new Map(existing.filter(row => row.kind === "task").map(row => [row.title, row.id] as const));
  let position = existing.reduce((max, row) => Math.max(max, row.position + 1), 0);
  const tasks = DEFAULT_ROUTINES.filter(task => !taskIds.has(task.title));
  for (const task of tasks) {
    const created = addRoutine(db, {
      profileId, kind: "task", title: task.title, emoji: task.emoji, description: task.description, period: task.period,
      color: task.color, xp: task.xp, days: task.days, weeklyTarget: 0, goalRoutineId: null,
      isMission: Boolean(task.isMission), active: true, archived: false, position: position++,
    });
    taskIds.set(created.title, created.id);
  }
  const goals = DEFAULT_GOALS.filter(goal => !existing.some(row => row.kind === "goal" && row.title === goal.title));
  for (const goal of goals) {
    addRoutine(db, {
      profileId, kind: "goal", title: goal.title, emoji: goal.emoji, description: goal.description, period: "meta",
      color: "#FFC93D", xp: goal.xp, days: "1,2,3,4,5,6,7", weeklyTarget: goal.weeklyTarget,
      goalRoutineId: goal.match === "TODAS" ? null : (taskIds.get(goal.match) ?? null),
      isMission: false, active: true, archived: false, position: position++,
    });
  }
  return tasks.length + goals.length;
}

/* -------------------------------------------------------------------------- */
/* Mesmas regras do servidor (src/lib/state.ts), calculadas no aparelho       */
/* -------------------------------------------------------------------------- */

function routineDto(row: LocalRoutine, titles: Map<number, string>): RoutineDto {
  return {
    id: row.id, kind: row.kind === "goal" ? "goal" : "task", title: row.title, emoji: row.emoji,
    description: row.description, period: row.period, color: row.color, xp: row.xp,
    days: row.days.split(",").map(Number).filter(day => day >= 1 && day <= 7),
    weeklyTarget: row.weeklyTarget, goalRoutineId: row.goalRoutineId,
    goalTitle: row.goalRoutineId == null ? null : (titles.get(row.goalRoutineId) ?? null),
    isMission: row.isMission, active: row.active, position: row.position,
  };
}

function syncGoalRewards(db: LocalDb, profileId: number, date: string) {
  const week = weekKeys(date);
  const goals = db.routines.filter(row => row.profileId === profileId && row.kind === "goal" && row.active && !row.archived);
  const logs = db.logs.filter(log => log.profileId === profileId && log.logDate >= week[0] && log.logDate <= week[6])
    .sort((a, b) => (a.logDate === b.logDate ? a.id - b.id : a.logDate < b.logDate ? -1 : 1));
  const tasks = logs.filter(log => log.kind === "task");
  for (const goal of goals) {
    const matching = goal.goalRoutineId === null ? tasks : tasks.filter(log => log.routineId === goal.goalRoutineId);
    const hit = matching[Math.max(1, goal.weeklyTarget) - 1];
    const existing = logs.find(log => log.kind === "goal" && log.routineId === goal.id);
    if (hit && !existing) {
      db.logs.push({ id: nextId(db), profileId, routineId: goal.id, logDate: hit.logDate, xpAwarded: goal.xp, kind: "goal" });
    } else if (!hit && existing) {
      db.logs = db.logs.filter(log => log !== existing);
    } else if (hit && existing && hit.logDate !== existing.logDate) {
      existing.logDate = hit.logDate;
    }
  }
}

export function computeLocalState(db: LocalDb, profileId: number, requestedDate?: string, referenceToday?: string): StateDto | null {
  const today = isDayKey(referenceToday) ? referenceToday : todayKey();
  const date = isDayKey(requestedDate) ? requestedDate : today;
  const dates = weekKeys(date);
  const [lo, hi] = [dates[0], dates[6]];
  const stored = db.profiles.find(row => row.id === profileId);
  if (!stored) return null;

  const rows = db.routines.filter(row => row.profileId === profileId && !row.archived)
    .sort((a, b) => (a.position === b.position ? a.id - b.id : a.position - b.position));
  const logs = db.logs.filter(log => log.profileId === profileId)
    .sort((a, b) => (a.logDate === b.logDate ? a.id - b.id : a.logDate < b.logDate ? -1 : 1));
  const items = db.items.filter(row => row.profileId === profileId);

  const titles = new Map(rows.map(row => [row.id, row.title] as const));
  const list = rows.map(row => routineDto(row, titles));
  const tasks = list.filter(row => row.kind === "task" && row.active);
  const weekLogs = logs.filter(log => log.logDate >= lo && log.logDate <= hi);

  const checks = new Map<string, Set<number>>();
  const xpByDate = new Map<string, number>();
  const xpByWeek = new Map<string, number>();
  let maxWeekXp = 0, totalTasks = 0, goalsCompleted = 0, totalXp = 0, starsEarned = 0;
  for (const log of logs) {
    if (log.kind === "task") {
      const completed = checks.get(log.logDate) ?? new Set<number>();
      completed.add(log.routineId);
      checks.set(log.logDate, completed);
      totalTasks += 1;
    } else goalsCompleted += 1;
    const week = weekStart(log.logDate);
    const count = (xpByWeek.get(week) ?? 0) + log.xpAwarded;
    xpByWeek.set(week, count);
    maxWeekXp = Math.max(count, maxWeekXp);
    xpByDate.set(log.logDate, (xpByDate.get(log.logDate) ?? 0) + log.xpAwarded);
    totalXp += log.xpAwarded;
    starsEarned += starsForXp(log.xpAwarded);
  }
  const weekXp = xpByWeek.get(lo) ?? 0;
  const level = levelInfo(totalXp);
  const stage = stageFromWeekXp(weekXp);
  const next = nextStage(weekXp);

  const schedules = Array.from({ length: 7 }, (_, index) => tasks.filter(task => task.days.includes(index + 1)));
  function score(day: string) {
    const scheduled = schedules[isoDay(day) - 1];
    const completedIds = scheduled.filter(row => checks.get(day)?.has(row.id)).map(row => row.id);
    const total = scheduled.length;
    const done = completedIds.length;
    return { done, total, completedIds, ratio: total ? done / total : 0 };
  }
  let cumulative = 0;
  const days: DayDto[] = dates.map(day => {
    const xp = xpByDate.get(day) ?? 0;
    cumulative += xp;
    const weekday = isoDay(day);
    return {
      date: day, isoDay: weekday, label: DAY_LABELS[weekday - 1], short: relativeLabel(day, today),
      isToday: day === today, isFuture: day > today, xp, ...score(day), stageLevel: stageFromWeekXp(cumulative).level,
    };
  });

  const goals: GoalDto[] = list.filter(row => row.kind === "goal" && row.active).map(goal => {
    const target = Math.max(1, goal.weeklyTarget);
    const count = weekLogs.filter(log => log.kind === "task" && (goal.goalRoutineId === null || log.routineId === goal.goalRoutineId)).length;
    const reward = weekLogs.find(log => log.kind === "goal" && log.routineId === goal.id);
    return { routine: goal, progress: Math.min(target, count), target, reached: Boolean(reward), reachedDate: reward?.logDate ?? null };
  });

  let perfectDays = 0, streak = 0, bestStreak = 0, run = 0;
  let lastGoodDay = "";
  for (const day of Array.from(checks.keys()).sort()) {
    const { ratio } = score(day);
    if (ratio === 1) perfectDays += 1;
    if (ratio < 0.6) continue;
    run = lastGoodDay && addDays(lastGoodDay, 1) === day ? run + 1 : 1;
    lastGoodDay = day;
    bestStreak = Math.max(bestStreak, run);
    if (day === today || day === addDays(today, -1)) streak = run;
  }

  const ownedItems: OwnedItemDto[] = [];
  const equipped: StateDto["equipped"] = {};
  let starsSpent = 0;
  for (const row of items) {
    const item = ITEM_BY_ID[row.itemId];
    if (!item) continue;
    const inUse = item.type === "palette" ? item.value === stored.paletteId : row.equipped;
    ownedItems.push({ itemId: item.id, name: item.name, emoji: item.emoji, type: item.type, value: item.value, price: item.price, equipped: inUse });
    starsSpent += item.price;
    if (inUse) equipped[item.type] = item.value;
  }
  const nativeColor = CREATURES.find(creature => creature.id === stored.creatureId)?.paletteId;
  const paletteId = FREE_PALETTES.includes(stored.paletteId) || nativeColor === stored.paletteId || ownedItems.some(item => item.value === stored.paletteId)
    ? stored.paletteId : (nativeColor ?? "verde");
  const profile = { id: stored.id, name: stored.name, creatureId: stored.creatureId, paletteId };

  const metrics: Record<string, number> = {
    first: totalTasks, tasks10: totalTasks, tasks50: totalTasks, tasks100: totalTasks,
    streak3: bestStreak, streak7: bestStreak, perfectday: perfectDays, goal: goalsCompleted,
    goals5: goalsCompleted, level5: level.level, stage4: maxWeekXp >= 420 ? 1 : 0, shop: ownedItems.length,
  };

  return {
    profile, profiles: [{ ...profile, level: level.level, stageName: stage.name, totalXp }],
    routines: list, goals, days, today: days.find(day => day.date === date) ?? days[0], date,
    weekLabel: `${formatShort(lo)} – ${formatShort(hi)}`, weekXp, totalXp,
    level: level.level, levelProgress: level.progress, levelInto: level.intoLevel, levelNeeded: level.needed,
    title: titlesForLevel(level.level), stage: { level: stage.level, name: stage.name, phrase: stage.phrase },
    nextStage: next ? { level: next.level, name: next.name, minWeekXp: next.minWeekXp } : null,
    stars: Math.max(0, starsEarned - starsSpent), starsEarned, starsSpent, streak, bestStreak, totalTasks,
    perfectDays, goalsCompleted, ownedItems, equipped, mission: missionForDate(date),
    badges: BADGES.map(badge => {
      const value = metrics[badge.id] ?? 0;
      return { ...badge, value, earned: value >= badge.target, progress: Math.min(1, value / badge.target) };
    }),
  };
}

/* -------------------------------------------------------------------------- */
/* Mesmas rotas da API, respondidas localmente                                */
/* -------------------------------------------------------------------------- */

export async function localRequest<T>(url: string, init: RequestInit = {}, key?: string): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const [path, rawQuery = ""] = url.split("?");
  const query = new URLSearchParams(rawQuery);
  let body: Record<string, unknown> = {};
  if (typeof init.body === "string" && init.body) {
    try { body = JSON.parse(init.body) as Record<string, unknown>; } catch { body = {}; }
  }
  const today = [body.today, query.get("today")].find(isDayKey) ?? todayKey();
  const db = loadLocalDb();
  const access = typeof key === "string" ? key : "";

  const fail = (message: string, status = 400): never => { throw new ApiError(message, status); };
  const require = (expectedId?: unknown) => {
    const profile = db.profiles.find(row => row.key === access);
    if (!profile || (expectedId !== undefined && Number(expectedId) !== profile.id)) {
      return fail("Este perfil não está ativo neste aparelho. Confira o link ou crie um perfil novo.", 401);
    }
    return profile;
  };
  const session = (profile: LocalProfile, viewDate?: unknown): Session => {
    const state = computeLocalState(db, profile.id, isDayKey(viewDate) ? viewDate : undefined, today);
    if (!state) return fail("Perfil não encontrado.", 404);
    return { key: profile.key, state };
  };
  const ok = (value: unknown) => value as T;

  if (path === "/api/device") {
    if (method === "DELETE") return ok({ key: null, state: null });
    const wanted = body.key;
    if (wanted === undefined || wanted === null || wanted === "") return ok({ key: null, state: null });
    const profile = typeof wanted === "string" ? db.profiles.find(row => row.key === wanted) : undefined;
    if (!profile) return fail("Este link não está ativo neste aparelho. Confira o link inteiro ou crie um perfil novo.", 401);
    const current = session(profile);
    return ok({ key: current.key, profileId: profile.id, state: current.state });
  }

  if (path === "/api/profiles" && method === "POST") {
    const name = text(body.name, 22);
    if (name.length < 2) return fail("Escreva um apelido com pelo menos 2 letras.");
    const creature = CREATURES.find(option => option.id === body.creatureId) ?? CREATURES[0];
    const paletteId = FREE_PALETTES.includes(String(body.paletteId)) ? String(body.paletteId) : creature.paletteId;
    const profile: LocalProfile = { id: nextId(db), key: newKey(), name, creatureId: creature.id, paletteId, createdAt: new Date().toISOString(), cloudKey: null };
    db.profiles.push(profile);
    if (body.seed !== false) seedLocalRoutines(db, profile.id);
    saveLocalDb(db);
    const current = session(profile);
    return ok({ key: current.key, profileId: profile.id, state: current.state });
  }

  if (path === "/api/state") {
    const profile = require(query.get("profileId") ?? undefined);
    const current = session(profile, query.get("date") ?? undefined);
    return ok({ state: current.state });
  }

  if (path === "/api/checkins" && method === "POST") {
    const profile = require(body.profileId);
    const routineId = Number(body.routineId);
    const completed = body.completed === true;
    const date = isDayKey(body.date) ? body.date : today;
    if (!Number.isSafeInteger(routineId) || typeof body.completed !== "boolean") return fail("Dados da tarefa inválidos.");
    if (!isDayKey(date) || date > today) return fail("Esse dia ainda não chegou.");
    const routine = db.routines.find(row => row.id === routineId && row.profileId === profile.id && row.kind === "task" && !row.archived);
    if (!routine || !routine.active || !routine.days.split(",").includes(String(isoDay(date)))) {
      return fail("A tarefa mudou em outro aparelho. Atualize a rotina.", 409);
    }
    const existing = db.logs.find(log => log.profileId === profile.id && log.routineId === routineId && log.logDate === date && log.kind === "task");
    let reward: { xp: number; stars: number; emoji: string } | null = null;
    let changed = false;
    if (completed && !existing) {
      db.logs.push({ id: nextId(db), profileId: profile.id, routineId, logDate: date, xpAwarded: routine.xp, kind: "task" });
      reward = { xp: routine.xp, stars: starsForXp(routine.xp), emoji: routine.emoji };
      changed = true;
    } else if (!completed && existing) {
      db.logs = db.logs.filter(log => log !== existing);
      changed = true;
    }
    if (changed) { syncGoalRewards(db, profile.id, date); saveLocalDb(db); }
    const current = session(profile, body.viewDate ?? date);
    return ok({ reward, state: current.state });
  }

  if (path === "/api/routines" && method === "POST") {
    const profile = require(body.profileId);
    const goal = body.kind === "goal";
    const title = text(body.title, 42);
    const days = Array.from(new Set((Array.isArray(body.days) ? body.days : String(body.days ?? "").split(","))
      .map(Number).filter(day => Number.isInteger(day) && day >= 1 && day <= 7))).sort((a, b) => a - b).join(",") || "1,2,3,4,5,6,7";
    if (title.length < 2) return fail("Dê um nome para a rotina (2 letras ou mais).");
    const position = db.routines.filter(row => row.profileId === profile.id).reduce((max, row) => Math.max(max, row.position + 1), 0);
    const color = ["#FF7A59", "#FFC93D", "#4FD18B", "#3ED5C0", "#5BC8F5", "#A78BFA", "#FF8FC0", "#FFA24C"]
      .find(option => option === String(body.color).toUpperCase()) ?? "#FF7A59";
    const created = addRoutine(db, {
      profileId: profile.id, kind: goal ? "goal" : "task", title, emoji: text(body.emoji, 12) || "⭐",
      description: text(body.description, 120) || null,
      period: goal ? "meta" : (["manha", "tarde", "noite", "missao"].includes(String(body.period)) ? String(body.period) : "manha"),
      color, xp: clampInt(body.xp, 5, 100, goal ? 50 : 10), days,
      weeklyTarget: goal ? clampInt(body.weeklyTarget, 1, 30, 3) : 0,
      goalRoutineId: goal && body.goalRoutineId != null ? Number(body.goalRoutineId) : null,
      isMission: false, active: bool(body.active, true), archived: false, position,
    });
    if (goal) syncGoalRewards(db, profile.id, today);
    saveLocalDb(db);
    const current = session(profile);
    return ok({ routineId: created.id, state: current.state });
  }

  const routineMatch = path.match(/^\/api\/routines\/(\d+)$/);
  if (routineMatch) {
    const profile = require();
    const routine = db.routines.find(row => row.id === Number(routineMatch[1]) && row.profileId === profile.id && !row.archived);
    if (!routine) return fail("Rotina não encontrada.", 404);
    if (method === "PATCH") {
      const title = body.title === undefined ? routine.title : text(body.title, 42);
      if (title.length < 2) return fail("Dê um nome para a rotina (2 letras ou mais).");
      routine.title = title;
      if (typeof body.emoji === "string" && body.emoji.trim()) routine.emoji = text(body.emoji, 12);
      if (typeof body.description === "string") routine.description = text(body.description, 120) || null;
      if (["manha", "tarde", "noite", "missao", "meta"].includes(String(body.period))) routine.period = String(body.period);
      if (typeof body.color === "string") routine.color = body.color.toUpperCase();
      if (body.xp !== undefined) routine.xp = clampInt(body.xp, 5, 100, routine.xp);
      if (body.days !== undefined) {
        const days = (Array.isArray(body.days) ? body.days : String(body.days).split(","))
          .map(Number).filter(day => Number.isInteger(day) && day >= 1 && day <= 7).sort((a, b) => a - b).join(",");
        if (days) routine.days = days;
      }
      if (body.weeklyTarget !== undefined) routine.weeklyTarget = clampInt(body.weeklyTarget, 1, 30, routine.weeklyTarget);
      if (body.goalRoutineId !== undefined) routine.goalRoutineId = body.goalRoutineId === null ? null : Number(body.goalRoutineId);
      if (typeof body.active === "boolean") routine.active = body.active;
      if (routine.kind === "goal") syncGoalRewards(db, profile.id, today);
      saveLocalDb(db);
      const current = session(profile);
      return ok({ state: current.state });
    }
    if (method === "DELETE") {
      for (const row of db.routines) {
        if (row.profileId === profile.id && (row.id === routine.id || row.goalRoutineId === routine.id)) { row.archived = true; row.active = false; }
      }
      saveLocalDb(db);
      const current = session(profile);
      return ok({ state: current.state });
    }
  }

  if (path === "/api/shop" && method === "POST") {
    const profile = require(body.profileId);
    const item = SHOP_ITEMS.find(option => option.id === body.itemId);
    if (!item || !["buy", "equip", "unequip"].includes(String(body.action))) return fail("Escolha um item da loja.");
    const owned = db.items.filter(row => row.profileId === profile.id);
    const has = owned.some(row => row.itemId === item.id);
    if (body.action === "buy") {
      if (has) return fail("Você já tem esse item!");
      const earned = db.logs.filter(log => log.profileId === profile.id).reduce((sum, log) => sum + starsForXp(log.xpAwarded), 0);
      const balance = earned - owned.reduce((sum, row) => sum + (ITEM_BY_ID[row.itemId]?.price ?? 0), 0);
      if (balance < item.price) return fail(`Faltam ${item.price - Math.max(0, balance)} estrelas.`);
      db.items.push({ id: nextId(db), profileId: profile.id, itemId: item.id, equipped: false });
    } else if (!has) return fail("Desbloqueie esse item primeiro!");
    const equip = body.action !== "unequip";
    if (item.type === "palette") {
      const native = CREATURES.find(creature => creature.id === profile.creatureId)?.paletteId ?? "verde";
      profile.paletteId = equip ? item.value : native;
    } else {
      for (const row of db.items) {
        if (row.profileId === profile.id && SHOP_ITEMS.some(other => other.id === row.itemId && other.type === item.type)) row.equipped = false;
      }
      if (equip) { const target = db.items.find(row => row.profileId === profile.id && row.itemId === item.id); if (target) target.equipped = true; }
    }
    saveLocalDb(db);
    const current = session(profile);
    return ok({ state: current.state });
  }

  const seedMatch = path.match(/^\/api\/profiles\/(\d+)\/seed$/);
  if (seedMatch && method === "POST") {
    const profile = require(Number(seedMatch[1]));
    const count = seedLocalRoutines(db, profile.id);
    saveLocalDb(db);
    const current = session(profile);
    return ok({ count, state: current.state });
  }

  const profileMatch = path.match(/^\/api\/profiles\/(\d+)$/);
  if (profileMatch && method === "PATCH") {
    const profile = require(Number(profileMatch[1]));
    if (typeof body.name === "string") {
      const name = text(body.name, 22);
      if (name.length < 2) return fail("Use pelo menos 2 letras no apelido.");
      profile.name = name;
    }
    const creature = CREATURES.find(option => option.id === body.creatureId);
    if (creature && creature.id !== profile.creatureId) { profile.creatureId = creature.id; profile.paletteId = creature.paletteId; }
    if (typeof body.paletteId === "string") {
      const native = CREATURES.find(option => option.id === profile.creatureId)?.paletteId;
      const allowed = FREE_PALETTES.includes(body.paletteId) || body.paletteId === native
        || db.items.some(row => row.profileId === profile.id && ITEM_BY_ID[row.itemId]?.value === body.paletteId);
      if (!allowed) return fail("Você ainda não desbloqueou essa cor.");
      profile.paletteId = body.paletteId;
    }
    saveLocalDb(db);
    const current = session(profile);
    return ok({ state: current.state });
  }

  if (profileMatch && method === "DELETE") {
    const profile = require(Number(profileMatch[1]));
    db.profiles = db.profiles.filter(row => row.id !== profile.id);
    db.routines = db.routines.filter(row => row.profileId !== profile.id);
    db.logs = db.logs.filter(row => row.profileId !== profile.id);
    db.items = db.items.filter(row => row.profileId !== profile.id);
    saveLocalDb(db);
    return ok({ key: null, state: null });
  }

  return fail("Essa ação não está disponível no modo deste aparelho.", 404);
}

/* -------------------------------------------------------------------------- */
/* Levar o progresso local para a nuvem quando o banco for configurado         */
/* -------------------------------------------------------------------------- */

export function hasUnsyncedLocalProfiles(): boolean {
  return loadLocalDb().profiles.some(profile => !profile.cloudKey);
}

/**
 * Se o banco voltou a existir, cria os perfis locais no servidor (com todos os
 * pontos e conquistas) e passa a usar a chave nova. Silencioso em caso de falha:
 * tenta de novo na próxima abertura.
 */
export async function migrateLocalToCloud(): Promise<Session | null> {
  const db = loadLocalDb();
  const pending = db.profiles.filter(profile => !profile.cloudKey);
  if (!pending.length) return null;
  let last: Session | null = null;
  for (const profile of pending) {
    const payload = {
      name: profile.name,
      creatureId: profile.creatureId,
      paletteId: profile.paletteId,
      routines: db.routines.filter(row => row.profileId === profile.id),
      logs: db.logs.filter(row => row.profileId === profile.id),
      items: db.items.filter(row => row.profileId === profile.id),
      today: todayKey(),
    };
    try {
      const response = await fetch("/api/import", {
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as { key?: string; state?: StateDto };
      if (!data?.key || !data.state) continue;
      profile.cloudKey = data.key;
      saveLocalDb(db);
      forget(profile.key);
      last = { key: data.key, state: data.state };
    } catch { /* sem rede: tenta depois */ }
  }
  return last;
}
