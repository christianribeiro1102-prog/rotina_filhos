import { PALETTES } from "@/lib/game";

export interface CreatureLook {
  creatureId: string;
  paletteId: string;
  stage: number;
  hat?: string;
  cape?: string;
  aura?: string;
  glasses?: string;
  pet?: string;
}

type Mood = "sleepy" | "happy" | "excited";

const STAGE_SCALE = [0.58, 0.7, 0.82, 0.92, 1];

function clampStage(stage: number) {
  return Math.min(4, Math.max(0, Math.round(stage)));
}

interface Props {
  look: CreatureLook;
  mood?: Mood;
  className?: string;
  animated?: boolean;
  label?: string;
}

/** Personagem desenhado em SVG — cresce e ganha detalhes conforme evolui. */
export default function Creature({ look, mood = "happy", className, animated = true, label }: Props) {
  const palette = PALETTES[look.paletteId] ?? PALETTES.verde;
  const stage = clampStage(look.stage);
  const scale = STAGE_SCALE[stage];
  const variant = look.creatureId;
  const floatClass = animated ? "creature-float" : undefined;

  const eyesY = variant === "polvo" ? 54 : variant === "robo" ? 60 : 62;
  const eyeRx = variant === "robo" ? 10 : 9.5;
  const eyeRy = variant === "robo" ? 11 : 11;

  return (
    <svg
      viewBox="0 0 120 130"
      className={className}
      role="img"
      aria-label={label ?? `Personagem ${variant} estágio ${stage}`}
    >
      {/* brilho de fundo */}
      {(look.aura || stage >= 3) && (
        <g className={animated ? "aura-spin" : undefined} style={{ transformOrigin: "60px 68px" }}>
          <circle cx="60" cy="68" r="52" fill={palette.accent} opacity="0.16" />
          <circle cx="60" cy="68" r="44" fill="none" stroke={palette.accent} strokeWidth="2" strokeDasharray="6 10" opacity="0.5" />
          <Sparkle x={16} y={30} size={5} color={palette.accent} />
          <Sparkle x={104} y={26} size={4} color={palette.accent} />
          <Sparkle x={108} y={86} size={5} color={palette.accent} />
          <Sparkle x={12} y={92} size={4} color={palette.accent} />
        </g>
      )}

      {look.cape && stage >= 1 && (
        <g className={animated ? "cape-sway" : undefined} style={{ transformOrigin: "60px 40px" }}>
          <path
            d="M38 40 C20 70 22 104 30 120 L90 120 C98 104 100 70 82 40 C74 54 46 54 38 40 Z"
            fill="#FF5A5F"
            opacity="0.92"
          />
          <path d="M46 46 C36 74 38 102 44 118 L76 118 C82 102 84 74 74 46 C66 58 54 58 46 46 Z" fill="#FF8A8A" opacity="0.7" />
        </g>
      )}

      <g className={floatClass}>
      <g transform={`translate(60 70) scale(${stage === 0 ? 1 : scale}) translate(-60 -70)`}>
        {stage === 0 ? (
          <Egg palette={palette} animated={animated} />
        ) : (
          <>
            <VariantBack variant={variant} palette={palette} />
            <VariantBody variant={variant} palette={palette} />
            <VariantFront variant={variant} palette={palette} />

            {/* braços a partir do estágio 2 */}
            {stage >= 2 && variant !== "polvo" && (
              <g>
                <path d="M27 74 C17 78 14 90 21 95 C28 99 33 90 32 82 Z" fill={palette.bodyDark} />
                <path d="M93 74 C103 78 106 90 99 95 C92 99 87 90 88 82 Z" fill={palette.bodyDark} />
              </g>
            )}

            {/* olhos */}
            <g className={animated ? "creature-blink" : undefined} style={{ transformOrigin: `60px ${eyesY}px` }}>
              <ellipse cx="47" cy={eyesY} rx={eyeRx} ry={eyeRy} fill="#FFFFFF" />
              <ellipse cx="73" cy={eyesY} rx={eyeRx} ry={eyeRy} fill="#FFFFFF" />
              <circle cx={mood === "sleepy" ? 47 : 48.5} cy={eyesY + 1.5} r="5" fill="#2E2A4A" />
              <circle cx={mood === "sleepy" ? 73 : 74.5} cy={eyesY + 1.5} r="5" fill="#2E2A4A" />
              <circle cx="46.5" cy={eyesY - 1.5} r="1.8" fill="#FFFFFF" />
              <circle cx="72.5" cy={eyesY - 1.5} r="1.8" fill="#FFFFFF" />
            </g>

            {/* bochechas */}
            <circle cx="33" cy={eyesY + 14} r="6" fill="#FF8FA3" opacity="0.5" />
            <circle cx="87" cy={eyesY + 14} r="6" fill="#FF8FA3" opacity="0.5" />

            <Mouth mood={mood} y={eyesY + 16} palette={palette} variant={variant} />

            {look.glasses && (
              <g stroke="#2E2A4A" strokeWidth="3" fill="none" opacity="0.85">
                <circle cx="47" cy={eyesY} r="14" />
                <circle cx="73" cy={eyesY} r="14" />
                <path d="M61 62 h-2" />
                <path d="M33 58 L22 54" />
                <path d="M87 58 L98 54" />
              </g>
            )}

            {stage === 4 && !look.hat && <Crown />}
            {look.hat && <Hat kind={look.hat} palette={palette} />}
          </>
        )}
      </g>
      </g>

      {look.pet && (
        <g className={animated ? "pet-float" : undefined}>
          <Sparkle x={104} y={104} size={9} color="#FFD166" />
          <circle cx="101" cy="103" r="1.6" fill="#2E2A4A" />
          <circle cx="107" cy="103" r="1.6" fill="#2E2A4A" />
          <path d="M101 108 q3 3 6 0" stroke="#2E2A4A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function Sparkle({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  return (
    <path
      d={`M${x} ${y - size} L${x + size * 0.32} ${y - size * 0.32} L${x + size} ${y} L${x + size * 0.32} ${
        y + size * 0.32
      } L${x} ${y + size} L${x - size * 0.32} ${y + size * 0.32} L${x - size} ${y} L${x - size * 0.32} ${
        y - size * 0.32
      } Z`}
      fill={color}
    />
  );
}

function Egg({ palette, animated }: { palette: (typeof PALETTES)[string]; animated: boolean }) {
  return (
    <g className={animated ? "egg-wobble" : undefined} style={{ transformOrigin: "60px 100px" }}>
      <ellipse cx="60" cy="74" rx="31" ry="37" fill={palette.body} />
      <ellipse cx="60" cy="74" rx="31" ry="37" fill="none" stroke={palette.bodyDark} strokeWidth="3" />
      <circle cx="46" cy="52" r="5" fill={palette.belly} opacity="0.8" />
      <circle cx="74" cy="88" r="6" fill={palette.belly} opacity="0.7" />
      <circle cx="70" cy="56" r="3.5" fill={palette.belly} opacity="0.7" />
      <path
        d="M30 74 l9 -7 7 9 8 -9 7 9 9 -7"
        stroke={palette.bodyDark}
        strokeWidth="3.4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className={animated ? "creature-blink" : undefined} style={{ transformOrigin: "60px 60px" }}>
        <ellipse cx="50" cy="60" rx="7" ry="8" fill="#FFFFFF" />
        <ellipse cx="70" cy="60" rx="7" ry="8" fill="#FFFFFF" />
        <circle cx="51" cy="61" r="3.6" fill="#2E2A4A" />
        <circle cx="71" cy="61" r="3.6" fill="#2E2A4A" />
      </g>
    </g>
  );
}

function Crown() {
  return (
    <g>
      <path
        d="M40 32 L46 12 L54 24 L60 6 L66 24 L74 12 L80 32 Z"
        fill="#FFD166"
        stroke="#E0A417"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="26" r="3" fill="#FF6B6B" />
      <circle cx="48" cy="28" r="2.4" fill="#5BC8F5" />
      <circle cx="72" cy="28" r="2.4" fill="#4FD18B" />
    </g>
  );
}

function Hat({ kind, palette }: { kind: string; palette: (typeof PALETTES)[string] }) {
  if (kind === "cap") {
    return (
      <g>
        <path d="M34 34 C34 14 86 14 86 34 Z" fill="#FF5A5F" />
        <path d="M34 32 h52 a6 6 0 0 1 0 10 h-52 a5 5 0 0 1 0 -10 z" fill="#DE4430" />
        <circle cx="60" cy="16" r="4" fill="#FFD166" />
      </g>
    );
  }
  if (kind === "bow") {
    return (
      <g>
        <path d="M78 28 C68 16 62 22 68 30 C62 38 68 44 78 32 Z" fill="#FF8FC0" />
        <path d="M82 28 C92 16 98 22 92 30 C98 38 92 44 82 32 Z" fill="#FF8FC0" />
        <circle cx="80" cy="30" r="5" fill="#E4659C" />
      </g>
    );
  }
  if (kind === "wizard") {
    return (
      <g>
        <path d="M60 -4 L40 34 L80 34 Z" fill="#6C4BD8" />
        <ellipse cx="60" cy="34" rx="26" ry="7" fill="#4B32A8" />
        <Sparkle x={58} y={16} size={5} color="#FFD166" />
        <Sparkle x={68} y={26} size={3.4} color="#FFD166" />
      </g>
    );
  }
  return (
    <g>
      <Flower x={44} y={28} color="#FF8FC0" />
      <Flower x={60} y={22} color={palette.accent} />
      <Flower x={76} y={28} color="#5BC8F5" />
    </g>
  );
}

function Flower({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse
          key={angle}
          cx={x + Math.cos((angle * Math.PI) / 180) * 5}
          cy={y + Math.sin((angle * Math.PI) / 180) * 5}
          rx="4"
          ry="4"
          fill={color}
        />
      ))}
      <circle cx={x} cy={y} r="3.4" fill="#FFD166" />
    </g>
  );
}

