"use client";

import { TaskIcon } from "../TaskIcon";

import Creature from "../Creature";
import { Bar, IconCheck, IconChevron, IconStar, IconTrophy } from "../ui";
import { lookFrom } from "@/lib/client";
import { todayKey, weekStart } from "@/lib/dates";
import type { RoutineDto, StateDto } from "@/lib/types";

interface Props {
  state: StateDto;
  busy: number[];
  onToggle: (routine: RoutineDto, completed: boolean, date: string) => void | Promise<void>;
  onNavigateWeek: (direction: -1 | 1) => void;
}

export default function WeekScreen({ state, busy, onToggle, onNavigateWeek }: Props) {
  const tasks = state.routines.filter((routine) => routine.kind === "task" && routine.active);
  const isCurrentWeek = weekStart(state.date) === weekStart(todayKey());
  const weekXp = state.days.reduce((sum, day) => sum + day.xp, 0);
  const perfectDays = state.days.filter((day) => day.total > 0 && day.done === day.total).length;
  const doneTasks = state.days.reduce((sum, day) => sum + day.done, 0);

  return (
    <div className="space-y-4">
      <section className="rise card p-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateWeek(-1)}
            className="press grid h-10 w-10 place-items-center rounded-full bg-[rgba(46,42,74,0.08)] text-ink"
            aria-label="Semana anterior"
          >
            <IconChevron className="h-5 w-5 rotate-180" />
          </button>
          <div className="flex-1 text-center">
            <p className="text-[11px] font-extrabold tracking-wide text-ink-soft uppercase">Semana</p>
            <p className="font-display text-lg leading-tight font-extrabold text-ink">{state.weekLabel}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateWeek(1)}
            disabled={isCurrentWeek}
            className="press grid h-10 w-10 place-items-center rounded-full bg-[rgba(46,42,74,0.08)] text-ink disabled:opacity-30"
            aria-label="Próxima semana"
          >
            <IconChevron className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <MiniStat label="XP da semana" value={weekXp} color="#A78BFA" />
          <MiniStat label="Tarefas feitas" value={doneTasks} color="#4FD18B" />
          <MiniStat label="Dias perfeitos" value={perfectDays} color="#FF7A59" />
        </div>
      </section>

      {/* A "planilha" da semana */}
      <section className="rise card overflow-hidden" style={{ animationDelay: "80ms" }}>
        <div className="no-scrollbar overflow-x-auto">
          <div className="week-grid">
            <div className="sticky left-0 z-20 border-b-[3px] border-r-[3px] border-[rgba(46,42,74,0.08)] bg-[#FFF3DF] px-3 py-2">
              <p className="font-display text-xs font-extrabold tracking-wide text-ink uppercase">Minha rotina</p>
            </div>
            {state.days.map((day) => (
              <div
                key={day.date}
                className={`border-b-[3px] border-[rgba(46,42,74,0.08)] py-2 text-center ${
                  day.isToday ? "bg-[#E6FAF0]" : "bg-[#FFF3DF]"
                }`}
              >
                <p className="font-display text-[11px] leading-none font-extrabold text-ink-soft uppercase">{day.label}</p>
                <p className={`font-display text-base leading-tight font-extrabold ${day.isToday ? "text-[#1f7a52]" : "text-ink"}`}>
                  {Number(day.date.slice(8))}
                </p>
              </div>
            ))}

            {tasks.map((routine) => (
              <RowCells
                key={routine.id}
                routine={routine}
                state={state}
                busy={busy}
                onToggle={onToggle}
              />
            ))}

            {/* linha da evolução do personagem */}
            <div className="sticky left-0 z-20 flex items-center border-r-[3px] border-[rgba(46,42,74,0.08)] bg-[#F6F1FF] px-3 py-2">
              <p className="font-display text-[11px] leading-tight font-extrabold tracking-wide text-ink uppercase">
                Evolução
                <span className="block text-[10px] font-bold text-ink-soft normal-case">+{state.weekXp} XP</span>
              </p>
            </div>
            {state.days.map((day) => (
              <div
                key={`evo-${day.date}`}
                className={`grid place-items-center border-[rgba(46,42,74,0.06)] bg-[#F6F1FF] py-1 ${
                  day.isFuture ? "opacity-35" : ""
                }`}
              >
                <span className="h-9 w-9">
                  <Creature
                    look={{ ...lookFrom(state, day.isFuture ? 0 : day.stageLevel) }}
                    animated={false}
                    mood="happy"
                    className="h-full w-full"
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {tasks.length === 0 && (
        <p className="card p-4 text-center text-sm font-bold text-ink-soft">
          Nenhuma tarefa ainda. Crie rotinas na aba <strong>Rotinas</strong>.
        </p>
      )}

      {/* Metas semanais */}
      <section className="rise" style={{ animationDelay: "160ms" }}>
        <h2 className="mb-2 px-1 font-display text-lg font-extrabold tracking-wide text-ink uppercase">
          Metas da semana
        </h2>
        <div className="space-y-2">
          {state.goals.map((goal) => (
            <div
              key={goal.routine.id}
              className={`card flex items-center gap-3 p-3 ${goal.reached ? "!border-[rgba(255,201,61,0.7)] bg-[#FFFBEC]" : ""}`}
            >
              <span
                className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl"
                style={{ background: `${goal.routine.color}22`, border: `3px solid ${goal.routine.color}66` }}
              >
                <TaskIcon value={goal.routine.emoji}/>
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base leading-tight font-extrabold text-ink">{goal.routine.title}</p>
                <p className="text-xs font-semibold text-ink-soft">{goal.routine.description}</p>
                <div className="mt-1.5">
                  <Bar value={goal.progress} max={goal.target} color={goal.reached ? "#FFC93D" : "#A78BFA"} height={10} />
                </div>
              </div>
              <div className="shrink-0 text-right">
                {goal.reached ? (
                  <span className="pop flex flex-col items-center gap-0.5 text-[#8a6a00]">
                    <IconTrophy className="h-6 w-6 text-sunny" />
                    <span className="text-[10px] font-extrabold">+{goal.routine.xp} XP</span>
                  </span>
                ) : (
                  <span className="flex flex-col items-center gap-0.5 text-ink-soft">
                    <span className="font-display text-lg leading-none font-extrabold text-ink">
                      {goal.progress}/{goal.target}
                    </span>
                    <span className="text-[10px] font-extrabold">+{goal.routine.xp} XP</span>
                  </span>
                )}
              </div>
            </div>
          ))}
          {state.goals.length === 0 && (
            <p className="card p-4 text-center text-sm font-bold text-ink-soft">
              Crie uma meta na aba <strong>Rotinas</strong> (botão “Nova meta”).
            </p>
          )}
        </div>
      </section>

      {!isCurrentWeek && (
        <p className="flex items-center justify-center gap-1 text-xs font-extrabold text-ink-soft">
          <IconStar className="h-3.5 w-3.5 text-sunny" /> Você está vendo uma semana antiga.
        </p>
      )}
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-2xl px-2 py-2 text-center" style={{ background: `${color}1f` }}>
      <p className="font-display text-xl leading-none font-extrabold" style={{ color }}>
        {value}
      </p>
      <p className="mt-1 text-[10px] leading-tight font-extrabold tracking-wide text-ink-soft uppercase">{label}</p>
    </div>
  );
}

function RowCells({
  routine,
  state,
  busy,
  onToggle,
}: {
  routine: RoutineDto;
  state: StateDto;
  busy: number[];
  onToggle: (routine: RoutineDto, completed: boolean, date: string) => void | Promise<void>;
}) {
  const pending = busy.includes(routine.id);
  return (
    <>
      <div className="sticky left-0 z-10 flex items-center gap-2 border-b border-r-[3px] border-[rgba(46,42,74,0.08)] bg-white px-2 py-1.5">
        <span className="text-base" aria-hidden>
          <TaskIcon value={routine.emoji}/>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] leading-tight font-extrabold text-ink">{routine.title}</span>
          <span className="block text-[10px] leading-tight font-bold" style={{ color: routine.color }}>
            +{routine.xp} XP
          </span>
        </span>
      </div>
      {state.days.map((day) => {
        const scheduledToday = routine.days.includes(day.isoDay);
        const done = day.completedIds.includes(routine.id);
        if (!scheduledToday) {
          return (
            <div
              key={`${routine.id}-${day.date}`}
              className="grid place-items-center border-b border-[rgba(46,42,74,0.06)] bg-[rgba(46,42,74,0.03)] text-ink-soft"
            >
              <span className="text-xs font-bold opacity-40">–</span>
            </div>
          );
        }
        return (
          <div
            key={`${routine.id}-${day.date}`}
            className={`grid place-items-center border-b border-[rgba(46,42,74,0.06)] py-1 ${day.isToday ? "bg-[#F3FCF7]" : "bg-white"}`}
          >
            <button
              type="button"
              disabled={day.isFuture || pending}
              onClick={() => onToggle(routine, !done, day.date)}
              aria-label={`${done ? "Desmarcar" : "Concluir"} ${routine.title} em ${day.short}`}
              aria-pressed={done}
              className={`press grid h-8 w-8 place-items-center rounded-full border-[3px] transition-all duration-200 disabled:cursor-not-allowed ${
                done
                  ? "border-transparent text-white"
                  : day.isFuture
                    ? "border-dashed border-[rgba(46,42,74,0.18)] text-transparent opacity-60"
                    : "border-[rgba(46,42,74,0.18)] bg-white text-transparent"
              }`}
              style={done ? { background: routine.color } : undefined}
            >
              <IconCheck className={`h-4 w-4 ${done ? "pop" : ""}`} />
            </button>
          </div>
        );
      })}
    </>
  );
}
