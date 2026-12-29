/** A chave viaja no fragmento, que não vai para os logs de navegação ou prévias de links. */
export const KEY_HEADER = "X-Rotina-Access";

export function isKey(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function parseActivation(value: string): string | null {
  // Só lemos a chave; nunca redirecionamos para uma URL colada.
  const candidate = value.trim().split("#").pop()?.trim().toLowerCase();
  return isKey(candidate) ? candidate : null;
}

export function activationLink(key: string): string {
  if (!isKey(key) || typeof window === "undefined") return "";
  const base = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
  return new URL(`/ativar#${key}`, base).href;
}
