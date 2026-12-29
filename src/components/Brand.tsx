import Image from "next/image";

export function Portrait({ id, className = "" }: { id: string; className?: string }) {
  return <Image unoptimized alt="" className={`portrait portrait-${id} ${className}`} src={`/art/${id}.webp`} width={120} height={120} draggable={false} />;
}

export function Star({ face = false, className = "" }: { face?: boolean; className?: string }) {
  return (
    <span className={`puffy-star ${className}`} aria-hidden="true">
      <Image unoptimized src="/art/estrela.webp" alt="" width={80} height={82} draggable={false} />
      {face && (
        <svg viewBox="0 0 80 82" fill="#32225c">
          <g transform="rotate(-12 40 42)">
            <ellipse cx="29" cy="41" rx="3.4" ry="5.5"/><ellipse cx="52" cy="41" rx="3.4" ry="5.5"/>
            <circle cx="28" cy="39" r="1.2" fill="white"/><circle cx="51" cy="39" r="1.2" fill="white"/>
            <path d="M35 48q5 8 11 0" fill="none" stroke="#39235b" strokeLinecap="round" strokeWidth="3.3"/>
            <ellipse cx="23.5" cy="48" rx="4.6" ry="2.9" fill="#ff8382"/><ellipse cx="58" cy="48" rx="4.6" ry="2.9" fill="#ff8382"/>
          </g>
        </svg>
      )}
    </span>
  );
}

export function Brand() {
  return (
    <span className="app-logo" aria-label="Rotina Divertida">
      <Star face className="brand-star" />
      <span>Rotina <b>Divertida</b></span>
    </span>
  );
}

export function Rays() {
  return (
    <svg className="sun-rays" viewBox="0 0 43 43" fill="none" aria-hidden="true">
      <path d="M6 18 11 5m5 20L31 12m-7 22 14-3" stroke="#FFB91C" strokeLinecap="round" strokeWidth="6" />
    </svg>
  );
}

/** Motivos nos cantos da tela, sem esconder os controles. */
export function Daydream() {
  return (
    <div className="daydream" aria-hidden="true">
      <svg className="cloud cloud-left" viewBox="0 0 260 118"><path d="M28 113c-35 0-35-69 11-69 6-54 94-57 107-2 33-12 58 4 59 26 59-12 63 45 26 45Z"/></svg>
      <svg className="cloud cloud-right" viewBox="0 0 260 118"><path d="M28 113c-34 0-33-51 13-45 3-30 29-47 57-33 37-59 101-28 106 11 59-10 74 67 24 67Z"/></svg>
      <svg className="sky-path path-one" viewBox="0 0 227 248" fill="none">
        <path d="M-28 191C100 230 210 192 145 139C98 99 49 197 134 200Q214 202 227 59" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 10" />
      </svg>
      <svg className="sky-path path-two" viewBox="0 0 198 256" fill="none">
        <path d="M32 10C5 92 76 161 126 134C170 106 121 67 105 104C91 137 134 189 218 188" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 10" />
      </svg>
      <span className="sky-twinkle twinkle-a"/><span className="sky-twinkle twinkle-b"/><span className="sky-twinkle twinkle-c"/>
      <Star className="float-star star-left"/><Star className="float-star star-right"/>
    </div>
  );
}
