"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CircleAlert, CloudCheck, Link2, LoaderCircle, Smartphone, UserRound } from "lucide-react";
import type { Session } from "@/lib/device";
import { CREATURES } from "@/lib/game";
import CreaturePicker from "./CreaturePicker";
import { ActivationContent, InstallGuide, UseLinkForm } from "./Activation";
import { Brand, Daydream, Rays } from "./Brand";
import { Sheet } from "./ui";
import ServerCheck from "./ServerCheck";
import type { Installer } from "./useInstall";

export type StartScreen = "new" | "link" | "ready";
interface Props {
  mode: StartScreen;
  session: Session | null;
  busy: boolean;
  error: string;
  installer: Installer;
  onMode: (mode: StartScreen) => void;
  onEnter: () => void;
  onCreate: (name: string, creature: string) => void;
  onOpen: (key: string) => void;
}

function Adventure() {
  return (
    <div className="adventure-scene" aria-hidden="true">
      <div className="adventure-title">
        <span>Sua rotina,</span>
        <span>sua aventura!</span>
        <svg viewBox="0 0 342 29" className="title-swoop" fill="none"><path d="M6 23Q156 -7 337 17" stroke="#f1a31d" strokeWidth="10" strokeLinecap="round"/><path d="M6 21Q158 -8 337 15" stroke="#ffda39" strokeWidth="10" strokeLinecap="round"/></svg>
      </div>
      <i className="sky-twinkle scene-spark-one"/><i className="sky-twinkle scene-spark-two"/>
    </div>
  );
}

export default function Onboarding({ mode, busy, error, onMode, onCreate, onEnter, onOpen, session, installer }: Props) {
  const [name, setName] = useState("");
  const [creatureId, setCreatureId] = useState<string>(CREATURES[0].id);
  const [invalid, setInvalid] = useState(false);
  const [guide, setGuide] = useState(false);
  const nickname = useRef<HTMLInputElement>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (name.trim().length < 2) {
      setInvalid(true);
      nickname.current?.focus();
      return;
    }
    onCreate(name.trim(), creatureId);
  };

  return (
    <div className="welcome-page">
      <Daydream/>
      <div className="welcome-frame">
        <header className="welcome-header">
          <Brand/>
          {mode === "ready" ? (
            <button type="button" className="top-pill" onClick={() => setGuide(true)}><Smartphone size={20}/>Como instalar</button>
          ) : (
            <button type="button" className="top-pill" disabled={busy} onClick={() => onMode(mode === "link" ? "new" : "link") }>
              {mode === "link" ? <><ArrowLeft size={20}/>Criar perfil</> : <><Link2 className="link-icon" size={21}/><span>Já tenho um link</span></>}
            </button>
          )}
        </header>
        <main className="welcome-main">
          <section className={`welcome-card welcome-${mode}`}>
            <Adventure/>
            <div className="entry-side">
              {mode === "new" ? (
                <form className="entry-form" onSubmit={submit} noValidate>
                  <h1 className="entry-title">Crie seu perfil<Rays/></h1>
                  <label className="entry-label" htmlFor="nickname">Seu apelido</label>
                  <div className={`entry-input ${invalid ? "entry-invalid" : ""}`}>
                    <UserRound size={22} strokeWidth={2.35}/>
                    <input ref={nickname} id="nickname" type="text" value={name} placeholder="Digite seu apelido" maxLength={22} required autoComplete="nickname"
                      aria-invalid={invalid} autoCapitalize="words" onChange={event => {setName(event.target.value); setInvalid(false);}}/>
                  </div>
                  {invalid && <p className="entry-error" role="alert"><CircleAlert size={16}/>Digite pelo menos 2 letras para começar.</p>}
                  <fieldset className="picker-field">
                    <legend className="entry-label">Escolha seu personagem</legend>
                    <CreaturePicker value={creatureId} onChange={setCreatureId}/>
                  </fieldset>
                  {error && <div className="entry-error" role="alert"><CircleAlert size={16}/><span>{error}</span></div>}
                  {error && <ServerCheck label="Ver o que está faltando" />}
                  <button type="submit" className="action-primary create-link" disabled={busy}>
                    {busy ? <><LoaderCircle className="animate-spin" size={23}/>Criando perfil…</> : <>Gerar link de ativação<ArrowRight size={24} strokeWidth={3}/></>}
                  </button>
                  <p className="entry-save"><CloudCheck size={21} strokeWidth={2.4}/>Sua rotina fica salva automaticamente</p>
                </form>
              ) : mode === "ready" && session ? (
                <ActivationContent accessKey={session.key} name={session.state.profile.name} creature={session.state.profile.creatureId} onEnter={onEnter}/>
              ) : <UseLinkForm onOpen={onOpen} busy={busy} error={error}/>}
            </div>
          </section>
          {session && mode !== "ready" && <button type="button" className="back-to-player" disabled={busy} onClick={onEnter}>
            <ArrowLeft size={18}/> Voltar para {session.state.profile.name}
          </button>}
        </main>
      </div>
      <Sheet open={guide} onClose={() => setGuide(false)} title="Instalar no celular"><InstallGuide installer={installer}/></Sheet>
    </div>
  );
}
