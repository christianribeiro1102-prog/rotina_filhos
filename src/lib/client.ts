import type { CreatureLook } from "@/components/Creature";
import { KEY_HEADER } from "./activation";
import { ApiError } from "./api-error";
import { isLocalMode, localRequest } from "./local-mode";
import type { StateDto } from "./types";

export { ApiError };

/** Chamada HTTP normal (quando o banco de dados está configurado no servidor). */
export async function api<T>(url: string, init: RequestInit = {}, key?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (key) headers.set(KEY_HEADER, key);
  if (url === "/api/device") headers.set("X-Rotina-Device", "1");
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store", credentials: "same-origin",
      // Pedidos pequenos de gravação podem terminar mesmo se a aba for fechada.
      keepalive: !!init.method && init.method !== "GET", ...init, headers,
      signal: init.signal ?? (typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(16000) : undefined),
    });
  } catch {
    throw new ApiError("Sem conexão. Verifique a internet e tente de novo.", 0);
  }
  const value = await response.json().catch(() => null);
  if (!value || !response.ok) throw new ApiError(value?.error ?? "Não foi possível salvar. Tente de novo.", response.ok ? 503 : response.status);
  return value as T;
}

/**
 * Ponto único de dados do app: usa o servidor (com banco) quando disponível e,
 * se o servidor não tiver banco configurado, responde pelo modo local do aparelho.
 */
export async function send<T>(url: string, init: RequestInit = {}, key?: string): Promise<T> {
  if (isLocalMode()) return localRequest<T>(url, init, key);
  return api<T>(url, init, key);
}

export function lookFrom(state: StateDto | null, stageOverride?: number): CreatureLook {
  if (!state) return { creatureId: "dino", paletteId: "verde", stage: 0 };
  return {
    creatureId: state.profile.creatureId, paletteId: state.profile.paletteId,
    stage: stageOverride ?? state.stage.level, hat: state.equipped.hat,
    cape: state.equipped.cape, aura: state.equipped.aura, glasses: state.equipped.glasses, pet: state.equipped.pet,
  };
}

export function moodFor(ratio: number, stage: number): "sleepy" | "happy" | "excited" {
  if (ratio >= 1) return "excited";
  if (ratio > 0 || stage >= 3) return "happy";
  return "sleepy";
}
