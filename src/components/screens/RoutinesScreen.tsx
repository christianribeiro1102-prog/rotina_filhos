"use client";

import { TaskIcon } from "../TaskIcon";

import { useMemo, useState } from "react";
import {
  IconChevron,
  IconEye,
  IconLock,
  IconPencil,
  IconPlus,
  IconStar,
  IconTrash,
  Sheet,
} from "../ui";
import type { RoutineDraft } from "../AppShell";
import { COLOR_OPTIONS, DAY_LABELS, EMOJI_OPTIONS, PERIOD_LABELS } from "@/lib/game";
import type { RoutineDto, StateDto } from "@/lib/types";

interface Props {
  state: StateDto;
  onSave: (draft: RoutineDraft) => Promise<boolean>;
  onDelete: (routine: RoutineDto) => void | Promise<void>;
  onToggleActive: (routine: RoutineDto, active: boolean) => void | Promise<void>;
  onRestoreDefaults: () => void | Promise<void>;
  onDeleteProfile: (confirmation: string) => void | Promise<void>;
  onUpdateProfile: (patch: { name?: string; creatureId?: string; paletteId?: string }) => void | Promise<void>;
}

type Filter = "todas" | "manha" | "tarde" | "noite" | "missao" | "metas" | "pausadas";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "manha", label: "Manhã" },
  { id: "tarde", label: "Tarde" },
  { id: "noite", label: "Noite" },
  { id: "missao", label: "Missões" },
  { id: "metas", label: "Metas" },
  { id: "pausadas", label: "Pausadas" },
];

const PARENT_PIN = "1234";

