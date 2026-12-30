import { serverFail } from "@/lib/server-errors";
import { ensureSchemaSafe } from "@/lib/migrate";
import type { NextRequest } from "next/server";
import { buildState } from "@/lib/state";
import { denied, problem, rememberDevice, reply, resolveProfile, RESUME_COOKIE } from "@/lib/access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// O link é reutilizável no próximo celular; a ativação nunca recria a rotina.
export async function POST(request: NextRequest) {
  await ensureSchemaSafe();
  try {
    if (request.headers.get("X-Rotina-Device") !== "1") return denied();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return problem("Dados inválidos.");
    const resume = body.key === undefined;
    const key = resume ? request.cookies.get(RESUME_COOKIE)?.value : body.key;
    if (resume && !key) return reply({ key: null, state: null });
    const profile = await resolveProfile(key);
    if (!profile) return resume ? rememberDevice(request, null, null) : denied();
    const state = await buildState(profile.id, undefined, body.today);
    if (!state) return denied();
    return rememberDevice(request, profile.activationKey, state);
  } catch (error) {
    return serverFail("device.POST", error, "Não foi possível abrir a rotina. Verifique sua conexão e tente de novo.");
  }
}

export async function DELETE(request: NextRequest) {
  await ensureSchemaSafe();
  if (request.headers.get("X-Rotina-Device") !== "1") return denied();
  return rememberDevice(request, null, null);
}
