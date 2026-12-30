import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profileItems, profiles, routineLogs, routines } from "@/db/schema";
import { ensureSchemaSafe } from "@/lib/migrate";
import { serverFail } from "@/lib/server-errors";
import { problem, rememberDevice } from "@/lib/access";
import { buildState } from "@/lib/state";
import { CREATURES, FREE_PALETTES, ITEM_BY_ID } from "@/lib/game";
import { isDayKey } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const int = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
const flag = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/**
 * Traz para o banco um perfil que foi criado no modo local (sem banco configurado).
 * Mantém rotinas, pontos, histórico e itens comprados; devolve a chave de ativação nova.
 */
export async function POST(request: Request) {
  await ensureSchemaSafe();
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return problem("Dados inválidos.");
    const name = text(body.name, 22);
    if (name.length < 2) return problem("Apelido inválido.");
    const creature = CREATURES.find(option => option.id === body.creatureId) ?? CREATURES[0];
    const paletteId = FREE_PALETTES.includes(String(body.paletteId)) ? String(body.paletteId) : creature.paletteId;

    const incoming = (Array.isArray(body.routines) ? body.routines : []).filter(isObject).slice(0, 150);
    const logs = (Array.isArray(body.logs) ? body.logs : []).filter(isObject).slice(0, 5000);
    const items = (Array.isArray(body.items) ? body.items : []).filter(isObject).slice(0, 60);

    const [profile] = await db.insert(profiles).values({ name, creatureId: creature.id, paletteId })
      .returning({ id: profiles.id, key: profiles.activationKey });
    if (!profile) return problem("Não foi possível criar o perfil na nuvem.", 500);

    // 1ª passada: rotinas (ainda sem o vínculo meta → tarefa)
    const idMap = new Map<number, number>();
    for (const row of incoming) {
      const title = text(row.title, 42);
      if (title.length < 2) continue;
      const kind = row.kind === "goal" ? "goal" : "task";
      const [created] = await db.insert(routines).values({
        profileId: profile.id, kind, title,
        emoji: text(row.emoji, 12) || "⭐",
        description: text(row.description, 120) || null,
        period: text(row.period, 12) || (kind === "goal" ? "meta" : "manha"),
        color: text(row.color, 9) || "#FF7A59",
        xp: int(row.xp, 5, 100, kind === "goal" ? 50 : 10),
        days: text(row.days, 20) || "1,2,3,4,5,6,7",
        weeklyTarget: kind === "goal" ? int(row.weeklyTarget, 1, 30, 3) : 0,
        goalRoutineId: null,
        isMission: flag(row.isMission, false), active: flag(row.active, true), archived: flag(row.archived, false),
        position: int(row.position, 0, 9999, 0),
      }).returning({ id: routines.id });
      const localId = Number(row.id);
      if (Number.isSafeInteger(localId)) idMap.set(localId, created.id);
    }

    // 2ª passada: liga cada meta à tarefa correspondente
    for (const row of incoming) {
      if (row.kind !== "goal" || row.goalRoutineId === null || row.goalRoutineId === undefined) continue;
      const targetId = idMap.get(Number(row.id));
      const parentId = idMap.get(Number(row.goalRoutineId));
      if (targetId && parentId) await db.update(routines).set({ goalRoutineId: parentId }).where(eq(routines.id, targetId));
    }

    // Histórico de pontos (tarefas e metas concluídas)
    for (const log of logs) {
      const routineId = idMap.get(Number(log.routineId));
      const logDate = isDayKey(log.logDate) ? log.logDate : null;
      if (!routineId || !logDate) continue;
      await db.insert(routineLogs).values({
        profileId: profile.id, routineId, logDate,
        xpAwarded: int(log.xpAwarded, 0, 200, 0), kind: log.kind === "goal" ? "goal" : "task",
      }).onConflictDoNothing();
    }

    // Itens comprados na lojinha
    for (const item of items) {
      const id = text(item.itemId, 40);
      if (!ITEM_BY_ID[id]) continue;
      await db.insert(profileItems).values({ profileId: profile.id, itemId: id, equipped: flag(item.equipped, false) })
        .onConflictDoNothing();
    }

    return rememberDevice(request, profile.key, await buildState(profile.id, undefined, typeof body.today === "string" ? body.today : undefined));
  } catch (error) {
    return serverFail("import.POST", error);
  }
}
