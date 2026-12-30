import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { isKey, normalizeLegacyCode, KEY_HEADER } from "./activation";
import type { StateDto } from "./types";

export const RESUME_COOKIE = "rd_device_v1";

export async function profileForKey(key: unknown) {
  if (!isKey(key)) return null;
  const [row] = await db.select({
    id: profiles.id, name: profiles.name, creatureId: profiles.creatureId,
    paletteId: profiles.paletteId, activationKey: profiles.activationKey,
  }).from(profiles).where(eq(profiles.activationKey, key)).limit(1);
  return row || null;
}

/** Aceita a chave nova (UUID) ou o código curto do app anterior (ex.: IAN-AB12). */
export async function resolveProfile(value: unknown) {
  const direct = await profileForKey(value);
  if (direct) return direct;
  if (typeof value !== "string") return null;
  const code = normalizeLegacyCode(value);
  if (code.length < 4 || code.length > 16) return null;
  try {
    const [row] = await db.select({
      id: profiles.id, name: profiles.name, creatureId: profiles.creatureId,
      paletteId: profiles.paletteId, activationKey: profiles.activationKey,
    }).from(profiles).where(sql`upper(regexp_replace(coalesce(${profiles.activationCode}, ''), '[^A-Za-z0-9]', '', 'g')) = ${code}`).limit(1);
    return row || null;
  } catch {
    return null;
  }
}

/** As operações sempre exigem a chave explícita deste perfil, não o cookie ambiente.
 * Assim duas abas e até duas crianças num aparelho não misturam gravações. */
export async function currentProfile(request: Request, expectedId?: number) {
  const row = await profileForKey(request.headers.get(KEY_HEADER));
  if (!row || (expectedId !== undefined && row.id !== expectedId)) return null;
  return row;
}

const privateHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
export function reply(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: privateHeaders });
}
export function problem(error: string, status = 400) {
  return reply({ error }, status);
}
export function denied() {
  return problem("Este link não está ativo. Confira se copiou o link inteiro.", 401);
}

/** Uma segunda forma de retomar o perfil, inclusive quando o sistema copia só os
 * cookies do navegador ao instalar o app na tela inicial. */
export function rememberDevice(request: Request, key: string | null, state: StateDto | null) {
  const response = reply({ key, profileId: state?.profile.id, state });
  response.cookies.set(RESUME_COOKIE, key ?? "", {
    path: "/api/device", httpOnly: true, sameSite: "lax",
    secure: request.headers.get("x-forwarded-proto") === "https" || new URL(request.url).protocol === "https:",
    maxAge: key ? 365 * 86400 : 0,
  });
  return response;
}
