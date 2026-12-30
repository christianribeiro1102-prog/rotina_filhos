/** A chave viaja no fragmento, que não vai para os logs de navegação ou prévias de links. */
export const KEY_HEADER = "X-Rotina-Access";

export function isKey(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

/** Códigos curtos do app antigo (ex.: IAN-AB12): mantidos para não perder perfis já criados. */
export function normalizeLegacyCode(value: string): string {
  return value
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
}

export function parseActivation(value: string): string | null {
  // Só lemos a chave; nunca redirecionamos para uma URL colada.
  const trimmed = value.trim();
  if (!trimmed) return null;
  const candidate = trimmed.split("#").pop()?.trim().toLowerCase();
  if (isKey(candidate)) return candidate;
  const looksLikeUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) || /[./@]/.test(trimmed.replace(/^[a-z]+:\/\//i, ""));
  if (looksLikeUrl) {
    const match = trimmed.match(/[?&](?:codigo|code|ativacao|activation)=([^&#\s]+)/i);
    if (!match) return null;
    const legacy = normalizeLegacyCode(decodeURIComponent(match[1]));
    return legacy.length >= 4 ? legacy : null;
  }
  const legacy = normalizeLegacyCode(trimmed);
  return legacy.length >= 4 && legacy.length <= 16 ? legacy : null;
}

export function activationLink(key: string): string {
  if (!isKey(key) || typeof window === "undefined") return "";
  const base = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
  return new URL(`/ativar#${key}`, base).href;
}