function Mouth({
  mood,
  y,
  palette,
  variant,
}: {
  mood: Mood;
  y: number;
  palette: (typeof PALETTES)[string];
  variant: string;
}) {
  if (variant === "gato") {
    return (
      <g stroke="#2E2A4A" strokeWidth="2.6" fill="none" strokeLinecap="round">
        <path d={`M54 ${y - 2} q6 5 12 0`} />
        <path d={`M60 ${y - 2} v4`} />
      </g>
    );
  }
  if (variant === "robo") {
    return (
      <rect x="50" y={y - 2} width="20" height="7" rx="3" fill="#2E2A4A" opacity="0.8" />
    );
  }
  if (mood === "excited") {
    return (
      <g>
        <path d={`M50 ${y - 3} q10 16 20 0 z`} fill="#2E2A4A" />
        <path d={`M54 ${y + 3} q6 6 12 0 z`} fill="#FF8FA3" />
      </g>
    );
  }
  if (mood === "sleepy") {
    return <path d={`M54 ${y + 1} q6 -5 12 0`} stroke="#2E2A4A" strokeWidth="2.8" fill="none" strokeLinecap="round" />;
  }
  return (
    <path
      d={`M51 ${y - 2} q9 11 18 0`}
      stroke="#2E2A4A"
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
    />
  );
}

