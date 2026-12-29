import { ensureSchema } from "@/lib/migrate";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { buildState } from "@/lib/state";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureSchema();
    const params = new URL(request.url).searchParams;
    const profile = await currentProfile(request, params.has("profileId") ? Number(params.get("profileId")) : undefined);
    if (!profile) return denied();
    const state = await buildState(profile.id, params.get("date") ?? undefined, params.get("today") ?? undefined);
    if (!state) return denied();
    return reply({ state });
  } catch {
    return problem("Não consegui carregar sua rotina agora.", 503);
  }
}
