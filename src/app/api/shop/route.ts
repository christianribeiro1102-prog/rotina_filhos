import { ensureSchema } from "@/lib/migrate";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { profileItems, profiles, routineLogs } from "@/db/schema";
import { currentProfile, denied, problem, reply } from "@/lib/access";
import { buildState } from "@/lib/state";
import { CREATURES, ITEM_BY_ID, SHOP_ITEMS, starsForXp } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await ensureSchema();
    const body = await request.json().catch(() => null);
    const profile = await currentProfile(request, Number(body?.profileId));
    if (!profile) return denied();
    const profileId = profile.id;
    const item = SHOP_ITEMS.find(option => option.id === body.itemId);
    if (!item || !["buy", "equip", "unequip"].includes(body.action)) return problem("Escolha um item da loja.");
    const issue = await db.transaction(async tx => {
      await tx.select({ id: profiles.id }).from(profiles).where(eq(profiles.id, profileId)).for("update");
      const owned = await tx.select().from(profileItems).where(eq(profileItems.profileId, profileId));
      const has = owned.some(row => row.itemId === item.id);
      if (body.action === "buy") {
        if (has) return "Você já tem esse item!";
        const logs = await tx.select({ xp: routineLogs.xpAwarded }).from(routineLogs).where(eq(routineLogs.profileId, profileId));
        const balance = logs.reduce((sum, row) => sum + starsForXp(row.xp), 0)
          - owned.reduce((sum, row) => sum + (ITEM_BY_ID[row.itemId]?.price ?? 0), 0);
        if (balance < item.price) return `Faltam ${item.price - Math.max(0, balance)} estrelas.`;
        await tx.insert(profileItems).values({profileId, itemId: item.id});
      } else if (!has) return "Desbloqueie esse item primeiro!";
      const equip = body.action !== "unequip";
      if (item.type === "palette") {
        const native = CREATURES.find(c => c.id === profile.creatureId)?.paletteId ?? "verde";
        await tx.update(profiles).set({paletteId: equip ? item.value : native}).where(eq(profiles.id, profileId));
      } else {
        const ids = SHOP_ITEMS.filter(other => other.type === item.type).map(other => other.id);
        await tx.update(profileItems).set({ equipped: false }).where(and(eq(profileItems.profileId, profileId), inArray(profileItems.itemId, ids)));
        if (equip) await tx.update(profileItems).set({ equipped: true }).where(and(eq(profileItems.profileId, profileId), eq(profileItems.itemId, item.id)));
      }
    });
    if (issue) return problem(issue);
    return reply({state: await buildState(profileId, undefined, body.today)});
  } catch {
    return problem("Não consegui salvar sua compra.", 500);
  }
}
