"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f9f8ff] px-5 py-10 text-[#302953]" style={{ fontFamily: "ui-rounded, system-ui, sans-serif" }}>
      <section className="w-full max-w-md rounded-3xl border border-[#e7e2f7] bg-white p-7 text-center shadow-[0_6px_0_#e9e3fc]">
        <p className="text-5xl" aria-hidden="true">🙈</p>
        <h1 className="mt-3 text-2xl font-extrabold">Ops! Algo deu errado por aqui</h1>
        <p className="mt-2 text-[15px] font-semibold text-[#6b6591]">
          A página não carregou direito. Toque no botão abaixo para tentar de novo.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-5 w-full rounded-2xl bg-[#7143ed] px-5 py-3.5 text-lg font-extrabold text-white shadow-[0_4px_0_#532cbb] active:translate-y-0.5 active:shadow-none"
        >
          Tentar de novo
        </button>
        <p className="mt-4 text-xs font-semibold text-[#726c91]">
          Se continuar aparecendo, abra <strong>/api/diagnostico</strong> no navegador para ver o que falta configurar.
        </p>
      </section>
    </main>
  );
}
