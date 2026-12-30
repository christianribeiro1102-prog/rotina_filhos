import { serverFail } from "@/lib/server-errors";
import { ensureSchemaSafe } from "@/lib/migrate";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, profileItems } from "@/db/schema";
import { currentProfile, denied, problem, reply, rememberDevice } from "@/lib/access";
import { buildState } from "@/lib/state";
import { CREATURES, FREE_PALETTES, ITEM_BY_ID } from "@/lib/game";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  await ensureSchemaSafe();
  try {
    const profile = await currentProfile(request, Number((await context.params).id));
    if (!profile) return denied();
    const body = await request.json().catch(() => null);
    if (!body) return problem("Dados inválidos.");
    const patch: { name?: string; creatureId?: string; paletteId?: string } = {};
    if (typeof body.name === "string") {
      const name = String(body.name).trim().slice(0, 22);
      if (name.length < 2) return problem("Use pelo menos 2 letras no apelido.");
      patch.name = name;
    }
    const creature = CREATURES.find(c => c.id === body.creatureId);
    if (creature && profile.creatureId !== creature.id) {
      patch.creatureId = creature.id;
      patch.paletteId = creature.paletteId;
    }
    if (typeof body.paletteId === "string") {
      const owned = await db.select().from(profileItems).where(eq(profileItems.profileId, profile.id));
      const native = CREATURES.find(c => c.id === (patch.creatureId ?? profile.creatureId))?.paletteId;
      const allowed = FREE_PALETTES.includes(body.paletteId) || body.paletteId === native || owned.some(row => ITEM_BY_ID[row.itemId]?.value === body.paletteId);
      if (!allowed) return problem("Você ainda não desbloqueou essa cor.");
      patch.paletteId = body.paletteId;
    }
    if (Object.keys(patch).length) await db.update(profiles).set(patch).where(eq(profiles.id, profile.id));
    return reply({ state: await buildState(profile.id, undefined, body.today) });
  } catch (error) {
    return serverFail("profiles.PATCH", error);
  }
}

export async function DELETE(request: Request, context: Context) {
  await ensureSchemaSafe();
  try {
    const profile = await currentProfile(request, Number((await context.params).id));
    if (!profile) return denied();
    const body = await request.json().catch(() => null);
    if (body?.confirmation !== profile.name) return problem("Confira o apelido para confirmar.");
    await db.delete(profiles).where(eq(profiles.id, profile.id));
    return rememberDevice(request, null, null);
  } catch (error) {
    return serverFail("profiles.DELETE", error);
  }
}
