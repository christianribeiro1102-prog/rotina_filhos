"use client";

export default function GlobalErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, background: "#f9f8ff", color: "#302953", fontFamily: "ui-rounded, system-ui, sans-serif" }}>
        <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 20 }}>
          <section style={{ maxWidth: 420, background: "#fff", border: "1.5px solid #e7e2f7", borderRadius: 24, padding: 28, textAlign: "center", boxShadow: "0 6px 0 #e9e3fc" }}>
            <p style={{ fontSize: 48, margin: 0 }} aria-hidden="true">🙈</p>
            <h1 style={{ fontSize: 24, margin: "12px 0 8px", fontWeight: 800 }}>Ops! Algo deu errado por aqui</h1>
            <p style={{ margin: 0, fontWeight: 600, color: "#6b6591" }}>A página não carregou direito. Toque no botão para tentar de novo.</p>
            <button
              type="button"
              onClick={() => reset()}
              style={{ marginTop: 20, width: "100%", padding: "14px 18px", borderRadius: 16, border: 0, background: "#7143ed", color: "#fff", fontWeight: 800, fontSize: 18, cursor: "pointer" }}
            >
              Tentar de novo
            </button>
            <p style={{ marginTop: 16, fontSize: 12, fontWeight: 600, color: "#726c91" }}>
              Se continuar, abra <strong>/api/diagnostico</strong> no navegador para ver o que falta configurar.
            </p>
          </section>
        </main>
      </body>
    </html>
  );
}
