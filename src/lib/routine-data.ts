import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { routines, type Routine } from "@/db/schema";
import { COLOR_OPTIONS } from "./game";

function numberField(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

export async function routineData(profileId: number, body: Record<string,unknown>, existing?: Routine) {
  const goal = (existing?.kind ?? body.kind) === "goal";
  const title = String(body.title ?? existing?.title ?? "").trim().slice(0, 42);
  const supplied = body.days ?? existing?.days ?? "1,2,3,4,5,6,7";
  const days = Array.from(new Set((Array.isArray(supplied) ? supplied : String(supplied).split(","))
    .map(Number).filter(day => Number.isInteger(day) && day >= 1 && day <= 7))).sort().join(",");
  if (title.length < 2 || !days) return null;
  const period = String(body.period ?? existing?.period ?? "manha");
  const taskId = body.goalRoutineId === undefined ? existing?.goalRoutineId : body.goalRoutineId;
  const goalRoutineId = goal && taskId != null ? Number(taskId) : null;
  if (goalRoutineId !== null) {
    if (!Number.isSafeInteger(goalRoutineId)) return null;
    const [target] = await db.select({ id: routines.id }).from(routines).where(and(eq(routines.profileId, profileId),
      eq(routines.id, goalRoutineId), eq(routines.archived, false), eq(routines.kind, "task")));
    if (!target) return null;
  }
  return {
    profileId, title, kind: goal ? "goal" : "task",
    period: goal ? "meta" : ["manha", "tarde", "noite", "missao"].includes(period) ? period : "manha",
    isMission: !!existing?.isMission && period === "missao" && title === existing.title,
    emoji: String(body.emoji ?? existing?.emoji ?? "⭐").trim().slice(0, 12) || "⭐",
    color: COLOR_OPTIONS.find(c => c === String(body.color).toUpperCase()) ?? existing?.color ?? COLOR_OPTIONS[0],
    xp: numberField(body.xp, 5, 100, existing?.xp ?? (goal ? 50 : 10)), days,
    description: String(body.description ?? existing?.description ?? "").trim().slice(0, 120) || null,
    active: typeof body.active === "boolean" ? body.active : existing?.active ?? true,
    weeklyTarget: goal ? numberField(body.weeklyTarget, 1, 30, existing?.weeklyTarget ?? 3) : 0,
    goalRoutineId,
  };
}
