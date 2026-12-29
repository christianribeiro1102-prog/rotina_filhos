// Dados do jogo: personagens, cores, estágios de evolução, loja, conquistas
// e o modelo de rotina padrão (a "planilha" da semana).

export type CreatureId = "dino" | "gato" | "robo" | "coelho" | "unicornio" | "polvo";

export interface CreatureDef {
  id: CreatureId;
  name: string;
  tagline: string;
  superpower: string;
  paletteId: string;
}

export const CREATURES: CreatureDef[] = [
  {
    id: "dino",
    name: "Dino Rex",
    tagline: "Um dinossauro corajoso e cheio de energia.",
    superpower: "Força de dragão",
    paletteId: "verde",
  },
  {
    id: "gato",
    name: "Mimi Gata",
    tagline: "Esperta, curiosa e muito vaidosa.",
    superpower: "Super agilidade",
    paletteId: "laranja",
  },
  {
    id: "robo",
    name: "Bit Robô",
    tagline: "Um robozinho gênio que adora estudar.",
    superpower: "Cérebro de aço",
    paletteId: "azul",
  },
  {
    id: "coelho",
    name: "Pipoca",
    tagline: "Pula de alegria a cada tarefa cumprida.",
    superpower: "Pulo gigante",
    paletteId: "rosa",
  },
  {
    id: "unicornio",
    name: "Estrela",
    tagline: "Unicórnio mágico que espalha brilho.",
    superpower: "Magia de estrela",
    paletteId: "roxo",
  },
  {
    id: "polvo",
    name: "Bolha",
    tagline: "Faz várias tarefas ao mesmo tempo!",
    superpower: "Oito braços",
    paletteId: "turquesa",
  },
];

export interface Palette {
  id: string;
  name: string;
  body: string;
  bodyDark: string;
  belly: string;
  accent: string;
}

export const PALETTES: Record<string, Palette> = {
  verde: { id: "verde", name: "Verde Floresta", body: "#4FD18B", bodyDark: "#2FA86A", belly: "#DFF8E9", accent: "#FFE066" },
  laranja: { id: "laranja", name: "Laranja Sol", body: "#FFA24C", bodyDark: "#E97F2A", belly: "#FFEEDA", accent: "#FF6B6B" },
  azul: { id: "azul", name: "Azul Céu", body: "#5BC8F5", bodyDark: "#2E9FD1", belly: "#E1F6FF", accent: "#FFD166" },
  rosa: { id: "rosa", name: "Rosa Chiclete", body: "#FF8FC0", bodyDark: "#E4659C", belly: "#FFE7F1", accent: "#A78BFA" },
  roxo: { id: "roxo", name: "Roxo Galáxia", body: "#A78BFA", bodyDark: "#7C5CE0", belly: "#EDE6FF", accent: "#FFD166" },
  turquesa: { id: "turquesa", name: "Turquesa Mar", body: "#3ED5C0", bodyDark: "#22A999", belly: "#DDFBF6", accent: "#FF9F68" },
  fogo: { id: "fogo", name: "Vermelho Fogo", body: "#FF6B57", bodyDark: "#DE4430", belly: "#FFE4DF", accent: "#FFD166" },
  neon: { id: "neon", name: "Verde Neon", body: "#A3E635", bodyDark: "#74B620", belly: "#F1FBD9", accent: "#22D3EE" },
  dourado: { id: "dourado", name: "Dourado Campeão", body: "#FFC93D", bodyDark: "#E0A417", belly: "#FFF3D1", accent: "#FF7A59" },
  cinza: { id: "cinza", name: "Cinza Lunar", body: "#A9B4C7", bodyDark: "#7C8AA3", belly: "#EDF1F7", accent: "#5BC8F5" },
};

export interface StageDef {
  level: number;
  name: string;
  minWeekXp: number;
  phrase: string;
}