function VariantBody({ variant, palette }: { variant: string; palette: (typeof PALETTES)[string] }) {
  if (variant === "robo") {
    return (
      <g>
        <rect x="24" y="30" width="72" height="74" rx="24" fill={palette.body} />
        <rect x="24" y="30" width="72" height="74" rx="24" fill="none" stroke={palette.bodyDark} strokeWidth="3" />
        <rect x="40" y="78" width="40" height="20" rx="9" fill={palette.belly} />
        <path d="M58 80 l6 0 -3 6 5 0 -8 10 2 -8 -4 0 z" fill={palette.accent} />
        <rect x="14" y="56" width="10" height="20" rx="5" fill={palette.bodyDark} />
        <rect x="96" y="56" width="10" height="20" rx="5" fill={palette.bodyDark} />
        <rect x="58" y="12" width="4" height="18" rx="2" fill={palette.bodyDark} />
        <circle cx="60" cy="10" r="6" fill={palette.accent} />
      </g>
    );
  }
  if (variant === "polvo") {
    return (
      <g>
        <path d="M26 84 C18 98 24 112 33 112 C40 112 38 100 40 90 Z" fill={palette.bodyDark} />
        <path d="M44 90 C40 106 46 116 54 115 C60 113 54 102 55 92 Z" fill={palette.body} />
        <path d="M65 92 C66 106 72 116 79 113 C85 110 76 100 76 90 Z" fill={palette.bodyDark} />
        <path d="M80 88 C84 102 92 110 98 106 C103 101 92 94 90 82 Z" fill={palette.body} />
        <ellipse cx="60" cy="60" rx="39" ry="35" fill={palette.body} />
        <ellipse cx="60" cy="60" rx="39" ry="35" fill="none" stroke={palette.bodyDark} strokeWidth="3" />
        <ellipse cx="60" cy="72" rx="22" ry="14" fill={palette.belly} opacity="0.75" />
      </g>
    );
  }
  return (
    <g>
      <path
        d="M60 28 C83 28 99 47 99 70 C99 94 82 108 60 108 C38 108 21 94 21 70 C21 47 37 28 60 28 Z"
        fill={palette.body}
      />
      <path
        d="M60 28 C83 28 99 47 99 70 C99 94 82 108 60 108 C38 108 21 94 21 70 C21 47 37 28 60 28 Z"
        fill="none"
        stroke={palette.bodyDark}
        strokeWidth="3"
      />
      <ellipse cx="60" cy="86" rx="24" ry="18" fill={palette.belly} />
      <ellipse cx="46" cy="108" rx="10" ry="6" fill={palette.bodyDark} />
      <ellipse cx="74" cy="108" rx="10" ry="6" fill={palette.bodyDark} />
    </g>
  );
}

