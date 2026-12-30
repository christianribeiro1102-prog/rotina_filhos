import { serverFail } from "@/lib/server-errors";
import { ensureSchemaSafe } from "@/lib/migrate";
import { currentProfile, denied, reply } from "@/lib/access";
import { buildState } from "@/lib/state";
import { seedDefaultRoutines } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSchemaSafe();
  try {
    const profile = await currentProfile(request, Number((await params).id));
    if (!profile) return denied();
    const body = await request.json().catch(() => null);
    const count = await seedDefaultRoutines(profile.id);
    return reply({ count, state: await buildState(profile.id, undefined, body?.today) });
  } catch (error) {
    return serverFail("profiles.seed", error);
  }
}