/** Evolução do personagem ao longo da semana (XP da semana atual). */
export const STAGES: StageDef[] = [
  { level: 0, name: "Sementinha", minWeekXp: 0, phrase: "Tudo começa com um passinho!" },
  { level: 1, name: "Filhote", minWeekXp: 60, phrase: "Olha só quem acordou!" },
  { level: 2, name: "Aprendiz", minWeekXp: 150, phrase: "Já tá ficando forte!" },
  { level: 3, name: "Aventureiro", minWeekXp: 280, phrase: "Nada pode parar você!" },
  { level: 4, name: "Super Herói", minWeekXp: 420, phrase: "Você é uma LENDA! 🏆" },
];

export function stageFromWeekXp(weekXp: number): StageDef {
  let current = STAGES[0];
  for (const stage of STAGES) {
    if (weekXp >= stage.minWeekXp) current = stage;
  }
  return current;
}

export function nextStage(weekXp: number): StageDef | null {
  return STAGES.find((s) => s.minWeekXp > weekXp) ?? null;
}

/** Nível permanente do jogador. */
export const XP_PER_LEVEL = 220;

export function levelInfo(totalXp: number) {
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const intoLevel = totalXp % XP_PER_LEVEL;
  return { level, intoLevel, needed: XP_PER_LEVEL, progress: intoLevel / XP_PER_LEVEL };
}

export function titlesForLevel(level: number) {
  if (level >= 20) return "Mestre da Rotina";
  if (level >= 12) return "Guardião das Estrelas";
  if (level >= 7) return "Campeão da Semana";
  if (level >= 4) return "Explorador";
  if (level >= 2) return "Aprendiz";
  return "Novato Brilhante";
}

export type ItemType = "palette" | "hat" | "cape" | "aura" | "glasses" | "pet";

export interface ShopItem {
  id: string;
  name: string;
  emoji: string;
  type: ItemType;
  price: number;
  value: string;
  description: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: "pal_roxo", name: "Roxo Galáxia", emoji: "🟣", type: "palette", price: 40, value: "roxo", description: "Pintura espacial" },
  { id: "pal_fogo", name: "Vermelho Fogo", emoji: "🔴", type: "palette", price: 40, value: "fogo", description: "Pintura quentinha" },
  { id: "pal_neon", name: "Verde Neon", emoji: "🟢", type: "palette", price: 55, value: "neon", description: "Brilha no escuro" },
  { id: "pal_dourado", name: "Dourado Campeão", emoji: "🟡", type: "palette", price: 90, value: "dourado", description: "Cor de vencedor" },
  { id: "pal_lunar", name: "Cinza Lunar", emoji: "⚪", type: "palette", price: 45, value: "cinza", description: "Cor da lua" },
  { id: "hat_bone", name: "Boné Radical", emoji: "🧢", type: "hat", price: 25, value: "cap", description: "Estilo de skatista" },
  { id: "hat_laco", name: "Laço Fofo", emoji: "🎀", type: "hat", price: 20, value: "bow", description: "Um lacinho charmoso" },
  { id: "hat_mago", name: "Chapéu de Mago", emoji: "🎩", type: "hat", price: 65, value: "wizard", description: "Cheio de magia" },
  { id: "hat_flor", name: "Coroa de Flores", emoji: "🌸", type: "hat", price: 35, value: "flowers", description: "Cheirinho de jardim" },
  { id: "cape_heroi", name: "Capa de Herói", emoji: "🦸", type: "cape", price: 60, value: "cape", description: "Voar de felicidade" },
  { id: "aura_brilho", name: "Aura Brilhante", emoji: "✨", type: "aura", price: 75, value: "aura", description: "Um brilho especial" },
  { id: "glass_divertido", name: "Óculos Divertidos", emoji: "🤓", type: "glasses", price: 30, value: "glasses", description: "Pra ler melhor" },
  { id: "pet_estrelinha", name: "Amiguinho Estrela", emoji: "🌟", type: "pet", price: 85, value: "star", description: "Um companheiro fiel" },
];

export const ITEM_BY_ID: Record<string, ShopItem> = Object.fromEntries(
  SHOP_ITEMS.map((item) => [item.id, item]),
);

export interface RoutineTemplate {
  title: string;
  emoji: string;
  description: string;
  period: string;
  color: string;
  xp: number;
  days: string;
  isMission?: boolean;
}

