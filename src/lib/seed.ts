import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { routines } from "@/db/schema";
import { DEFAULT_GOALS, DEFAULT_ROUTINES } from "./game";

type Writer = Pick<typeof db, "select" | "insert">;

/** Uma restauração completa o modelo sem criar cópias das tarefas da família. */
export async function seedDefaultRoutines(profileId: number, tx: Writer = db) {
  const rows = await tx.select().from(routines)
    .where(and(eq(routines.profileId, profileId), eq(routines.archived, false)));
  const taskIds = new Map(rows.filter(row => row.kind === "task").map(row => [row.title, row.id]));
  let position = rows.reduce((next, row) => Math.max(next, row.position + 1), 0);
  const tasks = DEFAULT_ROUTINES.filter(task => !taskIds.has(task.title));
  if (tasks.length) {
    const created = await tx.insert(routines).values(tasks.map(task => ({
      ...task, profileId, kind: "task", isMission: !!task.isMission, position: position++,
    }))).returning({ id: routines.id, title: routines.title });
    for (const row of created) taskIds.set(row.title, row.id);
  }
  const goals = DEFAULT_GOALS.filter(goal => !rows.some(row => row.kind === "goal" && row.title === goal.title));
  if (goals.length) {
    await tx.insert(routines).values(goals.map(({match, ...goal}) => ({
      ...goal, profileId, kind: "goal", period: "meta", color: "#FFC93D",
      days: "1,2,3,4,5,6,7", position: position++, goalRoutineId: taskIds.get(match) ?? null,
    })));
  }
  return tasks.length + goals.length;
}