function VariantBack({ variant, palette }: { variant: string; palette: (typeof PALETTES)[string] }) {
  if (variant === "dino") {
    return (
      <g>
        <path d="M92 88 C110 90 118 78 113 64 C116 84 105 96 90 98 Z" fill={palette.bodyDark} />
        <path d="M40 40 L45 20 L56 33 Z" fill={palette.bodyDark} />
        <path d="M54 31 L62 12 L71 31 Z" fill={palette.bodyDark} />
        <path d="M70 31 L81 16 L87 35 Z" fill={palette.bodyDark} />
      </g>
    );
  }
  if (variant === "gato") {
    return (
      <g>
        <path d="M94 92 C112 92 116 72 105 64 C114 76 106 86 93 85 Z" fill={palette.bodyDark} />
        <path d="M29 46 L33 14 L57 32 Z" fill={palette.body} />
        <path d="M91 46 L87 14 L63 32 Z" fill={palette.body} />
        <path d="M35 40 L37 24 L48 33 Z" fill="#FF8FA3" />
        <path d="M85 40 L83 24 L72 33 Z" fill="#FF8FA3" />
      </g>
    );
  }
  if (variant === "coelho") {
    return (
      <g>
        <ellipse cx="46" cy="20" rx="9.5" ry="23" fill={palette.body} transform="rotate(-11 46 20)" />
        <ellipse cx="74" cy="20" rx="9.5" ry="23" fill={palette.body} transform="rotate(11 74 20)" />
        <ellipse cx="46" cy="22" rx="4.6" ry="15" fill={palette.belly} transform="rotate(-11 46 22)" />
        <ellipse cx="74" cy="22" rx="4.6" ry="15" fill={palette.belly} transform="rotate(11 74 22)" />
        <circle cx="98" cy="94" r="9" fill={palette.belly} />
      </g>
    );
  }
  if (variant === "unicornio") {
    return (
      <g>
        <path d="M94 86 C110 92 112 108 100 112 C110 104 104 92 90 92 Z" fill="#FF8FC0" />
        <circle cx="34" cy="34" r="10" fill="#FF8FC0" />
        <circle cx="26" cy="48" r="9" fill="#A78BFA" />
        <circle cx="86" cy="34" r="10" fill="#5BC8F5" />
        <circle cx="94" cy="48" r="8" fill="#FFD166" />
        <path d="M53 34 L60 2 L67 34 Z" fill="#FFD166" stroke="#E0A417" strokeWidth="2" strokeLinejoin="round" />
      </g>
    );
  }
  return null;
}

function VariantFront({ variant, palette }: { variant: string; palette: (typeof PALETTES)[string] }) {
  if (variant === "dino") {
    return (
      <g fill={palette.belly} opacity="0.85">
        <ellipse cx="60" cy="46" rx="14" ry="5" />
        <ellipse cx="60" cy="56" rx="18" ry="5.5" />
      </g>
    );
  }
  if (variant === "gato") {
    return (
      <g stroke={palette.bodyDark} strokeWidth="2.2" strokeLinecap="round" opacity="0.65">
        <path d="M32 74 L14 70" />
        <path d="M32 79 L14 82" />
        <path d="M88 74 L106 70" />
        <path d="M88 79 L106 82" />
      </g>
    );
  }
  return null;
}