const ALL_DAYS = "1,2,3,4,5,6,7";
const SCHOOL_DAYS = "1,2,3,4,5";

/** Rotina padrão baseada na planilha semanal (manhã, tarde e noite). */
export const DEFAULT_ROUTINES: RoutineTemplate[] = [
  { title: "Arrumar a cama", emoji: "🛏️", description: "Deixe seu quarto com cara de arrumado!", period: "manha", color: "#FFC93D", xp: 10, days: ALL_DAYS },
  { title: "Escovar os dentes", emoji: "🪥", description: "2 minutinhos escovando bem.", period: "manha", color: "#5BC8F5", xp: 10, days: ALL_DAYS },
  { title: "Café da manhã completo", emoji: "🍎", description: "Fruta + pão + leite ou suco.", period: "manha", color: "#FF8FC0", xp: 10, days: ALL_DAYS },
  { title: "Trocar de roupa", emoji: "👕", description: "Uniforme ou roupa do dia.", period: "manha", color: "#A78BFA", xp: 5, days: SCHOOL_DAYS },
  { title: "Fazer a lição de casa", emoji: "📚", description: "Sem TV e sem celular enquanto estuda.", period: "tarde", color: "#FF7A59", xp: 20, days: SCHOOL_DAYS },
  { title: "Ler 20 minutos", emoji: "📖", description: "Um livro ou gibi que você ame.", period: "tarde", color: "#3ED5C0", xp: 15, days: ALL_DAYS },
  { title: "Brincar ao ar livre", emoji: "⚽", description: "Correr, pular, andar de bike...", period: "tarde", color: "#4FD18B", xp: 15, days: ALL_DAYS },
  { title: "Ajudar em casa", emoji: "🧹", description: "Uma tarefa combinada com a família.", period: "tarde", color: "#FFA24C", xp: 15, days: "1,3,5" },
  { title: "Tomar banho", emoji: "🛁", description: "Banho caprichado, com sabonete!", period: "noite", color: "#5BC8F5", xp: 10, days: ALL_DAYS },
  { title: "Escovar os dentes (noite)", emoji: "😁", description: "Sorriso brilhante antes de dormir.", period: "noite", color: "#5BC8F5", xp: 10, days: ALL_DAYS },
  { title: "Guardar brinquedos", emoji: "🧸", description: "Cada coisa no seu lugar.", period: "noite", color: "#A78BFA", xp: 10, days: ALL_DAYS },
  { title: "Desligar as telas", emoji: "📵", description: "1 hora antes de dormir, tchau telinha!", period: "noite", color: "#7C8AA3", xp: 15, days: ALL_DAYS },
  { title: "Dormir até as 21h", emoji: "😴", description: "Herói que dorme bem acorda forte.", period: "noite", color: "#8B5CF6", xp: 15, days: ALL_DAYS },
  { title: "Missão surpresa do dia", emoji: "🎁", description: "Um desafio extra valendo muitas estrelas!", period: "missao", color: "#FF6B6B", xp: 25, days: ALL_DAYS, isMission: true },
];

export interface GoalTemplate {
  title: string;
  emoji: string;
  description: string;
  weeklyTarget: number;
  xp: number;
  match: string; // título da rotina acompanhada, ou 'TODAS'
}

export const DEFAULT_GOALS: GoalTemplate[] = [
  { title: "Rato de biblioteca", emoji: "📚", description: "Leia em 5 dias da semana", weeklyTarget: 5, xp: 60, match: "Ler 20 minutos" },
  { title: "Atleta da semana", emoji: "🏃", description: "Brinque ao ar livre 4 vezes", weeklyTarget: 4, xp: 60, match: "Brincar ao ar livre" },
  { title: "Ajudante oficial", emoji: "🧹", description: "Ajude em casa 3 vezes", weeklyTarget: 3, xp: 45, match: "Ajudar em casa" },
  { title: "Sorriso de aço", emoji: "😁", description: "Escove os dentes 7 dias (manhã e noite)", weeklyTarget: 7, xp: 50, match: "Escovar os dentes" },
  { title: "Máquina de tarefas", emoji: "🎯", description: "Complete 30 tarefas na semana", weeklyTarget: 30, xp: 80, match: "TODAS" },
];

