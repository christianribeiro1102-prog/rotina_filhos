import { ensureSchema } from "@/lib/migrate";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { buildState } from "@/lib/state";
import { seedDefaultRoutines } from "@/lib/seed";
import { CREATURES, FREE_PALETTES } from "@/lib/game";
import { currentProfile, denied, problem, rememberDevice, reply } from "@/lib/access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureSchema();
    const profile = await currentProfile(request);
    if (!profile) return denied();
    const state = await buildState(profile.id);
    return reply({ profiles: state?.profiles ?? [] });
  } catch {
    return problem("Não foi possível conectar ao banco de dados.", 503);
  }
}

export async function POST(request: Request) {
  try {
    await ensureSchema();
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 22) : "";
    if (name.length < 2) return problem("Escreva um apelido com pelo menos 2 letras.");
    const creature = CREATURES.find(c => c.id === body.creatureId) ?? CREATURES[0];
    const paletteId = FREE_PALETTES.includes(body.paletteId) ? body.paletteId : creature.paletteId;
    const profile = await db.transaction(async tx => {
      const [row] = await tx.insert(profiles).values({ name, creatureId: creature.id, paletteId })
        .returning({ id: profiles.id, key: profiles.activationKey });
      if (body.seed !== false) await seedDefaultRoutines(row.id, tx);
      return row;
    });
    return rememberDevice(request, profile.key, await buildState(profile.id, undefined, body.today));
  } catch {
    return problem("Não consegui salvar o perfil. Tente de novo.", 500);
  }
}
