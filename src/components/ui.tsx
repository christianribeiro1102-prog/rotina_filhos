"use client";

import { TaskIcon, TaskText } from "./TaskIcon";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/* ---------------------------------- ícones --------------------------------- */

type IconProps = { className?: string };

export function IconStar({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2.6l2.7 5.7 6.2.9-4.5 4.4 1.1 6.2L12 16.9 6.5 19.8l1.1-6.2L3.1 9.2l6.2-.9L12 2.6z" />
    </svg>
  );
}

export function IconFlame({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M13 1.8c2.6 4.1 5.2 6.2 5.2 10.1A6.2 6.2 0 0 1 12 22.2a6.2 6.2 0 0 1-6.2-6.2c0-2.6 1.3-4.3 2.6-5.8.2 1.4.8 2.4 1.7 3 .1-3.4 1.2-7.3 2.9-11.4z" />
    </svg>
  );
}

export function IconCheck({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M20.3 5.4L9.4 17.2 3.7 11.7l2.3-2.2 3.4 3.3 8.6-9.3 2.3 1.9z" />
    </svg>
  );
}

export function IconPlus({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M10.8 3.6h2.4v7.2h7.2v2.4h-7.2v7.2h-2.4v-7.2H3.6v-2.4h7.2V3.6z" />
    </svg>
  );
}

export function IconPencil({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M3.6 20.4l4.6-1.1L19 8.5l-3.5-3.5L4.7 15.8l-1.1 4.6zm13.2-16l1.6-1.6a1.7 1.7 0 0 1 2.4 0l1.4 1.4a1.7 1.7 0 0 1 0 2.4l-1.6 1.6-3.8-3.8z" />
    </svg>
  );
}

export function IconTrash({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M9.2 2.6h5.6l.9 2.2h4.1v2.2H4.2V4.8h4.1l.9-2.2zM6 8.4h12l-1 13H7l-1-13z" />
    </svg>
  );
}

export function IconLock({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2a5.2 5.2 0 0 1 5.2 5.2V10h1A2.2 2.2 0 0 1 20.4 12.2v7.6A2.2 2.2 0 0 1 18.2 22H5.8a2.2 2.2 0 0 1-2.2-2.2v-7.6A2.2 2.2 0 0 1 5.8 10h1V7.2A5.2 5.2 0 0 1 12 2zm0 2.2A3 3 0 0 0 9 7.2V10h6V7.2a3 3 0 0 0-3-3z" />
    </svg>
  );
}

export function IconChevron({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M8.6 4.2L16.4 12l-7.8 7.8-2.2-2.2L12 12 6.4 6.4l2.2-2.2z" />
    </svg>
  );
}

export function IconClose({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M6.2 4.1L12 9.9l5.8-5.8 2.1 2.1-5.8 5.8 5.8 5.8-2.1 2.1-5.8-5.8-5.8 5.8-2.1-2.1 5.8-5.8-5.8-5.8 2.1-2.1z" />
    </svg>
  );
}

export function IconTrophy({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M6.6 2.8h10.8v2.4h3.2v3.4a4.4 4.4 0 0 1-4.4 4.4h-.7A5.4 5.4 0 0 1 13.2 16v1.8h3.4v2.4H7.4v-2.4h3.4V16a5.4 5.4 0 0 1-2.3-3h-.7A4.4 4.4 0 0 1 3.4 8.6V5.2h3.2V2.8zM5.8 7.6v1a2 2 0 0 0 2 2V7.6h-2zm12.4 0h-2v3a2 2 0 0 0 2-2v-1z" />
    </svg>
  );
}

export function IconUsers({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M8.6 3.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zm8 1.4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2.6 19.4c0-3.3 2.7-5.4 6-5.4s6 2.1 6 5.4v1.2h-12v-1.2zm14-4.6c2.8 0 5 1.7 5 4.4v1.4h-5.4v-1.2c0-1.7-.6-3.2-1.6-4.3.6-.2 1.3-.3 2-.3z" />
    </svg>
  );
}

