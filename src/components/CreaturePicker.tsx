"use client";

import { Check } from "lucide-react";
import { CREATURES } from "@/lib/game";
import { Portrait } from "./Brand";

export default function CreaturePicker({ value, onChange, compact = false }: {
  value: string; onChange: (id: string) => void; compact?: boolean;
}) {
  return (
    <div role="group" aria-label="Personagem" className={`friends ${compact ? "compact-friends" : ""}`}>
      {CREATURES.map(creature => (
        <button
          key={creature.id} type="button" className={`friend friend-${creature.id}`}
          aria-pressed={creature.id === value} onClick={() => onChange(creature.id)}
        >
          <Portrait id={creature.id} />
          <span className="friend-name">{creature.name}</span>
          {creature.id === value && <span className="friend-check" aria-hidden="true"><Check strokeWidth={4} size={15}/></span>}
        </button>
      ))}
    </div>
  );
}
