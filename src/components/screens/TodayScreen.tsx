"use client";

import { TaskIcon, TaskText } from "../TaskIcon";

import { Check, ChevronRight, Flame, Gift, MoonStar, Pencil, Plus, Sun, Sunset, Trophy } from "lucide-react";
import Creature from "../Creature";
import { Portrait, Star } from "../Brand";
import { Bar } from "../ui";
import { lookFrom } from "@/lib/client";
import { formatLong } from "@/lib/dates";
import { PERIOD_LABELS, STAGES } from "@/lib/game";
import type { RoutineDto, StateDto } from "@/lib/types";
import type { Tab } from "../AppShell";

interface Props {
  state: StateDto;
  busy: number[];
  onToggle: (routine: RoutineDto, completed: boolean, date: string) => void | Promise<void>;
  onGoTo: (tab: Tab) => void;
  jump: number;
}
const periods = [
  { id: "manha", Icon: Sun, color: "#f6a804" },
  { id: "tarde", Icon: Sunset, color: "#ff8355" },
  { id: "noite", Icon: MoonStar, color: "#875ceb" },
];

export default function TodayScreen({ state, busy, onToggle, onGoTo, jump }: Props) {
  const { today, profile, stage, nextStage } = state;
  const scheduled = state.routines.filter(r => r.kind === "task" && r.active && r.days.includes(today.isoDay));
  const missions = scheduled.filter(r => r.isMission || r.period === "missao");
  const allDone = today.total > 0 && today.done === today.total;
  const progress = STAGES[stage.level].minWeekXp;
  const untilNext = nextStage ? nextStage.minWeekXp - state.weekXp : 0;

  function renderTask(task: RoutineDto) {
    const done = today.completedIds.includes(task.id);
    const mission = task.isMission || task.period === "missao";
    const text = task.isMission ? state.mission : task.title;
    return (
      <li key={task.id} className={mission ? "special-row" : "daily-row"}>
        <button type="button" className="task-touch" disabled={busy.includes(task.id)} aria-pressed={done}
          onClick={() => onToggle(task, !done, today.date)} aria-label={`${done ? "Desmarcar" : "Concluir"} ${task.title}${task.isMission ? `: ${text}` : ""}`}>
          <span className="daily-symbol" aria-hidden style={mission ? undefined : { background: `${task.color}22` }}>
            {task.isMission ? <Gift size={26} strokeWidth={2.4}/> : <TaskIcon value={task.emoji}/>}
          </span>
          <span className="daily-titles">
            {mission && <small>Missão do dia</small>}
            <b>{task.isMission ? <TaskText value={text}/> : text}</b>
            {!task.isMission && task.description && <span>{task.description}</span>}
          </span>
          <span className="xp-chip">+{task.xp} XP</span>
          <span className="round-check" aria-hidden="true">{done && <Check size={21} strokeWidth={3.5} className="pop"/>}</span>
        </button>
      </li>
    );
  }
  return (
    <div className="today-board">
      <aside className="player-overview">
        <section className="daily-hero card">
          <div className="hero-scenery">
            <button type="button" aria-label={`Ver meu herói, nível ${state.level}`} className="hero-player" onClick={() => onGoTo("heroi")}>
              <span key={jump} className={jump ? "jump" : ""}>
                <Portrait id={profile.creatureId}/>
              </span>
              <b>Nível {state.level}</b>
            </button>
            <button type="button" className="hero-stars" onClick={() => onGoTo("loja")} aria-label={`${state.stars} estrelas · Abrir loja`}><Star/>{state.stars}</button>
            {state.streak > 0 && <span className="streak-chip"><Flame size={18} color="#f27139" fill="#ff9755"/>{state.streak} {state.streak === 1 ? "dia" : "dias"}</span>}
          </div>
          <div className="hero-greeting">
            <p>{formatLong(today.date)}</p>
            <h1>Oi, {profile.name}!</h1>
          </div>
          <div className="daily-total">
            <div><b>{allDone ? "Dia completo!" : "Progresso do dia"}</b><span>{today.done} de {today.total} {today.total === 1 ? "tarefa" : "tarefas"}</span></div>
            <Bar value={today.done} max={today.total} height={13} color={allDone ? "#16bf8d" : "#8a5aff"}/>
          </div>
        </section>
        <button type="button" className="evolution-card card" onClick={() => onGoTo("heroi")}>
          <span className="evolving" aria-hidden="true"><Creature look={lookFrom(state)} mood="happy"/></span>
          <span className="evolution-details">
            <span className="subheading">Evolução da semana</span>
            <b>{stage.name}</b>
            <span className="xp-rail"><span style={{width: nextStage ? `${100 * (state.weekXp - progress)/(nextStage.minWeekXp-progress)}%` : "100%"}}/></span>
            <span className="xp-hint">{nextStage ? `Faltam ${untilNext} XP para ${nextStage.name}` : "Você chegou ao topo!"}</span>
          </span>
          <ChevronRight size={20} strokeWidth={2.8}/>
        </button>
      </aside>

      <section className="task-wing">
        <div className="task-heading">
          <h2>Minhas tarefas</h2>
          <button type="button" onClick={() => onGoTo("rotinas")}><Pencil size={16} strokeWidth={2.6}/> Editar rotina</button>
        </div>
        {!!missions.length && <ul className="special-list">{missions.map(renderTask)}</ul>}
        {!scheduled.length && <div className="card empty-day">
          <h3>Nenhuma tarefa para hoje</h3>
          <button type="button" className="action-secondary" onClick={() => onGoTo("rotinas")}><Plus/>Criar rotina</button>
        </div>}
        {periods.map(({ id, Icon, color }) => {
          const rows = scheduled.filter(r => !r.isMission && r.period === id);
          if (!rows.length) return null;
          const count = rows.filter(r => today.completedIds.includes(r.id)).length;
          return <section key={id} className="day-period">
            <div className="period-heading"><Icon size={23} strokeWidth={2.7} color={color}/><h3>{PERIOD_LABELS[id]}</h3><span>{count}/{rows.length}</span></div>
            <ul className="daily-list card">{rows.map(renderTask)}</ul>
          </section>;
        })}
      </section>
      <section className="goal-overview card">
        <button className="week-heading" type="button" onClick={() => onGoTo("semana")}><Trophy size={22} strokeWidth={2.6} color="#F3A523"/>Metas da semana<ChevronRight size={21}/></button>
        {state.goals.map(({routine, progress:done, target, reached}) => <button className="quick-goal" key={routine.id} type="button" onClick={() => onGoTo("semana")}>
          <span aria-hidden><TaskIcon value={routine.emoji}/></span>
          <span><b>{routine.title}</b><span className="xp-rail"><span style={{width:`${100*done/target}%`}}/></span></span>
          {reached ? <Check size={19} color="#159968"/> : <b>{done}/{target}</b>}
        </button>)}
        {!state.goals.length && <button type="button" className="action-secondary" onClick={() => onGoTo("rotinas")}><Plus/>Adicionar uma meta</button>}
      </section>
    </div>
  );
}