export function IconEye({ className = "h-5 w-5", off = false }: IconProps & { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 5c5 0 9 4.4 10 7-1 2.6-5 7-10 7S3 14.6 2 12c1-2.6 5-7 10-7zm0 3.2A3.8 3.8 0 1 0 12 15.8 3.8 3.8 0 0 0 12 8.2z" />
      {off && <path d="M3.4 2.1l18.5 18.5-1.8 1.8L1.6 3.9 3.4 2.1z" />}
    </svg>
  );
}

/* ícones da navegação (desenhados para o app) */
export function NavToday({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2.4l9.2 7.6h-2.4V21h-5.2v-6h-3.2v6H5.2V10H2.8L12 2.4z" />
    </svg>
  );
}

export function NavWeek({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M7 2.4h2.2v2H14.8v-2H17v2h3.2v17.2H3.8V4.4H7v-2zM6.4 10.6v2.6h2.6v-2.6H6.4zm4.3 0v2.6h2.6v-2.6h-2.6zm4.3 0v2.6h2.6v-2.6H15zm-8.6 4.6v2.6H9v-2.6H6.4zm4.3 0v2.6h2.6v-2.6h-2.6zm4.3 0v2.6h2.6v-2.6H15z" />
    </svg>
  );
}

export function NavHero({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M4.4 5.6l3.2-2.4 1.6 2.2h5.6L16.4 3.2l3.2 2.4c1.6 1.6 2.4 3.6 2.4 6 0 5-4.4 9-10 9s-10-4-10-9c0-2.4.8-4.4 2.4-6z" />
      <circle cx="8.8" cy="12" r="1.8" fill="#FFF7EC" />
      <circle cx="15.2" cy="12" r="1.8" fill="#FFF7EC" />
    </svg>
  );
}

export function NavList({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M3.4 4.2l2.2-2 2.6 2.8 5-5.2 2.2 2-7.2 7.6-4.8-5.2zm0 9l2.2-2 2.6 2.8 5-5.2 2.2 2-7.2 7.6-4.8-5.2zM15.8 5.6h5.4v2.6h-5.4V5.6zm0 9h5.4v2.6h-5.4v-2.6zm-1.2 5.2h6.6v2.6H14.6V19.8z" />
    </svg>
  );
}

export function NavShop({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M8.4 3.4a3.6 3.6 0 0 1 7.2 0v1h3.6l1 4.2v12H3.8v-12L4.8 4.4h3.6v-1zM10.6 4.4v.2h2.8V4.4a1.4 1.4 0 1 0-2.8 0z" />
      <path d="M12 9.2l1.5 3 3.3.5-2.4 2.3.6 3.2-3-1.6-3 1.6.6-3.2-2.4-2.3 3.3-.5 1.5-3z" fill="#FFF7EC" />
    </svg>
  );
}

/* --------------------------------- primitivos -------------------------------- */

