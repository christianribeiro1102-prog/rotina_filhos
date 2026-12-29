import { ensureSchema } from "@/lib/migrate";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, routineLogs, routines } from "@/db/schema";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { buildState, syncGoalRewards } from "@/lib/state";
import { starsForXp } from "@/lib/game";
import { isDayKey, isoDay, todayKey } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await ensureSchema();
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

    // A operação expressa o estado desejado, não uma inversão. Se o celular enviar
    // de novo um check interrompido, a chave única e a transação impedem XP duplo.
    const result = await db.transaction(async tx => {
      await tx.select({ id: profiles.id }).from(profiles).where(eq(profiles.id, profileId)).for("update");
      const [routine] = await tx.select().from(routines).where(and(
        eq(routines.id, routineId), eq(routines.profileId, profileId), eq(routines.kind, "task"), eq(routines.archived, false),
      ));
      if (!routine || !routine.active || !routine.days.split(",").includes(String(isoDay(date)))) return null;
      const changed = completed
        ? await tx.insert(routineLogs).values({ profileId, routineId, logDate: date, xpAwarded: routine.xp, kind: "task" })
          .onConflictDoNothing().returning({ id: routineLogs.id })
        : await tx.delete(routineLogs).where(and(eq(routineLogs.profileId, profileId), eq(routineLogs.routineId, routineId),
          eq(routineLogs.logDate, date), eq(routineLogs.kind, "task"))).returning({ id: routineLogs.id });
      if (changed.length) await syncGoalRewards(tx, profileId, date);
      return { reward: completed && changed.length ? { xp: routine.xp, stars: starsForXp(routine.xp), emoji: routine.emoji } : null };
    });
    if (!result) return problem("A tarefa mudou em outro aparelho. Atualize a rotina.", 409);
    return reply({ ...result, state: await buildState(profileId, body.viewDate ?? date, today) });
  } catch {
    return problem("A tarefa ainda não foi sincronizada.", 503);
  }
}
