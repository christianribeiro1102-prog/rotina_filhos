"use client";

import { useState } from "react";
import { useLocalMode } from "@/lib/local-mode";
import { CircleAlert, CircleCheck, LoaderCircle, Stethoscope } from "lucide-react";

interface Diagnosis {
  ok: boolean;
  runtime: string;
  database: { configured: boolean; host: string | null; database: string | null; ssl: boolean; connected: boolean; tables: boolean; error: string | null };
  steps: string[];
}

/** Mostra, sem termos técnicos, o que está impedindo o app de salvar. */
export default function ServerCheck({ label = "Testar conexão do app" }: { label?: string }) {
  const [busy, setBusy] = useState(false);
  const local = useLocalMode();
  const [data, setData] = useState<Diagnosis | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  async function run() {
    setBusy(true); setFailed(null);
    try {
      const response = await fetch("/api/diagnostico", { cache: "no-store" });
      setData((await response.json()) as Diagnosis);
    } catch {
      setData(null);
      setFailed("Não consegui falar com o servidor do app. Verifique a internet e tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  // No modo local o app funciona sem banco: não há o que "verificar" aqui.
  if (local) return null;

  return (
    <div className="server-check">
      <button type="button" className="server-check-trigger" onClick={run} disabled={busy}>
        {busy ? <LoaderCircle size={16} className="animate-spin"/> : <Stethoscope size={16}/>} {busy ? "Verificando…" : label}
      </button>
      {failed && <p className="server-check-error" role="alert"><CircleAlert size={15}/>{failed}</p>}
      {data && (
        <div className="server-check-panel" role="status">
          <p className={data.ok ? "server-check-ok" : "server-check-error"}>
            {data.ok ? <CircleCheck size={16}/> : <CircleAlert size={16}/>}
            {data.ok ? "Banco de dados conectado e pronto!" : "Ainda falta configurar o banco de dados."}
          </p>
          <ul>
            <li>Banco configurado: {data.database.configured ? "sim" : "não"}</li>
            {data.database.host && <li>Servidor do banco: {data.database.host}</li>}
            <li>Conexão funcionando: {data.database.connected ? "sim" : "não"}</li>
            <li>Tabelas criadas: {data.database.tables ? "sim" : "não"}</li>
            {data.runtime === "cloudflare-workers" && <li>Hospedagem detectada: Cloudflare Workers</li>}
          </ul>
          {data.database.error && <p className="server-check-error">{data.database.error}</p>}
          {data.steps.length > 0 && (
            <ol className="server-check-steps">
              {data.steps.map(step => <li key={step}>{step}</li>)}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
