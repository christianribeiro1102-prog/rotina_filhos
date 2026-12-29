"use client";

import { TaskIcon, TaskText } from "../TaskIcon";

import Creature from "../Creature";
import { Bar, IconFlame, IconStar, IconTrophy, StatTile } from "../ui";
import { lookFrom, moodFor } from "@/lib/client";
import { CREATURES, FREE_PALETTES, PALETTES, STAGES, XP_PER_LEVEL, type Palette } from "@/lib/game";
import type { StateDto } from "@/lib/types";

interface Props {
  state: StateDto;
  jump: number;
  onUpdateProfile: (patch: { name?: string; creatureId?: string; paletteId?: string }) => void | Promise<void>;
}

export default function HeroScreen({ state, jump, onUpdateProfile }: Props) {
  const look = lookFrom(state);
  const palette: Palette = PALETTES[state.profile.paletteId] ?? PALETTES.verde;
  const ownedPaletteValues = new Set([
    ...FREE_PALETTES,
    state.profile.paletteId,
    ...state.ownedItems.filter((item) => item.type === "palette").map((item) => item.value),
  ]);
  const creature = CREATURES.find((item) => item.id === state.profile.creatureId) ?? CREATURES[0];
  const stageIndex = state.stage.level;

  return (
    <div className="space-y-4">
      {/* Palco do herói */}
      <section className="rise card relative overflow-hidden p-4">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-48 opacity-30"
          style={{ background: `radial-gradient(circle at 50% 0%, ${palette.body}, transparent 68%)` }}
        />
        <div className="relative flex flex-col items-center">
          <div key={jump} className={`h-44 w-44 ${jump > 0 ? "jump" : ""}`}>
            <Creature look={look} mood={moodFor(state.today.ratio, stageIndex)} className="h-full w-full" />
          </div>
          <h1 className="font-display text-3xl leading-none font-extrabold text-ink">{state.profile.name}</h1>
          <p className="mt-1 text-sm font-extrabold" style={{ color: palette.bodyDark }}>
            {creature.name} • {state.stage.name}
          </p>
          <p className="text-xs font-semibold text-ink-soft"><TaskText value={state.stage.phrase}/></p>

          <div className="mt-4 w-full">
            <div className="mb-1 flex items-end justify-between">
              <p className="font-display text-sm font-extrabold text-ink">
                Nível {state.level} <span className="text-ink-soft">• {state.title}</span>
              </p>
              <p className="text-[11px] font-extrabold text-ink-soft">
                {state.levelInto}/{state.levelNeeded} XP
              </p>
            </div>
            <Bar value={state.levelInto} max={state.levelNeeded} color={palette.body} height={16} />
            <p className="mt-1 text-[11px] font-semibold text-ink-soft">
              {state.totalXp} XP conquistados no total • +{XP_PER_LEVEL} XP por nível
            </p>
          </div>
        </div>
      </section>

      {/* Evolução da semana */}
      <section className="rise card p-4" style={{ animationDelay: "70ms" }}>
        <div className="flex items-end justify-between">
          <h2 className="font-display text-lg font-extrabold tracking-wide text-ink uppercase">Evolução da semana</h2>
          <span className="text-xs font-extrabold text-ink-soft">{state.weekLabel}</span>
        </div>
        <p className="text-xs font-semibold text-ink-soft">
          A evolução recomeça toda segunda. Seu nível, seus pontos e seus itens ficam salvos!
        </p>
        <ol className="week-stages no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {state.days.map((day) => {
            const future = day.isFuture;
            return (
              <li
                key={day.date}
                className={`flex min-w-[62px] flex-1 flex-col items-center gap-1 rounded-2xl border-[3px] px-1 py-2 transition-colors ${
                  day.isToday
                    ? "border-sunny bg-[#FFFBEC]"
                    : future
                      ? "border-dashed border-[rgba(46,42,74,0.18)] bg-white opacity-60"
                      : "border-[rgba(46,42,74,0.1)] bg-white"
                }`}
              >
                <span className="text-[10px] font-extrabold tracking-wide text-ink-soft uppercase">{day.label}</span>
                <span className="h-12 w-12">
                  <Creature
                    look={lookFrom(state, future ? 0 : day.stageLevel)}
                    animated={day.isToday}
                    mood={day.ratio >= 1 ? "excited" : "happy"}
                    className="h-full w-full"
                  />
                </span>
                <span className="text-[10px] font-extrabold text-ink">{future ? "—" : `${day.xp} XP`}</span>
              </li>
            );
          })}
        </ol>
        <div className="mt-2 rounded-2xl bg-[rgba(46,42,74,0.05)] px-3 py-2">
          {state.nextStage ? (
            <p className="text-xs font-bold text-ink-soft">
              Próxima evolução: <strong className="text-ink">{state.nextStage.name}</strong> com{" "}
              {state.nextStage.minWeekXp} XP na semana (faltam {Math.max(0, state.nextStage.minWeekXp - state.weekXp)}).
            </p>
          ) : (
            <p className="text-xs font-extrabold text-[#1f7a52]">
              Você chegou em Super Herói nesta semana! Continue assim para bater seu recorde.
            </p>
          )}
        </div>
      </section>

      {/* Estatísticas */}
      <section className="rise" style={{ animationDelay: "130ms" }}>
        <h2 className="mb-2 px-1 font-display text-lg font-extrabold tracking-wide text-ink uppercase">Meus números</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <StatTile label="XP total" value={state.totalXp} color="#A78BFA" icon={<IconStar className="h-4 w-4" />} />
          <StatTile label="Tarefas feitas" value={state.totalTasks} color="#4FD18B" icon={<IconTrophy className="h-4 w-4" />} />
          <StatTile label="Sequência atual" value={`${state.streak}d`} color="#FF7A59" icon={<IconFlame className="h-4 w-4" />} />
          <StatTile label="Melhor sequência" value={`${state.bestStreak}d`} color="#FFC93D" icon={<IconFlame className="h-4 w-4" />} />
          <StatTile label="Dias perfeitos" value={state.perfectDays} color="#5BC8F5" icon={<IconTrophy className="h-4 w-4" />} />
          <StatTile label="Metas cumpridas" value={state.goalsCompleted} color="#FF8FC0" icon={<IconStar className="h-4 w-4" />} />
        </div>
      </section>

      {/* Conquistas */}
      <section className="rise" style={{ animationDelay: "190ms" }}>
        <h2 className="mb-2 px-1 font-display text-lg font-extrabold tracking-wide text-ink uppercase">Conquistas</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {state.badges.map((badge) => (
            <li
              key={badge.id}
              className={`card flex flex-col gap-1 p-3 ${badge.earned ? "" : "opacity-70"}`}
              style={badge.earned ? { borderColor: "rgba(255,201,61,0.75)", background: "#FFFBEC" } : undefined}
            >
              <span className={`text-2xl ${badge.earned ? "pop" : "grayscale opacity-40"}`} aria-hidden>
                <TaskIcon value={badge.emoji}/>
              </span>
              <span className="font-display text-sm leading-tight font-extrabold text-ink">{badge.name}</span>
              <span className="text-[11px] leading-tight font-semibold text-ink-soft">{badge.description}</span>
              <span className="mt-1">
                <Bar value={badge.value} max={badge.target} color={badge.earned ? "#FFC93D" : "#A9B4C7"} height={7} />
              </span>
              <span className="text-[10px] font-extrabold text-ink-soft">
                {badge.earned ? "conquistada!" : `${Math.min(badge.value, badge.target)}/${badge.target}`}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Personalizar */}
      <section className="rise card p-4" style={{ animationDelay: "250ms" }}>
        <h2 className="font-display text-lg font-extrabold tracking-wide text-ink uppercase">Personalizar</h2>
        <p className="text-xs font-semibold text-ink-soft">Troque de personagem ou de cor quando quiser.</p>

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {CREATURES.map((item) => {
            const selected = item.id === state.profile.creatureId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onUpdateProfile({ creatureId: item.id })}
                className={`press flex min-w-[74px] flex-col items-center gap-1 rounded-2xl border-[3px] bg-white px-2 py-2 ${
                  selected ? "border-sunny" : "border-[rgba(46,42,74,0.1)]"
                }`}
              >
                <span className="h-12 w-12">
                  <Creature
                    look={{ creatureId: item.id, paletteId: state.profile.paletteId, stage: 3 }}
                    animated={false}
                    className="h-full w-full"
                  />
                </span>
                <span className="text-[10px] font-extrabold text-ink">{item.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {Object.values(PALETTES)
            .filter((item) => ownedPaletteValues.has(item.id))
            .map((item) => {
              const selected = item.id === state.profile.paletteId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onUpdateProfile({ paletteId: item.id })}
                  aria-label={item.name}
                  title={item.name}
                  className={`press h-10 w-10 rounded-full border-[3px] ${
                    selected ? "border-ink" : "border-white"
                  }`}
                  style={{ background: item.body, boxShadow: "0 3px 0 rgba(46,42,74,0.18)" }}
                />
              );
            })}
          <span className="grid h-10 place-items-center rounded-full bg-[rgba(46,42,74,0.06)] px-3 text-[11px] font-extrabold text-ink-soft">
            + cores na Loja
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {STAGES.map((item) => (
            <span
              key={item.level}
              className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                stageIndex >= item.level ? "bg-mint/25 text-[#1f7a52]" : "bg-[rgba(46,42,74,0.07)] text-ink-soft"
              }`}
            >
              {item.name}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