export const MISSIONS: string[] = [
  "Beba 6 copos de água hoje 💧",
  "Faça alguém da família rir 😂",
  "Guarde a louça que você usou 🍽️",
  "Dê um abraço bem apertado em alguém 🤗",
  "Aprenda uma palavra nova e use ela hoje 📝",
  "Ajude a regar as plantas 🪴",
  "Faça 20 polichinelos 🤸",
  "Escreva 3 coisas boas do seu dia ✍️",
  "Organize sua mochila para amanhã 🎒",
  "Fale com um amigo que você não fala há tempos 💬",
  "Coma uma fruta colorida 🍓",
  "Cante sua música favorita bem alto 🎤",
  "Agradeça alguém que te ajudou hoje 🙏",
  "Faça um desenho livre por 10 minutos 🎨",
  "Deixe seu cantinho de estudo arrumado 🖍️",
];

export function missionForDate(dateKey: string) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 100000;
  }
  return MISSIONS[hash % MISSIONS.length];
}

export const EMOJI_OPTIONS = [
  "⭐", "📚", "🪥", "🛏️", "🛁", "🍎", "⚽", "🎨", "🧹", "🧸", "🐶", "🌱",
  "💧", "🎸", "🚲", "📝", "🍽️", "🎒", "🧦", "🌙", "☀️", "🏆", "🎯", "🤗",
];

export const COLOR_OPTIONS = [
  "#FF7A59", "#FFC93D", "#4FD18B", "#3ED5C0", "#5BC8F5", "#A78BFA", "#FF8FC0", "#FFA24C",
];

export const PERIOD_LABELS: Record<string, string> = {
  manha: "Manhã",
  tarde: "Tarde",
  noite: "Noite",
  missao: "Missão do dia",
  meta: "Meta da semana",
};

export const DAY_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const DAY_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"];

export interface BadgeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
  target: number;
}

export const BADGES: BadgeDef[] = [
  { id: "first", name: "Primeiro passo", emoji: "🌱", description: "Complete sua 1ª tarefa", target: 1 },
  { id: "tasks10", name: "Dez de dez", emoji: "🔟", description: "Complete 10 tarefas", target: 10 },
  { id: "tasks50", name: "Máquina de hábitos", emoji: "⚙️", description: "Complete 50 tarefas", target: 50 },
  { id: "tasks100", name: "Centurião", emoji: "💯", description: "Complete 100 tarefas", target: 100 },
  { id: "streak3", name: "Pegando fogo", emoji: "🔥", description: "3 dias seguidos de rotina", target: 3 },
  { id: "streak7", name: "Semana perfeita", emoji: "⚡", description: "7 dias seguidos de rotina", target: 7 },
  { id: "perfectday", name: "Dia perfeito", emoji: "🌈", description: "Complete tudo em um dia", target: 1 },
  { id: "goal", name: "Meta cumprida", emoji: "🏅", description: "Complete 1 meta semanal", target: 1 },
  { id: "goals5", name: "Colecionador de metas", emoji: "🏆", description: "Complete 5 metas semanais", target: 5 },
  { id: "level5", name: "Nível 5", emoji: "🚀", description: "Chegue ao nível 5", target: 5 },
  { id: "stage4", name: "Super herói", emoji: "🦸", description: "Evolua ao máximo na semana", target: 1 },
  { id: "shop", name: "Lojista", emoji: "🛍️", description: "Compre seu 1º item", target: 1 },
];

/** Cores liberadas para todos (as demais são compradas na loja). */
export const FREE_PALETTES = ["verde", "laranja", "azul", "rosa", "turquesa"];

export const STARS_PER_XP = 5; // a cada 5 XP ganha 1 estrela
export function starsForXp(xp: number) {
  return Math.max(1, Math.round(xp / STARS_PER_XP));
}
