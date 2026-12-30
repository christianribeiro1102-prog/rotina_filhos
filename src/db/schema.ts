import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/** O identificador sequencial não autoriza leitura nem gravação. */
export const profiles = pgTable("profiles", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  activationKey: uuid("activation_key").notNull().defaultRandom(),
  name: text("name").notNull(),
  creatureId: text("creature_id").notNull().default("dino"),
  paletteId: text("palette_id").notNull().default("verde"),
  parentPin: text("parent_pin").notNull().default("1234"),
  // Código curto do app anterior (ex.: IAN-AB12); permite reativar perfis antigos.
  activationCode: text("activation_code"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [uniqueIndex("profiles_activation_key_idx").on(table.activationKey)]);

/** Tarefas diárias e metas semanais (tipo "planilha" editável). */
export const routines = pgTable(
  "routines",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    profileId: integer("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("task"), // 'task' | 'goal'
    title: text("title").notNull(),
    emoji: text("emoji").notNull().default("⭐"),
    description: text("description"),
    period: text("period").notNull().default("manha"), // manha | tarde | noite | missao | meta
    color: text("color").notNull().default("#4CC9F0"),
    xp: integer("xp").notNull().default(10),
    days: text("days").notNull().default("1,2,3,4,5,6,7"), // ISO: 1=seg ... 7=dom
    weeklyTarget: integer("weekly_target").notNull().default(0), // usado por metas
    goalRoutineId: integer("goal_routine_id"), // qual tarefa alimenta a meta
    isMission: boolean("is_mission").notNull().default(false),
    active: boolean("active").notNull().default(true),
    // Não apagar os registros de XP quando a família remove uma tarefa da lista.
    archived: boolean("archived").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("routines_profile_idx").on(table.profileId, table.id)],
);

/** Cada "check" de uma rotina num dia específico. */
export const routineLogs = pgTable(
  "routine_logs",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    profileId: integer("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    routineId: integer("routine_id")
      .notNull()
      .references(() => routines.id, { onDelete: "cascade" }),
    logDate: date("log_date").notNull(), // 'YYYY-MM-DD'
    xpAwarded: integer("xp_awarded").notNull().default(0),
    kind: text("kind").notNull().default("task"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("logs_unique_day").on(table.profileId, table.routineId, table.logDate),
    index("logs_profile_date_idx").on(table.profileId, table.logDate),
    index("logs_profile_kind_idx").on(table.profileId, table.kind),
  ],
);

/** Itens comprados na lojinha de estrelas (cores, chapéus, capas...). */
export const profileItems = pgTable(
  "profile_items",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    profileId: integer("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    equipped: boolean("equipped").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("profile_items_unique").on(table.profileId, table.itemId)],
);

export type Profile = typeof profiles.$inferSelect;
export type Routine = typeof routines.$inferSelect;
export type RoutineLog = typeof routineLogs.$inferSelect;
export type ProfileItem = typeof profileItems.$inferSelect;
