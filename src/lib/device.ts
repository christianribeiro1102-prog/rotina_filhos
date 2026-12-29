import { isKey } from "./activation";
import { isoDay, formatShort, relativeLabel, todayKey, weekKeys, weekStart } from "./dates";
import { DAY_LABELS, levelInfo, missionForDate, nextStage, stageFromWeekXp, starsForXp, titlesForLevel } from "./game";
import type { DayDto, ProfileSummaryDto, StateDto } from "./types";

export interface Session { key: string; state: StateDto }
export type DeviceProfile = ProfileSummaryDto & { key: string };
export type Check = { id: string; routineId: number; completed: boolean; date: string };

const PREFIX = "rotina.v2.";
function read<T>(name: string, fallback: T): T {
  try {
    const text = localStorage.getItem(PREFIX + name);
    return text ? JSON.parse(text) as T : fallback;
  } catch { return fallback; }
}
function write(name: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(PREFIX + name);
    else localStorage.setItem(PREFIX + name, JSON.stringify(value));
    return true;
  } catch { return false; }
}

export function activeKey(): string | null {
  const key = read<string | null>("active", null);
  return isKey(key) ? key : null;
}
export function deviceProfiles(): DeviceProfile[] {
  const list = read<DeviceProfile[]>("profiles", []);
  return Array.isArray(list) ? list.filter(row => isKey(row?.key)) : [];
}
export function snapshot(key: string) {
  const state = read<StateDto | null>(`state.${key}`, null);
  return state?.profile && state.days?.length === 7 && Array.isArray(state.routines) ? state : null;
}
export function cacheState(key: string, state: StateDto) {
  // Visitar uma semana antiga nunca substitui a cópia da semana atual.
  if (weekStart(state.date) !== weekStart(todayKey())) return false;
  const cached = write(`state.${key}`, state);
  const profile = { ...state.profile, key, level: state.level, stageName: state.stage.name, totalXp: state.totalXp };
  const list = deviceProfiles();
  const index = list.findIndex(item => item.key === key);
  if (index === -1) list.push(profile);
  else list[index] = profile;
  write("profiles", list);
  return cached;
}
export function remember(session: Session) {
  write("active", session.key);
  cacheState(session.key, session.state);
}
export function forget(key: string) {
  write("profiles", deviceProfiles().filter(item => item.key !== key));
  for (const name of ["state", "checks"]) write(`${name}.${key}`, null);
  if (activeKey() === key) write("active", null);
}
export function pendingChecks(key: string) {
  const checks = read<Check[]>(`checks.${key}`, []);
  return Array.isArray(checks) ? checks : [];
}
export function persistChecks(key: string, checks: Check[]) {
  return write(`checks.${key}`, checks.length ? checks : null);
}

/** A cópia salva é sempre o último estado confirmado. As marcações pendentes são
 * aplicadas por cima dele, inclusive após fechar o app, sem contar duas vezes. */
export function localView(saved: StateDto, checks: Check[], today: string, viewing: string): StateDto {
  const sameWeek = weekStart(viewing) === weekStart(saved.date);
  const target = sameWeek || viewing === today ? viewing : saved.date;
  if (target === saved.date && !checks.length && saved.days.every(d => d.isToday === (d.date === today) && d.isFuture === (d.date > today))) return saved;
  const tasks = saved.routines.filter(r => r.kind === "task" && r.active);
  const dates = weekKeys(target);
  const oldWeek = weekStart(saved.date) !== dates[0];
  let xp = 0, earned = 0, count = 0, cumulative = 0;
  const deltaByTask = new Map<number, number>();
  const days: DayDto[] = dates.map((date, i) => {
    const base = oldWeek ? undefined : saved.days[i];
    const scheduled = tasks.filter(t => t.days.includes(isoDay(date)));
    const completed = new Set(base?.completedIds ?? []);
    let dailyXp = base?.xp ?? 0;
    for (const job of checks) {
      if (job.date !== date || job.completed === completed.has(job.routineId)) continue;
      const task = scheduled.find(t => t.id === job.routineId);
      if (!task) continue;
      if (job.completed) completed.add(task.id);
      else completed.delete(task.id);
      const change = job.completed ? 1 : -1;
      count += change;
      deltaByTask.set(task.id, (deltaByTask.get(task.id) ?? 0) + change);
      dailyXp += change * task.xp;
      xp += change * task.xp;
      earned += change * starsForXp(task.xp);
    }
    cumulative += dailyXp;
    return {
      date, isoDay: i + 1, label: DAY_LABELS[i], short: relativeLabel(date, today), isToday: date === today,
      isFuture: date > today, xp: dailyXp, done: completed.size, total: scheduled.length,
      ratio: scheduled.length ? completed.size / scheduled.length : 0, completedIds: Array.from(completed),
      stageLevel: stageFromWeekXp(cumulative).level,
    };
  });
  const totalXp = Math.max(0, saved.totalXp + xp);
  const level = levelInfo(totalXp);
  return {
    ...saved, days, date: target, today: days.find(day => day.date === target) ?? days[0],
    weekLabel: `${formatShort(dates[0])} – ${formatShort(dates[6])}`, weekXp: cumulative, totalXp,
    stage: stageFromWeekXp(cumulative), nextStage: nextStage(cumulative),
    level: level.level, levelProgress: level.progress, levelInto: level.intoLevel, title: titlesForLevel(level.level),
    totalTasks: saved.totalTasks + count, starsEarned: saved.starsEarned + earned,
    stars: Math.max(0, saved.starsEarned + earned - saved.starsSpent), mission: missionForDate(target),
    goals: saved.goals.map(goal => {
      const id = goal.routine.goalRoutineId;
      const increment = id === null ? count : (deltaByTask.get(id) ?? 0);
      const progress = Math.max(0, Math.min(goal.target, (oldWeek ? 0 : goal.progress) + increment));
      return { ...goal, progress, reached: !oldWeek && goal.reached && progress >= goal.target, reachedDate: oldWeek ? null : goal.reachedDate };
    }),
  };
}
