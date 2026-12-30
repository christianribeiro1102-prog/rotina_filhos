import { serverFail } from "@/lib/server-errors";
import { ensureSchemaSafe } from "@/lib/migrate";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { routines } from "@/db/schema";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { isDayKey, todayKey } from "@/lib/dates";
import { routineData } from "@/lib/routine-data";
import { buildState, syncGoalRewards } from "@/lib/state";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  await ensureSchemaSafe();
  try {
    const body = await request.json().catch(() => null);
    const profile = await currentProfile(request, Number(body?.profileId));
    if (!profile) return denied();
    const draft = await routineData(profile.id, body);
    if (!draft) return problem("Confira o nome e os dias da rotina ou a tarefa escolhida.");
    const today = isDayKey(body.today) ? body.today : todayKey();
    const [last] = await db.select({ position: routines.position }).from(routines)
      .where(eq(routines.profileId, profile.id)).orderBy(desc(routines.position)).limit(1);
    const [row] = await db.insert(routines).values({ ...draft, position: (last?.position ?? -1) + 1 })
      .returning({ id: routines.id });
    if (draft.kind === "goal") await syncGoalRewards(db, profile.id, today);
    return reply({ routineId: row.id, state: await buildState(profile.id, undefined, today) });
  } catch (error) {
    return serverFail("routines.POST", error);
  }
}