export default function RoutinesScreen({
  state,
  onSave,
  onDelete,
  onToggleActive,
  onRestoreDefaults,
  onDeleteProfile,
  onUpdateProfile,
}: Props) {
  const [filter, setFilter] = useState<Filter>("todas");
  const [editing, setEditing] = useState<RoutineDto | null>(null);
  const [creating, setCreating] = useState<"task" | "goal" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RoutineDto | null>(null);
  const [parentOpen, setParentOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [profileName, setProfileName] = useState(state.profile.name);
  const [deleteName, setDeleteName] = useState("");
  function closeParent() {
    setParentOpen(false);
    setUnlocked(false);
    setPin("");
    setPinError(false);
    setDeleteName("");
  }

  const visible = useMemo(() => {
    const list = [...state.routines].sort((a, b) => a.position - b.position);
    if (filter === "metas") return list.filter((routine) => routine.kind === "goal");
    if (filter === "pausadas") return list.filter((routine) => !routine.active);
    return list.filter((routine) => routine.active && (filter === "todas" || routine.period === filter));
  }, [state.routines, filter]);

  return (
    <div className="space-y-4">
      <section className="rise card p-4">
        <h1 className="font-display text-2xl leading-tight font-extrabold text-ink">Minhas rotinas</h1>
        <p className="text-xs font-semibold text-ink-soft">
          Crie, edite, pause ou apague tarefas e metas. Tudo aqui vira XP para o seu personagem.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setCreating("task")}
            className="press flex items-center justify-center gap-2 rounded-3xl bg-sunny py-3.5 font-display text-base font-extrabold text-ink sticker"
          >
            <IconPlus className="h-5 w-5" /> Nova tarefa
          </button>
          <button
            type="button"
            onClick={() => setCreating("goal")}
            className="press flex items-center justify-center gap-2 rounded-3xl bg-grape py-3.5 font-display text-base font-extrabold text-white sticker"
          >
            <IconPlus className="h-5 w-5" /> Nova meta
          </button>
        </div>
      </section>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`press shrink-0 rounded-full border-[3px] px-3.5 py-1.5 font-display text-sm font-extrabold transition-colors ${
              filter === item.id
                ? "border-ink bg-ink text-cream"
                : "border-[rgba(46,42,74,0.12)] bg-white text-ink-soft"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ul className="space-y-2">
        {visible.map((routine) => (
          <li
            key={routine.id}
            className={`manage-row rise card flex items-start gap-3 p-3 ${routine.active ? "" : "opacity-60"}`}
            style={{ animationDelay: "40ms" }}
          >
            <span
              className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl"
              style={{ background: `${routine.color}22`, border: `3px solid ${routine.color}66` }}
              aria-hidden
            >
              <TaskIcon value={routine.emoji}/>
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-base leading-tight font-extrabold text-ink">{routine.title}</p>
              {routine.description && <p className="text-xs font-semibold text-ink-soft">{routine.description}</p>}
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <Tag color={routine.color}>{routine.kind === "goal" ? "Meta da semana" : PERIOD_LABELS[routine.period]}</Tag>
                <Tag color="#A9B4C7">+{routine.xp} XP</Tag>
                {routine.kind === "goal" ? (
                  <Tag color="#FFC93D">
                    {routine.weeklyTarget}x {routine.goalTitle ? `• ${routine.goalTitle}` : "• todas as tarefas"}
                  </Tag>
                ) : (
                  <Tag color="#5BC8F5">{formatDays(routine.days)}</Tag>
                )}
                {!routine.active && <Tag color="#FF7A59">pausada</Tag>}
              </div>
            </div>
            <div className="manage-actions flex shrink-0 flex-col gap-1.5">
              <IconAction
                label={`Editar ${routine.title}`}
                onClick={() => setEditing(routine)}
                background="rgba(91,200,245,0.18)"
                color="#2E9FD1"
              >
                <IconPencil className="h-4 w-4" />
              </IconAction>
              <IconAction
                label={routine.active ? `Pausar ${routine.title}` : `Retomar ${routine.title}`}
                onClick={() => onToggleActive(routine, !routine.active)}
                background="rgba(255,201,61,0.22)"
                color="#B8860B"
              >
                <IconEye className="h-4 w-4" off={!routine.active} />
              </IconAction>
              <IconAction
                label={`Apagar ${routine.title}`}
                onClick={() => setConfirmDelete(routine)}
                background="rgba(255,122,89,0.16)"
                color="#DE4430"
              >
                <IconTrash className="h-4 w-4" />
              </IconAction>
            </div>
          </li>
        ))}
        {visible.length === 0 && (
          <li className="card p-6 text-center text-sm font-bold text-ink-soft">
            Nada por aqui. Toque em <strong>Nova tarefa</strong> para criar.
          </li>
        )}
      </ul>

      {/* Modo responsável */}
      <section className="rise card p-4" style={{ animationDelay: "80ms" }}>
        <button type="button" onClick={() => { setProfileName(state.profile.name); setParentOpen(true); }} className="press flex w-full items-center gap-3 text-left">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[rgba(46,42,74,0.08)] text-ink">
            <IconLock className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block font-display text-base font-extrabold text-ink">Modo responsável</span>
            <span className="block text-xs font-semibold text-ink-soft">
              Área para adultos: restaurar rotina, mudar nome e apagar perfil.
            </span>
          </span>
          <IconChevron className="h-5 w-5 text-ink-soft" />
        </button>
      </section>

      <Sheet open={creating !== null} onClose={() => setCreating(null)} title={creating === "goal" ? "Nova meta da semana" : "Nova rotina"}>
        {creating && (
          <RoutineForm
            kind={creating}
            tasks={state.routines.filter((routine) => routine.kind === "task")}
            onCancel={() => setCreating(null)}
            onSave={async (draft) => {
              const ok = await onSave(draft);
              if (ok) setCreating(null);
            }}
          />
        )}
      </Sheet>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="Editar rotina">
        {editing && (
          <RoutineForm
            key={editing.id}
            kind={editing.kind}
            initial={editing}
            tasks={state.routines.filter((routine) => routine.kind === "task")}
            onCancel={() => setEditing(null)}
            onSave={async (draft) => {
              const ok = await onSave(draft);
              if (ok) setEditing(null);
            }}
          />
        )}
      </Sheet>

      <Sheet open={confirmDelete !== null} onClose={() => setConfirmDelete(null)} title="Apagar rotina?">
        <p className="text-sm font-semibold text-ink-soft">
          Tem certeza que quer apagar <strong className="text-ink">{confirmDelete?.title}</strong>? Os pontos que você já ganhou continuam com você.{confirmDelete?.kind === "task" && state.goals.some(g => g.routine.goalRoutineId === confirmDelete.id) && " As metas ligadas a essa tarefa também sairão da lista."}
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmDelete(null)}
            className="press flex-1 rounded-3xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white py-3 font-display text-base font-extrabold text-ink"
          >
            Manter
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirmDelete) onDelete(confirmDelete);
              setConfirmDelete(null);
            }}
            className="press flex-1 rounded-3xl bg-coral py-3 font-display text-base font-extrabold text-white sticker"
          >
            Apagar
          </button>
        </div>
      </Sheet>

      <Sheet open={parentOpen} onClose={closeParent} title="Modo responsável">
        {!unlocked ? (
          <div>
            <p className="text-sm font-semibold text-ink-soft">
              Digite o PIN de adulto para continuar. <strong className="text-ink">PIN padrão: {PARENT_PIN}</strong>
            </p>
            <div className="mt-3 flex gap-2">
              {["1", "2", "3", "4"].map((_, index) => (
                <span
                  key={index}
                  className={`grid h-14 flex-1 place-items-center rounded-2xl border-[3px] font-display text-2xl font-extrabold ${
                    pin.length > index ? "border-sky bg-[#E7F5FF] text-ink" : "border-[rgba(46,42,74,0.12)] bg-white text-ink-soft"
                  }`}
                >
                  {pin.length > index ? "•" : ""}
                </span>
              ))}
            </div>
            <input
              autoFocus
              inputMode="numeric"
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, "").slice(0, 4));
                setPinError(false);
              }}
              className="mt-3 w-full rounded-2xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white px-4 py-3 text-center font-display text-2xl tracking-[0.6em] text-ink outline-none focus:border-sky"
              aria-label="PIN do responsável"
            />
            {pinError && <p className="mt-2 text-sm font-extrabold text-coral">PIN errado. Tente de novo.</p>}
            <button
              type="button"
              onClick={() => {
                if (pin === PARENT_PIN) {
                  setUnlocked(true);
                  setPinError(false);
                } else {
                  setPinError(true);
                }
              }}
              className="press mt-3 w-full rounded-3xl bg-ink py-3.5 font-display text-base font-extrabold text-cream sticker"
            >
              Entrar
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold tracking-wide text-ink-soft uppercase" htmlFor="profile-name">
                Nome do jogador
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="profile-name" autoComplete="off"
                  value={profileName}
                  onChange={(event) => setProfileName(event.target.value)}
                  maxLength={22}
                  className="min-w-0 flex-1 rounded-2xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white px-4 py-3 font-display text-lg font-bold text-ink outline-none focus:border-sky"
                />
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ name: profileName })}
                  className="press rounded-2xl bg-mint px-4 font-display text-base font-extrabold text-white"
                >
                  Salvar
                </button>
              </div>
            </div>

            <div className="rounded-3xl border-[3px] border-[rgba(46,42,74,0.1)] bg-white p-4">
              <p className="font-display text-base font-extrabold text-ink">Restaurar rotina padrão</p>
              <p className="text-xs font-semibold text-ink-soft">
                Acrescenta só as tarefas e metas que faltam no modelo. Seu progresso continua salvo.
              </p>
              <button
                type="button"
                onClick={() => {
                  onRestoreDefaults();
                  closeParent();
                }}
                className="press mt-3 w-full rounded-2xl bg-sunny py-3 font-display text-base font-extrabold text-ink sticker"
              >
                Adicionar rotina padrão
              </button>
            </div>

            <div className="rounded-3xl border-[3px] border-[rgba(255,122,89,0.4)] bg-[#FFF1EC] p-4">
              <p className="font-display text-base font-extrabold text-ink">Apagar este perfil</p>
              <p className="text-xs font-semibold text-ink-soft">
                Remove {state.profile.name}, as rotinas e todo o progresso. Essa ação não pode ser desfeita.
              </p>
              <label className="mt-3 block text-xs font-bold" htmlFor="confirm-delete">Para confirmar, digite o apelido exatamente como aparece acima.</label>
              <input id="confirm-delete" autoComplete="off" value={deleteName} onChange={event => setDeleteName(event.target.value)}
                className="mt-2 w-full rounded-2xl border-2 border-coral/40 bg-white px-3 py-2 font-semibold text-ink" />
              <button
                type="button" disabled={deleteName.trim() !== state.profile.name}
                onClick={() => {
                  void onDeleteProfile(deleteName.trim());
                  closeParent();
                }}
                className="press mt-3 w-full rounded-2xl bg-coral py-3 font-display text-base font-extrabold text-white sticker disabled:opacity-50"
              >
                Apagar perfil
              </button>
            </div>

            <p className="text-center text-[11px] font-semibold text-ink-soft">
              Para trocar de celular, use o link de ativação sem apagar o perfil.
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function formatDays(days: number[]) {
  if (days.length === 7) return "todo dia";
  if (days.length === 5 && [1, 2, 3, 4, 5].every((day) => days.includes(day))) return "seg a sex";
  return days.map((day) => DAY_LABELS[day - 1]).join(", ");
}

function Tag({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
      style={{ background: `${color}22`, color: color === "#FFC93D" ? "#8a6a00" : "#2E2A4A" }}
    >
      {children}
    </span>
  );
}

function IconAction({
  children,
  label,
  onClick,
  background,
  color,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  background: string;
  color: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="press grid h-9 w-9 place-items-center rounded-full"
      style={{ background, color }}
    >
      {children}
    </button>
  );
}

function RoutineForm({
  kind,
  initial,
  tasks,
  onSave,
  onCancel,
}: {
  kind: "task" | "goal";
  initial?: RoutineDto;
  tasks: RoutineDto[];
  onSave: (draft: RoutineDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [emoji, setEmoji] = useState(initial?.emoji ?? (kind === "goal" ? "🏆" : "⭐"));
  const [description, setDescription] = useState(initial?.description ?? "");
  const [period, setPeriod] = useState(initial?.period ?? (kind === "goal" ? "meta" : "manha"));
  const [color, setColor] = useState(initial?.color ?? COLOR_OPTIONS[0]);
  const [xp, setXp] = useState(initial?.xp ?? (kind === "goal" ? 50 : 10));
  const [days, setDays] = useState<number[]>(initial?.days ?? [1, 2, 3, 4, 5, 6, 7]);
  const [weeklyTarget, setWeeklyTarget] = useState(initial?.weeklyTarget ?? 3);
  const [goalRoutineId, setGoalRoutineId] = useState<number | null>(initial?.goalRoutineId ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleDay = (day: number) => {
    setDays((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort()));
  };

  const submit = async () => {
    if (title.trim().length < 2) {
      setError("Escreva um nome com pelo menos 2 letras.");
      return;
    }
    if (kind === "task" && days.length === 0) {
      setError("Escolha pelo menos um dia da semana.");
      return;
    }
    setSaving(true);
    setError(null);
    await onSave({
      id: initial?.id,
      kind,
      title: title.trim(),
      emoji,
      description: description.trim(),
      period: kind === "goal" ? "meta" : period,
      color,
      xp,
      days: kind === "goal" ? [1, 2, 3, 4, 5, 6, 7] : days,
      weeklyTarget: kind === "goal" ? weeklyTarget : 0,
      goalRoutineId: kind === "goal" ? goalRoutineId : null,
      active: initial?.active ?? true,
    });
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <Field label={kind === "goal" ? "Nome da meta" : "Nome da rotina"}>
        <input
          autoFocus
          aria-label={kind === "goal" ? "Nome da meta" : "Nome da rotina"}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={42}
          placeholder={kind === "goal" ? "Ex.: Semana da leitura" : "Ex.: Arrumar o quarto"}
          className="w-full rounded-2xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white px-4 py-3 font-display text-lg font-bold text-ink outline-none focus:border-sky"
        />
      </Field>

      <Field label="Ícone">
        <div className="grid grid-cols-8 gap-1.5">
          {EMOJI_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setEmoji(item)}
              aria-pressed={emoji === item}
              aria-label={`Ícone ${item}`}
              className={`press grid h-10 place-items-center rounded-xl border-[3px] text-xl ${
                emoji === item ? "border-sunny bg-[#FFFBEC]" : "border-transparent bg-white"
              }`}
            >
              <TaskIcon value={item}/>
            </button>
          ))}
        </div>
      </Field>

      <Field label="Explicação (opcional)">
        <input
          aria-label="Explicação"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={120}
          placeholder="Ex.: Guardar os brinquedos na caixa"
          className="w-full rounded-2xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white px-4 py-3 text-base font-semibold text-ink outline-none focus:border-sky"
        />
      </Field>

      {kind === "task" && (
        <Field label="Em que parte do dia?">
          <div className="flex flex-wrap gap-2">
            {["manha", "tarde", "noite", "missao"].map((item) => (
              <Choice key={item} active={period === item} onClick={() => setPeriod(item)}>
                {PERIOD_LABELS[item]}
              </Choice>
            ))}
          </div>
        </Field>
      )}

      {kind === "goal" && (
        <>
          <Field label="Conta a partir de">
            <div className="flex flex-wrap gap-2">
              <Choice active={goalRoutineId === null} onClick={() => setGoalRoutineId(null)}>
                Todas as tarefas
              </Choice>
              {tasks.map((task) => (
                <Choice key={task.id} active={goalRoutineId === task.id} onClick={() => setGoalRoutineId(task.id)}>
                  <TaskIcon value={task.emoji}/> {task.title}
                </Choice>
              ))}
            </div>
          </Field>
          <Field label="Quantas vezes na semana?">
            <Stepper value={weeklyTarget} min={1} max={30} onChange={setWeeklyTarget} suffix="vezes" />
          </Field>
        </>
      )}

      <Field label="Cor">
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setColor(item)}
              aria-pressed={color === item}
              aria-label={`Cor ${item}`}
              className={`press h-10 w-10 rounded-full border-[3px] ${color === item ? "border-ink" : "border-white"}`}
              style={{ background: item, boxShadow: "0 3px 0 rgba(46,42,74,0.18)" }}
            />
          ))}
        </div>
      </Field>

      <Field label={kind === "goal" ? "XP de recompensa" : "XP por dia"}>
        <Stepper value={xp} min={5} max={100} step={5} onChange={setXp} suffix="XP" />
      </Field>

      {kind === "task" && (
        <Field label="Dias da semana">
          <div className="routine-days flex flex-wrap gap-1.5">
            {DAY_LABELS.map((label, index) => {
              const day = index + 1;
              const active = days.includes(day);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleDay(day)}
                  aria-pressed={active}
                  className={`press h-11 w-11 rounded-2xl border-[3px] font-display text-sm font-extrabold ${
                    active ? "border-mint bg-mint text-white" : "border-[rgba(46,42,74,0.12)] bg-white text-ink-soft"
                  }`}
                >
                  {label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDays(days.length === 7 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 7])}
              className="press h-11 rounded-2xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white px-3 text-xs font-extrabold text-ink"
            >
              {days.length === 7 ? "Só dias de escola" : "Todos os dias"}
            </button>
          </div>
        </Field>
      )}

      {error && <p className="text-sm font-extrabold text-coral">{error}</p>}

      <div className="sticky bottom-0 flex gap-2 bg-cream pt-2 pb-1">
        <button
          type="button"
          onClick={onCancel}
          className="press rounded-3xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white px-5 py-3.5 font-display text-base font-extrabold text-ink"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={saving}
          className="press flex flex-1 items-center justify-center gap-2 rounded-3xl bg-mint py-3.5 font-display text-lg font-extrabold text-white sticker disabled:opacity-60"
        >
          <IconStar className="h-5 w-5" />
          {saving ? "Salvando..." : initial ? "Salvar mudanças" : kind === "goal" ? "Criar meta" : "Criar rotina"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-extrabold tracking-wide text-ink-soft uppercase">{label}</p>
      {children}
    </div>
  );
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press rounded-2xl border-[3px] px-3 py-2 text-sm font-extrabold ${
        active ? "border-sky bg-[#E7F5FF] text-ink" : "border-[rgba(46,42,74,0.12)] bg-white text-ink-soft"
      }`}
    >
      {children}
    </button>
  );
}

function Stepper({
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - step))}
        className="press grid h-12 w-12 place-items-center rounded-2xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white font-display text-2xl font-extrabold text-ink"
        aria-label="Diminuir"
      >
        −
      </button>
      <span className="flex-1 rounded-2xl bg-[rgba(46,42,74,0.06)] py-3 text-center font-display text-xl font-extrabold text-ink">
        {value} {suffix && <span className="text-sm text-ink-soft">{suffix}</span>}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + step))}
        className="press grid h-12 w-12 place-items-center rounded-2xl border-[3px] border-[rgba(46,42,74,0.12)] bg-white font-display text-2xl font-extrabold text-ink"
        aria-label="Aumentar"
      >
        +
      </button>
    </div>
  );
}
