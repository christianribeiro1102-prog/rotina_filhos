import { ensureSchema } from "@/lib/migrate";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { buildState } from "@/lib/state";
import { seedDefaultRoutines } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request, {params}: {params: Promise<{ id: string }>}) {
  try {
    await ensureSchema();
    const profile = await currentProfile(request, Number((await params).id));
    if (!profile) return denied();
    const body = await request.json().catch(() => null);
    const count = await db.transaction(async tx => {
      await tx.select({id:profiles.id}).from(profiles).where(eq(profiles.id, profile.id)).for("update");
      return seedDefaultRoutines(profile.id, tx);
    });
    return reply({ count, state: await buildState(profile.id, undefined, body?.today) });
  } catch {
    return problem("Não consegui restaurar a rotina.", 500);
  }
}
