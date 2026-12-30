"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, Check, CircleAlert, CloudCheck, Copy, Download, EllipsisVertical, Link2, LoaderCircle, LockKeyhole, MessageCircle, Share2, Share, Smartphone } from "lucide-react";
import { activationLink, parseActivation } from "@/lib/activation";
import { Portrait } from "./Brand";
import { useLocalMode } from "@/lib/local-mode";
import ServerCheck from "./ServerCheck";
import type { Installer } from "./useInstall";

export function UseLinkForm({ onOpen, busy, error }: { onOpen: (key: string) => void; busy: boolean; error: string }) {
  const [input, setInput] = useState("");
  const [invalid, setInvalid] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const key = parseActivation(input);
    if (key) { setInvalid(false); onOpen(key); }
    else setInvalid(true);
  };
  return (
    <form className="link-form" onSubmit={submit}>
      <Image alt="" unoptimized width={150} height={150} src="/art/telefone.webp" className="phone-art" />
      <h1 className="entry-title">{busy ? "Abrindo sua rotina…" : "Ative sua rotina"}</h1>
      <p className="entry-description">{busy ? "Já vamos continuar de onde você parou." : "Cole o link ou o código de ativação que recebeu para entrar no seu perfil."}</p>
      <label className="entry-label" htmlFor="activation-input">Link ou código de ativação</label>
      <div className="entry-input">
        <Link2 size={23} strokeWidth={2.5}/>
        <input id="activation-input" value={input} onChange={event => {setInput(event.target.value); setInvalid(false);}}
          placeholder="Cole aqui seu link ou código" autoCapitalize="none" spellCheck={false} autoComplete="off" disabled={busy}/>
      </div>
      {(invalid || error) && <p role="alert" className="entry-error"><CircleAlert size={17}/>{invalid ? "Confira se o link ou código está completo." : error}</p>}
      {error && <ServerCheck label="Ver o que está faltando" />}
      <button disabled={busy} className="action-primary" type="submit">
        {busy ? <><LoaderCircle className="animate-spin"/> Ativando…</> : <>Abrir minha rotina <ArrowRight strokeWidth={3} size={23}/></>}
      </button>
      <p className="entry-save"><CloudCheck size={20}/> Todas as suas conquistas em um só lugar.</p>
    </form>
  );
}

export function ActivationContent({ accessKey, name, creature, onEnter }: {
  accessKey: string; name: string; creature: string; onEnter?: () => void;
}) {
  const url = activationLink(accessKey);
  const field = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [hint, setHint] = useState("");
  const local = useLocalMode();
  const nativeShare = typeof navigator !== "undefined" && !!navigator.share;
  const privatePreview = url && new URL(url).hostname.endsWith(".e2b.app");
  const text = "Sua aventura já pode começar! Abra a sua Rotina Divertida:";
  async function copy() {
    let didCopy = false;
    try {
      await navigator.clipboard.writeText(url);
      didCopy = true;
    } catch {
      field.current?.focus();
      field.current?.select();
      field.current?.setSelectionRange(0, url.length);
      try { didCopy = document.execCommand("copy"); } catch { /* mantém o campo selecionado */ }
    }
    if (didCopy) {
      setHint(""); setCopied(true); window.setTimeout(() => setCopied(false), 2700);
    } else setHint("O link está selecionado. Toque e segure para copiar.");
  }
  async function share() {
    try { await navigator.share({ title: "Rotina Divertida", text, url }); }
    catch (issue) {
      if ((issue as Error).name !== "AbortError") setHint("O compartilhamento não está disponível. Use Copiar link.");
    }
  }
  return (
    <div className="activation-content">
      {onEnter && <h1 className="entry-title">Seu link está pronto!</h1>}
      <div className="link-profile"><Portrait id={creature}/><span>{name}</span></div>
      <p className="entry-description">Abra o link no celular da criança ou aponte a câmera para o QR Code.</p>
      <div className="qr-frame">
        <QRCodeSVG value={url} size={190} marginSize={4} level="M" fgColor="#262049" title="QR Code de ativação da rotina"/>
      </div>
      <div className="entry-input url-input">
        <Link2 size={20}/>
        <input aria-label="Link de ativação" ref={field} type="text" readOnly value={url} onClick={event => event.currentTarget.select()} />
      </div>
      <div className="share-actions">
        <button type="button" className={`action-secondary ${copied ? "copied" : ""}`} onClick={copy} aria-live="polite">
          {copied ? <><Check/>Copiado!</> : <><Copy/>Copiar link</>}
        </button>
        {nativeShare ? (
          <button type="button" onClick={share} className="action-secondary"><Share2/>Compartilhar</button>
        ) : (
          <a className="action-secondary action-whatsapp" target="_blank" rel="noreferrer noopener" href={`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`}><MessageCircle/>WhatsApp</a>
        )}
      </div>
      {hint && <p className="manual-copy" role="status">{hint}</p>}
      {local && <p className="manual-copy">Modo neste aparelho: este link abre o perfil só aqui, neste mesmo celular ou computador.</p>}
      {privatePreview && <p className="manual-copy">Esta prévia é privada. Para acessar de outro aparelho, publique o app e copie o link no endereço publicado.</p>}
      <p className="private-note"><LockKeyhole size={15}/> Guarde o link com a família. Ele dá acesso a este perfil.</p>
      {onEnter && <button type="button" className="action-primary" onClick={onEnter}>Abrir minha rotina <ArrowRight size={23} strokeWidth={3}/></button>}
    </div>
  );
}

export function InstallGuide({ installer }: { installer: Installer }) {
  const [platform, setPlatform] = useState(installer.ios ? "apple" : "android");
  return (
    <div className="install-guide">
      <Image src="/art/telefone.webp" unoptimized alt="" width={106} height={106} className="phone-art" />
      <h3 className="install-title">{installer.standalone ? "O app já está instalado!" : "Sua rotina a um toque"}</h3>
      <p className="entry-description">{installer.standalone ? "É só tocar no ícone para voltar a jogar." : "No celular da criança, abra o link e adicione o ícone à tela inicial."}</p>
      {installer.canPrompt && !installer.standalone && <button type="button" className="action-primary" onClick={() => void installer.install()}><Download size={19}/> Instalar neste aparelho</button>}
      <div className="platforms" role="group" aria-label="Tipo de celular">
        <button type="button" aria-pressed={platform === "android"} onClick={() => setPlatform("android")}>Android</button>
        <button type="button" aria-pressed={platform === "apple"} onClick={() => setPlatform("apple")}>iPhone</button>
      </div>
      {platform === "apple" ? <ol className="install-list">
        <li>Abra o link de ativação no <strong>Safari</strong>.</li>
        <li>Toque em <Share size={18}/> <strong>Compartilhar</strong>.</li>
        <li>Escolha <strong>Adicionar à Tela de Início</strong> e confirme em <strong>Adicionar</strong>.</li>
      </ol> : <ol className="install-list">
        <li>Abra o link de ativação no <strong>Chrome</strong>.</li>
        <li>Toque nos três pontos <EllipsisVertical size={18}/> no alto da tela.</li>
        <li>Escolha <strong>Adicionar à tela inicial</strong> ou <strong>Instalar aplicativo</strong> e confirme.</li>
      </ol>}
      <p className="install-notice"><Smartphone size={22}/>Se o celular pedir o perfil de novo, cole o mesmo link em “Já tenho um link”.</p>
    </div>
  );
}
