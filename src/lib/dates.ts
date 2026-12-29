// Utilitários de data. Tudo em 'YYYY-MM-DD' (data local) para casar com o banco.

export function toKey(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayKey(): string {
  return toKey(new Date());
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function isDayKey(key: unknown): key is string {
  return typeof key === "string" && /^\d{4}-\d{2}-\d{2}$/.test(key) && toKey(fromKey(key)) === key;
}

export function addDays(key: string, amount: number): string {
  const date = fromKey(key);
  date.setDate(date.getDate() + amount);
  return toKey(date);
}

/** Segunda-feira da semana da data informada. */
export function weekStart(key: string): string {
  const date = fromKey(key);
  const day = date.getDay(); // 0 = domingo
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return toKey(date);
}

export function weekKeys(key: string): string[] {
  const start = weekStart(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** ISO: 1 = segunda ... 7 = domingo */
export function isoDay(key: string): number {
  const day = fromKey(key).getDay();
  return day === 0 ? 7 : day;
}

const WEEKDAYS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function formatLong(key: string): string {
  const date = fromKey(key);
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
}

export function formatShort(key: string): string {
  const date = fromKey(key);
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

export function relativeLabel(key: string, today: string): string {
  if (key === today) return "Hoje";
  if (key === addDays(today, -1)) return "Ontem";
  if (key === addDays(today, 1)) return "Amanhã";
  return formatShort(key);
}

export function greetingForHour(hour = new Date().getHours()): string {
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}
