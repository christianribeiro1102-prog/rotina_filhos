import { serverFail } from "@/lib/server-errors";
import { ensureSchemaSafe } from "@/lib/migrate";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { buildState } from "@/lib/state";
import { seedDefaultRoutines } from "@/lib/seed";
import { CREATURES, FREE_PALETTES } from "@/lib/game";
import { currentProfile, denied, problem, rememberDevice, reply } from "@/lib/access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  await ensureSchemaSafe();
  try {
    const profile = await currentProfile(request);
    if (!profile) return denied();
    const state = await buildState(profile.id);
    return reply({ profiles: state?.profiles ?? [] });
  } catch (error) {
    return serverFail("profiles.GET", error);
  }
}

export async function POST(request: Request) {
  await ensureSchemaSafe();
  try {
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 22) : "";
    if (name.length < 2) return problem("Escreva um apelido com pelo menos 2 letras.");
    const creature = CREATURES.find(c => c.id === body.creatureId) ?? CREATURES[0];
    const paletteId = FREE_PALETTES.includes(body.paletteId) ? body.paletteId : creature.paletteId;

    // Sem transação de propósito: ambientes como Cloudflare Workers podem bloquear
    // BEGIN/COMMIT. A criação do perfil é uma única instrução atômica.
    const [profile] = await db.insert(profiles).values({ name, creatureId: creature.id, paletteId })
      .returning({ id: profiles.id, key: profiles.activationKey });
    if (!profile) return problem("Não consegui criar o perfil agora. Tente de novo.", 500);

    if (body.seed !== false) {
      try {
        await seedDefaultRoutines(profile.id);
      } catch (seedError) {
        // O perfil existe mesmo que a rotina inicial falhe; a família pode recriá-la depois.
        console.error("[profiles.POST] rotina padrão não criada:", seedError);
      }
    }
    return rememberDevice(request, profile.key, await buildState(profile.id, undefined, body.today));
  } catch (error) {
    return serverFail("profiles.POST", error);
  }
}
