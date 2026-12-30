"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, Check, ChevronDown, ChevronRight, CircleAlert, CloudCheck, CloudOff, House, Link2, ListChecks, LoaderCircle, LogOut, QrCode, RefreshCw, Smartphone, Sparkles, Store, UserRoundPlus, X } from "lucide-react";
import TodayScreen from "./screens/TodayScreen";
import WeekScreen from "./screens/WeekScreen";
import HeroScreen from "./screens/HeroScreen";
import RoutinesScreen from "./screens/RoutinesScreen";
import ShopScreen from "./screens/ShopScreen";
import { Confetti, Sheet, Toast } from "./ui";
import { ActivationContent, InstallGuide } from "./Activation";
import { Brand, Portrait } from "./Brand";
import { useProgress } from "./useProgress";
import { useLocalMode } from "@/lib/local-mode";
import type { Installer } from "./useInstall";
import { api } from "@/lib/client";
import { deviceProfiles, type Session } from "@/lib/device";
import { todayKey } from "@/lib/dates";
import type { RoutineDto } from "@/lib/types";

export type Tab = "hoje" | "semana" | "heroi" | "rotinas" | "loja";
export interface RoutineDraft {
  id?: number;
  kind: "task" | "goal";
  title: string;
  emoji: string;
  description: string;
  period: string;
  color: string;
  xp: number;
  days: number[];
  weeklyTarget: number;
  goalRoutineId: number | null;
  active: boolean;
}

const TABS = [
  { id: "hoje", label: "Hoje", Icon: House },
  { id: "semana", label: "Semana", Icon: CalendarDays },
  { id: "heroi", label: "Herói", Icon: Sparkles },
  { id: "rotinas", label: "Rotinas", Icon: ListChecks },
  { id: "loja", label: "Loja", Icon: Store },
] as const;
const panels = { profiles: "Perfis neste aparelho", link: "Ativar no celular", install: "Instalar no celular", status: "Minha rotina salva", leave: "Remover deste aparelho?" };
const statuses = {
  saved: { label: "Tudo salvo", Icon: CloudCheck, text: "Sua rotina e suas conquistas estão salvas. Pode fechar o app e voltar quando quiser." },
  saving: { label: "Salvando…", Icon: LoaderCircle, text: "Estamos salvando a mudança. Quando terminar, você verá “Tudo salvo”." },
  pending: { label: "Salvo no celular", Icon: CloudOff, text: "Suas marcações estão neste aparelho. Elas serão enviadas quando você abrir o app com internet." },
  offline: { label: "Sem conexão", Icon: CloudOff, text: "Você está vendo a última cópia da rotina. Pode marcar suas tarefas. Para editar a rotina ou usar a loja, conecte-se à internet." },
  unsaved: { label: "Falta salvar", Icon: CircleAlert, text: "Não foi possível armazenar a tarefa neste aparelho. Verifique a conexão e aguarde a confirmação antes de fechar." },
};

interface Props {
  session: Session;
  linked: boolean;
  switching: boolean;
  installer: Installer;
  onStart: (mode: "new" | "link") => void;
  onSelect: (key: string) => void;
  onExpired: (key: string) => void;
  onUnlinked: () => void;
}

