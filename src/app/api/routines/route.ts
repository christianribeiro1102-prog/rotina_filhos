import { ensureSchema } from "@/lib/migrate";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, routines } from "@/db/schema";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { isDayKey, todayKey } from "@/lib/dates";
import { routineData } from "@/lib/routine-data";
import { buildState, syncGoalRewards } from "@/lib/state";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await ensureSchema();
    const body = await request.json().catch(() => null);
    const profile = await currentProfile(request, Number(body?.profileId));
    if (!profile) return denied();
    const draft = await routineData(profile.id, body);
    if (!draft) return problem("Confira o nome e os dias da rotina ou a tarefa escolhida.");
    const today = isDayKey(body.today) ? body.today : todayKey();
    const routineId = await db.transaction(async tx => {
      await tx.select({id:profiles.id}).from(profiles).where(eq(profiles.id, profile.id)).for("update");
      const [last] = await tx.select({position:routines.position}).from(routines)
        .where(eq(routines.profileId, profile.id)).orderBy(desc(routines.position)).limit(1);
      const [row] = await tx.insert(routines).values({ ...draft, position: (last?.position ?? -1) + 1 }).returning({ id: routines.id });
      if (draft.kind === "goal") await syncGoalRewards(tx, profile.id, today);
      return row.id;
    });
    return reply({ routineId, state: await buildState(profile.id, undefined, today) });
  } catch {
    return problem("Não consegui criar a rotina. Tente de novo.", 500);
  }
}
