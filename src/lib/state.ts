import { and, asc, between, eq } from "drizzle-orm";
import { db } from "@/db";
import { profileItems, profiles, routineLogs, routines, type Routine } from "@/db/schema";
import {
  BADGES, CREATURES, DAY_LABELS, FREE_PALETTES, ITEM_BY_ID, levelInfo, missionForDate,
  nextStage, stageFromWeekXp, starsForXp, titlesForLevel,
} from "./game";
import { addDays, formatShort, isDayKey, isoDay, relativeLabel, todayKey, weekKeys, weekStart } from "./dates";
import type { DayDto, GoalDto, OwnedItemDto, RoutineDto, StateDto } from "./types";

export { FREE_PALETTES };

type Writer = Pick<typeof db, "select" | "insert" | "delete" | "update">;

/** Manter o check e a sua eventual recompensa na mesma transação. Uma releitura
 * ou a simples reabertura do app nunca recalcula nem apaga prêmios históricos. */
export async function syncGoalRewards(tx: Writer, profileId: number, date: string) {
  const week = weekKeys(date);
  const goals = await tx.select().from(routines).where(and(
    eq(routines.profileId, profileId), eq(routines.kind, "goal"), eq(routines.active, true), eq(routines.archived, false),
  ));
  if (!goals.length) return;
  const logs = await tx.select().from(routineLogs).where(and(
    eq(routineLogs.profileId, profileId), between(routineLogs.logDate, week[0], week[6]),
  )).orderBy(asc(routineLogs.logDate), asc(routineLogs.id));
  const tasks = logs.filter(log => log.kind === "task");
  for (const goal of goals) {
    const matching = goal.goalRoutineId === null ? tasks : tasks.filter(log => log.routineId === goal.goalRoutineId);
    const hit = matching[Math.max(1, goal.weeklyTarget) - 1];
    const existing = logs.find(log => log.kind === "goal" && log.routineId === goal.id);
    if (hit && !existing) {
      await tx.insert(routineLogs).values({ profileId, routineId: goal.id, logDate: hit.logDate, xpAwarded: goal.xp, kind: "goal" }).onConflictDoNothing();
    } else if (!hit && existing) {
      await tx.delete(routineLogs).where(eq(routineLogs.id, existing.id));
    } else if (hit && existing && hit.logDate !== existing.logDate) {
      await tx.update(routineLogs).set({ logDate: hit.logDate }).where(eq(routineLogs.id, existing.id));
    }
  }
}

function toDto(row: Routine, titles: Map<number, string>): RoutineDto {
  return {
    id: row.id, kind: row.kind === "goal" ? "goal" : "task", title: row.title,
    emoji: row.emoji, description: row.description, period: row.period, color: row.color,
    xp: row.xp, days: row.days.split(",").map(Number).filter(day => day >= 1 && day <= 7),
    weeklyTarget: row.weeklyTarget, goalRoutineId: row.goalRoutineId,
    goalTitle: row.goalRoutineId == null ? null : (titles.get(row.goalRoutineId) ?? null),
    isMission: row.isMission, active: row.active, position: row.position,
  };
}

export async function buildState(profileId: number, requestedDate?: string, referenceToday?: string): Promise<StateDto | null> {
  const today = isDayKey(referenceToday) ? referenceToday : todayKey();
  const date = isDayKey(requestedDate) ? requestedDate : today;
  const dates = weekKeys(date);
  const [lo, hi] = [dates[0], dates[6]];
  // O histórico do jogo não leva nem a chave de ativação nem o PIN.
  const [[profile], rows, logs, items] = await Promise.all([
    db.select({ id: profiles.id, name: profiles.name, creatureId: profiles.creatureId, paletteId: profiles.paletteId })
      .from(profiles).where(eq(profiles.id, profileId)),
    db.select().from(routines).where(and(eq(routines.profileId, profileId), eq(routines.archived, false)))
      .orderBy(asc(routines.position), asc(routines.id)),
    db.select().from(routineLogs).where(eq(routineLogs.profileId, profileId)).orderBy(asc(routineLogs.logDate), asc(routineLogs.id)),
    db.select().from(profileItems).where(eq(profileItems.profileId, profileId)),
  ]);
  if (!profile) return null;

  const titles = new Map(rows.map(row => [row.id, row.title]));
  const list = rows.map(row => toDto(row, titles));
  const tasks = list.filter(row => row.kind === "task" && row.active);
  const weekLogs = logs.filter(log => log.logDate >= lo && log.logDate <= hi);
  const checks = new Map<string, Set<number>>();
  const xpByDate = new Map<string, number>();
  const xpByWeek = new Map<string, number>();
  let maxWeekXp = 0;
  let totalTasks = 0;
  let goalsCompleted = 0;
  let totalXp = 0;
  let starsEarned = 0;
  for (const log of logs) {
    if (log.kind === "task") {
      const completed = checks.get(log.logDate) ?? new Set<number>();
      completed.add(log.routineId);
      checks.set(log.logDate, completed);
      totalTasks++;
    } else goalsCompleted++;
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

  const schedules = Array.from({ length: 7 }, (_, i) => tasks.filter(task => task.days.includes(i + 1)));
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
    return { routine: goal, progress: Math.min(target, count), target, reached: !!reward, reachedDate: reward?.logDate ?? null };
  });

  let perfectDays = 0;
  let streak = 0;
  let bestStreak = 0;
  let lastGoodDay = "";
  let run = 0;
  for (const day of checks.keys()) {
    const {ratio} = score(day);
    if (ratio === 1) perfectDays++;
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
    const inUse = item.type === "palette" ? item.value === profile.paletteId : row.equipped;
    ownedItems.push({ itemId: item.id, name: item.name, emoji: item.emoji, type: item.type, value: item.value, price: item.price, equipped: inUse });
    starsSpent += item.price;
    if (inUse) equipped[item.type] = item.value;
  }
  const nativeColor = CREATURES.find(c => c.id === profile.creatureId)?.paletteId;
  if (!FREE_PALETTES.includes(profile.paletteId) && nativeColor !== profile.paletteId && !ownedItems.some(item => item.value === profile.paletteId)) {
    profile.paletteId = nativeColor ?? "verde";
  }
  const metrics: Record<string, number> = {
    first: totalTasks, tasks10: totalTasks, tasks50: totalTasks, tasks100: totalTasks,
    streak3: bestStreak, streak7: bestStreak, perfectday: perfectDays, goal: goalsCompleted,
    goals5: goalsCompleted, level5: level.level, stage4: maxWeekXp >= 420 ? 1 : 0, shop: ownedItems.length,
  };
  return {
    profile, profiles: [{...profile, level: level.level, stageName: stage.name, totalXp}],
    routines: list, goals, days, today: days.find(day => day.date === date) ?? days[0], date,
    weekLabel: `${formatShort(lo)} – ${formatShort(hi)}`, weekXp, totalXp,
    level: level.level, levelProgress: level.progress, levelInto: level.intoLevel, levelNeeded: level.needed,
    title: titlesForLevel(level.level), stage: {level: stage.level, name: stage.name, phrase: stage.phrase},
    nextStage: next ? {level: next.level, name: next.name, minWeekXp: next.minWeekXp} : null,
    stars: Math.max(0, starsEarned - starsSpent), starsEarned, starsSpent, streak, bestStreak, totalTasks,
    perfectDays, goalsCompleted, ownedItems, equipped, mission: missionForDate(date),
    badges: BADGES.map(badge => {
      const value = metrics[badge.id] ?? 0;
      return { ...badge, value, earned: value >= badge.target, progress: Math.min(1, value / badge.target) };
    }),
  };
}
