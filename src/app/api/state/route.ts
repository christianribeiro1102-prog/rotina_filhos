import { serverFail } from "@/lib/server-errors";
import { ensureSchemaSafe } from "@/lib/migrate";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { buildState } from "@/lib/state";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  await ensureSchemaSafe();
  try {
    const params = new URL(request.url).searchParams;
    const profile = await currentProfile(request, params.has("profileId") ? Number(params.get("profileId")) : undefined);
    if (!profile) return denied();
    const state = await buildState(profile.id, params.get("date") ?? undefined, params.get("today") ?? undefined);
    if (!state) return denied();
    return reply({ state });
  } catch (error) {
    return serverFail("state.GET", error, "Não consegui carregar sua rotina agora.");
  }
}
