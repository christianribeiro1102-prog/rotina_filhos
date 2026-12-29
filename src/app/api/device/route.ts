import { ensureSchema } from "@/lib/migrate";
import type { NextRequest } from "next/server";
import { buildState } from "@/lib/state";
import { denied, problem, profileForKey, rememberDevice, reply, RESUME_COOKIE } from "@/lib/access";

export const dynamic = "force-dynamic";

// O link é reutilizável no próximo celular; a ativação nunca recria a rotina.
export async function POST(request: NextRequest) {
  await ensureSchema();
  try {
    if (request.headers.get("X-Rotina-Device") !== "1") return denied();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return problem("Dados inválidos.");
    const resume = body.key === undefined;
    const key = resume ? request.cookies.get(RESUME_COOKIE)?.value : body.key;
    if (resume && !key) return reply({ key: null, state: null });
    const profile = await profileForKey(key);
    if (!profile) return resume ? rememberDevice(request, null, null) : denied();
    const state = await buildState(profile.id, undefined, body.today);
    if (!state) return denied();
    return rememberDevice(request, profile.activationKey, state);
  } catch {
    return problem("Não foi possível abrir a rotina. Verifique sua conexão e tente de novo.", 503);
  }
}

export async function DELETE(request: NextRequest) {
  await ensureSchema();
  if (request.headers.get("X-Rotina-Device") !== "1") return denied();
  return rememberDevice(request, null, null);
}