export function Bar({
  value,
  max = 1,
  color = "#FFC93D",
  height = 14,
  className = "",
}: {
  value: number;
  max?: number;
  color?: string;
  height?: number;
  className?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) * 100 : 0;
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-[rgba(46,42,74,0.12)] ${className}`}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="shine h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}

export function Ring({
  value,
  max = 1,
  size = 92,
  stroke = 11,
  color = "#4FD18B",
  children,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(46,42,74,0.12)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          style={{ transition: "stroke-dashoffset 800ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function Confetti({ trigger }: { trigger: number }) {
  const [pieces, setPieces] = useState<{ id: number; style: CSSProperties }[]>([]);

  useEffect(() => {
    if (!trigger) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#FF7A59", "#FFC93D", "#4FD18B", "#5BC8F5", "#A78BFA", "#FF8FC0"];
    const next = Array.from({ length: 30 }, (_, index) => ({
      id: trigger * 100 + index,
      style: {
        left: `${44 + Math.random() * 12}%`,
        background: colors[index % colors.length],
        "--dx": `${(Math.random() - 0.5) * 420}px`,
        "--rot": `${Math.random() * 720 - 360}deg`,
        animationDelay: `${Math.random() * 120}ms`,
      } as CSSProperties,
    }));
    const frame = window.requestAnimationFrame(() => setPieces(next));
    const timer = setTimeout(() => setPieces([]), 1500);
    return () => { window.cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [trigger]);

  if (pieces.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-1/2 z-[70] h-0" aria-hidden>
      {pieces.map((piece) => (
        <span key={piece.id} className="confetti-piece" style={piece.style} />
      ))}
    </div>
  );
}

export interface ToastData {
  id: number;
  title: string;
  subtitle?: string;
  emoji?: string;
  tone?: "good" | "info" | "warn";
}

export function Toast({ toast }: { toast: ToastData | null }) {
  if (!toast) return null;
  const tone =
    toast.tone === "warn"
      ? "bg-[#FFE7E1] border-[#FF7A59]"
      : toast.tone === "info"
        ? "bg-[#E7F5FF] border-[#5BC8F5]"
        : "bg-[#E6FAF0] border-[#4FD18B]";
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[95] flex justify-center px-4">
      <div
        key={toast.id}
        className={`sheet-in flex max-w-sm items-center gap-3 rounded-3xl border-[3px] px-4 py-3 ${tone}`}
        style={{ boxShadow: "0 8px 0 rgba(46,42,74,0.16)" }}
      >
        {toast.emoji && <span className="text-2xl leading-none"><TaskIcon value={toast.emoji}/></span>}
        <div>
          <p className="font-display text-base leading-tight font-bold text-ink">{toast.title}</p>
          {toast.subtitle && <p className="text-xs leading-tight font-semibold text-ink-soft"><TaskText value={toast.subtitle}/></p>}
        </div>
      </div>
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const original = document.activeElement;
    const box = panel.current;
    if (!box?.contains(original)) box?.focus({preventScroll:true});
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
      if (event.key !== "Tab" || !box) return;
      const buttons = Array.from(box.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea'));
      const first = buttons[0], last = buttons[buttons.length-1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === box)) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      if (original instanceof HTMLElement && !box?.contains(original)) original.focus({preventScroll:true});
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className="fade-in absolute inset-0 cursor-default bg-[rgba(46,42,74,0.45)]"
        onClick={onClose}
      />
      <div
        ref={panel} tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet-in relative flex outline-none max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[2rem] border-[3px] border-[rgba(46,42,74,0.12)] bg-cream sm:rounded-[2rem]"
      >
        <header className="flex items-center justify-between gap-3 border-b-[3px] border-[rgba(46,42,74,0.08)] bg-white px-5 py-4">
          <h2 className="font-display text-xl font-extrabold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="press grid h-10 w-10 place-items-center rounded-full bg-[rgba(46,42,74,0.08)] text-ink"
            aria-label="Fechar"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </header>
        <div className="no-scrollbar flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t-[3px] border-[rgba(46,42,74,0.08)] bg-white px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function StatTile({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: string | number;
  color: string;
  icon?: ReactNode;
}) {
  return (
    <div className="card flex flex-col gap-1 p-3">
      <div className="flex items-center gap-2" style={{ color }}>
        {icon}
        <span className="font-display text-2xl leading-none font-extrabold text-ink">{value}</span>
      </div>
      <span className="text-[11px] leading-tight font-bold tracking-wide text-ink-soft uppercase">{label}</span>
    </div>
  );
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-2 mt-1 flex items-end justify-between gap-3 px-1">
      <h2 className="font-display text-lg font-extrabold tracking-wide text-ink uppercase">{children}</h2>
      {hint && <span className="text-xs font-bold text-ink-soft">{hint}</span>}
    </div>
  );
}
