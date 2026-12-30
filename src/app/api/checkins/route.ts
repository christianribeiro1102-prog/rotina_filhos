import { serverFail } from "@/lib/server-errors";
import { ensureSchemaSafe } from "@/lib/migrate";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { routineLogs, routines } from "@/db/schema";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { buildState, syncGoalRewards } from "@/lib/state";
import { starsForXp } from "@/lib/game";
import { isDayKey, isoDay, todayKey } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  await ensureSchemaSafe();
  try {
    const body = await request.json().catch(() => null);
    const profile = await currentProfile(request, Number(body?.profileId));
    if (!profile) return denied();
    const profileId = profile.id;
    const routineId = Number(body.routineId);
    const completed = body.completed;
    if (!Number.isSafeInteger(routineId) || typeof completed !== "boolean") return problem("Dados da tarefa inválidos.");
    const today = isDayKey(body.today) ? body.today : todayKey();
    const date = body.date ?? today;
    if (!isDayKey(date) || date > today) return problem("Esse dia ainda não chegou.");

    // A operação expressa o estado desejado, não uma inversão. O índice único
    // (perfil + tarefa + dia) impede XP duplicado mesmo com reenvio ou toque duplo.
    const [routine] = await db.select().from(routines).where(and(
      eq(routines.id, routineId), eq(routines.profileId, profileId), eq(routines.kind, "task"), eq(routines.archived, false),
    ));
    if (!routine || !routine.active || !routine.days.split(",").includes(String(isoDay(date)))) {
      return problem("A tarefa mudou em outro aparelho. Atualize a rotina.", 409);
    }
    const changed = completed
      ? await db.insert(routineLogs).values({ profileId, routineId, logDate: date, xpAwarded: routine.xp, kind: "task" })
        .onConflictDoNothing().returning({ id: routineLogs.id })
      : await db.delete(routineLogs).where(and(eq(routineLogs.profileId, profileId), eq(routineLogs.routineId, routineId),
        eq(routineLogs.logDate, date), eq(routineLogs.kind, "task"))).returning({ id: routineLogs.id });

    if (changed.length) await syncGoalRewards(db, profileId, date);
    const reward = completed && changed.length
      ? { xp: routine.xp, stars: starsForXp(routine.xp), emoji: routine.emoji }
      : null;
    return reply({ reward, state: await buildState(profileId, body.viewDate ?? date, today) });
  } catch (error) {
    return serverFail("checkins.POST", error, "A tarefa ainda não foi sincronizada.");
  }
}