export default function AppShell({session, linked, installer, switching, onStart, onSelect, onExpired, onUnlinked}: Props) {
  const [tab, setTab] = useState<Tab>("hoje");
  const [panel, setPanel] = useState<keyof typeof panels | null>(null);
  const [banner, setBanner] = useState(linked);
  const [leaving, setLeaving] = useState(false);
  const { state, toggle, mutate, status, notify, toast, confetti, busy, changeWeek, goToday, refresh, hasPending } = useProgress(session, onExpired);
  const local = useLocalMode();
  const { profile } = state;
  const { label, Icon: StatusIcon, text: statusDescription } = statuses[status];

  function navigate(next: Tab) {
    if (next !== "semana" || tab !== "semana") goToday();
    setTab(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function saveRoutine(draft: RoutineDraft) {
    const type = draft.kind === "task" ? "Tarefa" : "Meta";
    return mutate(draft.id ? `/api/routines/${draft.id}` : "/api/routines", draft.id ? "PATCH" : "POST", draft,
      { title: `${type} ${draft.id ? "atualizada" : "criada"}!`, subtitle: draft.title, emoji: draft.emoji });
  }
  async function deleteRoutine(routine: RoutineDto) {
    await mutate(`/api/routines/${routine.id}?today=${todayKey()}`, "DELETE", {}, { title: "Rotina removida", subtitle: routine.title, tone: "info" });
  }
  async function setActive(routine: RoutineDto, active: boolean) {
    await mutate(`/api/routines/${routine.id}`, "PATCH", { active }, {title: active ? "Rotina retomada" : "Rotina pausada"});
  }
  async function shopAction(action: "buy" | "equip" | "unequip", itemId: string) {
    await mutate("/api/shop", "POST", { action, itemId }, { title: action === "buy" ? "Item desbloqueado!" : "Visual atualizado!", emoji: "✨" });
  }
  async function updateProfile(patch: { name?: string; creatureId?: string; paletteId?: string }) {
    await mutate(`/api/profiles/${profile.id}`, "PATCH", patch, { title: "Perfil atualizado!", emoji: "✨" });
  }
  async function restoreDefaults() {
    await mutate(`/api/profiles/${profile.id}/seed`, "POST", {}, { title: "Rotina padrão restaurada!" });
  }
  async function removeProfile(confirmation?: string) {
    if (hasPending) { notify({title:"Aguarde o fim da sincronização.", tone:"warn"}); return; }
    setLeaving(true);
    try {
      if (confirmation !== undefined) {
        await api(`/api/profiles/${profile.id}`, {method:"DELETE", body:JSON.stringify({confirmation})}, session.key);
      } else await api("/api/device", {method:"DELETE"});
      onUnlinked();
    } catch (error) {
      notify({title:"Não foi possível concluir", subtitle:(error as Error).message, tone:"warn"});
      setLeaving(false);
    }
  }
  function install() {
    if (!installer.canPrompt) setPanel("install");
    else void installer.install().then(shown => { if (!shown) setPanel("install"); });
  }

  const list = panel === "profiles" ? deviceProfiles() : [];
  if (panel === "profiles" && !list.some(item => item.key === session.key)) list.push({ ...state.profiles[0], key: session.key });

  return (
    <div className="play-page">
      <header className="game-header">
        <button type="button" className="go-home" onClick={() => navigate("hoje")} aria-label="Rotina Divertida • Início"><Brand/></button>
        <div className="game-actions">
          <button type="button" className={`save-state is-${status}`} onClick={() => setPanel("status")} aria-label={`Situação da rotina: ${label}`} title={label}>
            <StatusIcon size={20} strokeWidth={2.5} className={status === "saving" ? "animate-spin" : ""}/><span>{label}</span>
          </button>
          <button type="button" className="top-pill show-link" onClick={() => setPanel("link")} aria-label="Ativar no celular • Link de ativação">
            <QrCode size={21} strokeWidth={2.7}/><span>Ativar no celular</span><span className="mobile-link">Link</span>
          </button>
          <button type="button" className="profile-picker" aria-label="Trocar de perfil" onClick={() => setPanel("profiles")}>
            <Portrait id={profile.creatureId}/><span>{profile.name}</span><ChevronDown size={18} strokeWidth={3}/>
          </button>
        </div>
      </header>
      <nav aria-label="Navegação principal" className="game-tabs">
        {TABS.map(({id,label:text,Icon}) => <button type="button" key={id} onClick={() => navigate(id)} aria-current={tab === id ? "page" : undefined}>
          <Icon size={22} strokeWidth={2.45}/><span>{text}</span>
        </button>)}
      </nav>
      {banner && !installer.standalone && <div className="installed-banner">
        <Smartphone size={24}/><span><b>Rotina ativada!</b> <button type="button" onClick={install}>Adicionar à tela inicial <ArrowRight size={16}/></button></span>
        <button type="button" onClick={() => setBanner(false)} aria-label="Fechar dica de instalação"><X size={18}/></button>
      </div>}
      {local && <div className="local-note" role="status">
        <CloudOff size={18}/><span><b>Modo neste aparelho.</b> A rotina fica salva aqui mesmo, mesmo fechando o app. Para abrir em outros celulares é preciso configurar o banco de dados.</span>
      </div>}
      {(status === "unsaved" || status === "pending") && <button type="button" role="status" onClick={() => setPanel("status")} className="sync-warning">
        <StatusIcon size={18}/>{status === "unsaved" ? "Falta salvar. Tente sincronizar antes de fechar." : "Salvo no celular. Enviaremos quando a internet voltar."}
      </button>}
      <main className={`play-content content-${tab}`} key={tab}>
        {tab === "hoje" ? <TodayScreen state={state} busy={busy} onToggle={toggle} onGoTo={navigate} jump={confetti}/>
          : tab === "semana" ? <WeekScreen state={state} busy={busy} onToggle={toggle} onNavigateWeek={changeWeek}/>
          : tab === "heroi" ? <HeroScreen state={state} jump={confetti} onUpdateProfile={updateProfile}/>
          : tab === "rotinas" ? <RoutinesScreen state={state} onSave={saveRoutine} onDelete={deleteRoutine} onToggleActive={setActive}
            onRestoreDefaults={restoreDefaults} onDeleteProfile={removeProfile} onUpdateProfile={updateProfile}/>
          : <ShopScreen state={state} onAction={shopAction}/>}
      </main>
      <Sheet open={panel !== null} onClose={() => setPanel(null)} title={panel ? panels[panel] : ""}>
        {panel === "link" && <>
          <ActivationContent accessKey={session.key} name={profile.name} creature={profile.creatureId}/>
          <button type="button" className="one-line-action" onClick={install}><Smartphone size={19}/>Como instalar no celular<ChevronRight size={19}/></button>
        </>}
        {panel === "install" && <InstallGuide installer={installer}/>}
        {panel === "status" && <div className="status-message">
          <StatusIcon size={54}/><h3 className="install-title">{label}</h3><p>{statusDescription}</p>
          <p>Para continuar em outro celular, guarde seu link de ativação.</p>
          {status !== "saved" && <button type="button" className="action-secondary" onClick={() => { refresh(); setPanel(null); }}><RefreshCw/>Sincronizar agora</button>}
          <button type="button" className="action-primary" onClick={() => setPanel("link")}><Link2 size={22}/>Ver link de ativação</button>
        </div>}
        {panel === "profiles" && <div className="device-selector">
          {list.map(item => <button type="button" className="device-person" aria-pressed={session.key === item.key} key={item.key} disabled={switching}
            onClick={() => { if (item.key === session.key) setPanel(null); else onSelect(item.key); }}>
            <Portrait id={item.creatureId}/>
            <span><b>{item.name}</b><small>Nível {item.level} · {item.totalXp} XP</small></span>
            {session.key === item.key ? <Check size={22}/> : <ChevronRight size={20}/>}
          </button>)}
          <button type="button" className="action-secondary" onClick={() => onStart("new")}><UserRoundPlus/>Criar outro perfil</button>
          <button type="button" className="one-line-action" onClick={() => onStart("link")}><Link2 size={20}/>Já tenho outro link<ChevronRight size={19}/></button>
          <button type="button" className="one-line-action" onClick={() => setPanel("link")}><QrCode size={20}/>Link de ativação<ChevronRight size={19}/></button>
          <button type="button" className="one-line-action" onClick={install}><Smartphone size={20}/>Instalar no celular<ChevronRight size={19}/></button>
          <button type="button" className="one-line-action unpair" onClick={() => setPanel("leave")}><LogOut size={20}/>Remover deste aparelho<ChevronRight size={19}/></button>
        </div>}
        {panel === "leave" && <div className="status-message">
          <Portrait id={profile.creatureId}/>
          <p>O perfil de <strong>{profile.name}</strong> não será apagado. Guarde o link antes de sair para recuperar a rotina.</p>
          <button type="button" className="action-primary" onClick={() => setPanel("link")}>Ver meu link</button>
          <button type="button" className="action-secondary" disabled={leaving || hasPending} onClick={() => void removeProfile()}>{hasPending ? "Aguardando sincronização" : "Remover apenas deste aparelho"}</button>
        </div>}
      </Sheet>
      <Confetti trigger={confetti}/><Toast toast={toast}/>
    </div>
  );
}
