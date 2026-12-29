import { ensureSchema } from "@/lib/migrate";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { profiles, routines } from "@/db/schema";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { isDayKey, todayKey } from "@/lib/dates";
import { routineData } from "@/lib/routine-data";
import { buildState, syncGoalRewards } from "@/lib/state";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

async function findRoutine(request: Request, context: Context) {
  const id = Number((await context.params).id);
  const profile = await currentProfile(request);
  if (!profile || !Number.isSafeInteger(id)) return null;
  const [routine] = await db.select().from(routines).where(and(
    eq(routines.id, id), eq(routines.profileId, profile.id), eq(routines.archived, false),
  ));
  return routine ?? null;
}

export async function PATCH(request: Request, context: Context) {
  try {
    await ensureSchema();
    const existing = await findRoutine(request, context);
    if (!existing) return denied();
    const body = await request.json().catch(() => null);
    if (!body) return problem("Dados inválidos.");
    const draft = await routineData(existing.profileId, body, existing);
    if (!draft) return problem("Confira o nome e os dias da rotina ou a tarefa escolhida.");
    const today = isDayKey(body.today) ? body.today : todayKey();
    await db.transaction(async tx => {
      await tx.select({id: profiles.id}).from(profiles).where(eq(profiles.id, existing.profileId)).for("update");
      await tx.update(routines).set(draft).where(eq(routines.id, existing.id));
      if (draft.kind === "goal") await syncGoalRewards(tx, existing.profileId, today);
    });
    return reply({ state: await buildState(existing.profileId, undefined, today) });
  } catch {
    return problem("Não consegui salvar a rotina. Tente de novo.", 500);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    await ensureSchema();
    const existing = await findRoutine(request, context);
    if (!existing) return denied();
    await db.update(routines).set({archived:true, active:false}).where(and(eq(routines.profileId, existing.profileId),
      or(eq(routines.id, existing.id),eq(routines.goalRoutineId, existing.id))));
    const today = new URL(request.url).searchParams.get("today") ?? undefined;
    return reply({ state: await buildState(existing.profileId, undefined, today) });
  } catch {
    return problem("Não consegui retirar a rotina.", 500);
  }
}
