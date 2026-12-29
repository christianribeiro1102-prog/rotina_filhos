import type { ItemType } from "./game";

/** Tipos compartilhados entre servidor e cliente (sem dependências de banco). */

export interface RoutineDto {
  id: number;
  kind: "task" | "goal";
  title: string;
  emoji: string;
  description: string | null;
  period: string;
  color: string;
  xp: number;
  days: number[];
  weeklyTarget: number;
  goalRoutineId: number | null;
  goalTitle: string | null;
  isMission: boolean;
  active: boolean;
  position: number;
}

export interface GoalDto {
  routine: RoutineDto;
  progress: number;
  target: number;
  reached: boolean;
  reachedDate: string | null;
}

export interface DayDto {
  date: string;
  isoDay: number;
  label: string;
  short: string;
  isToday: boolean;
  isFuture: boolean;
  xp: number;
  done: number;
  total: number;
  ratio: number;
  stageLevel: number;
  completedIds: number[];
}

export interface BadgeDto {
  id: string;
  name: string;
  emoji: string;
  description: string;
  target: number;
  value: number;
  earned: boolean;
  progress: number;
}

export interface OwnedItemDto {
  itemId: string;
  name: string;
  emoji: string;
  type: ItemType;
  value: string;
  price: number;
  equipped: boolean;
}

export interface ProfileSummaryDto {
  id: number;
  name: string;
  creatureId: string;
  paletteId: string;
  level: number;
  stageName: string;
  totalXp: number;
}

export interface StateDto {
  profile: { id: number; name: string; creatureId: string; paletteId: string };
  profiles: ProfileSummaryDto[];
  routines: RoutineDto[];
  goals: GoalDto[];
  days: DayDto[];
  today: DayDto;
  date: string;
  weekLabel: string;
  weekXp: number;
  totalXp: number;
  level: number;
  levelProgress: number;
  levelInto: number;
  levelNeeded: number;
  title: string;
  stage: { level: number; name: string; phrase: string };
  nextStage: { level: number; name: string; minWeekXp: number } | null;
  stars: number;
  starsEarned: number;
  starsSpent: number;
  streak: number;
  bestStreak: number;
  totalTasks: number;
  perfectDays: number;
  goalsCompleted: number;
  badges: BadgeDto[];
  ownedItems: OwnedItemDto[];
  equipped: Partial<Record<ItemType, string>>;
  mission: string;
}
