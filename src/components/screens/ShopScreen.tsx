"use client";

import Creature, { type CreatureLook } from "../Creature";
import { IconStar } from "../ui";
import { lookFrom } from "@/lib/client";
import { SHOP_ITEMS, type ItemType, type ShopItem } from "@/lib/game";
import type { OwnedItemDto, StateDto } from "@/lib/types";

interface Props {
  state: StateDto;
  onAction: (action: "buy" | "equip" | "unequip", itemId: string) => void | Promise<void>;
}

const GROUPS: { title: string; hint: string; types: ItemType[] }[] = [
  { title: "Cores", hint: "Pinte seu personagem do seu jeito", types: ["palette"] },
  { title: "Chapéus", hint: "Estilo para a cabeça", types: ["hat"] },
  { title: "Poderes e extras", hint: "Capas, brilhos e amiguinhos", types: ["cape", "aura", "glasses", "pet"] },
];

export default function ShopScreen({ state, onAction }: Props) {
  const look = lookFrom(state, 3);
  const owned = new Map(state.ownedItems.map((item) => [item.itemId, item] as const));
  const items = SHOP_ITEMS.map((item) => ({ item, owned: owned.get(item.id) ?? null }));

  return (
    <div className="space-y-4">
      <section className="rise card relative overflow-hidden p-4">
        <div
          className="pointer-events-none absolute -top-12 -right-8 h-40 w-40 rounded-full opacity-30"
          style={{ background: "radial-gradient(circle, #FFC93D, transparent 70%)" }}
        />
        <div className="relative flex items-center gap-3">
          <div className="h-20 w-20 shrink-0">
            <Creature look={look} mood="excited" className="h-full w-full" />
          </div>
          <div>
            <p className="text-[11px] font-extrabold tracking-wide text-ink-soft uppercase">Minhas estrelas</p>
            <p className="flex items-center gap-1 font-display text-4xl leading-none font-extrabold text-ink">
              <IconStar className="h-7 w-7 text-sunny" />
              {state.stars}
            </p>
            <p className="text-xs font-semibold text-ink-soft">
              Você já ganhou {state.starsEarned} e usou {state.starsSpent}. Cada 5 XP viram 1 estrela!
            </p>
          </div>
        </div>
      </section>

      {GROUPS.map((group, groupIndex) => (
        <section key={group.title} className="rise" style={{ animationDelay: `${60 + groupIndex * 60}ms` }}>
          <div className="mb-2 px-1">
            <h2 className="font-display text-lg font-extrabold tracking-wide text-ink uppercase">{group.title}</h2>
            <p className="text-xs font-semibold text-ink-soft">{group.hint}</p>
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {items
              .filter(({ item }) => group.types.includes(item.type))
              .map(({ item, owned: ownedItem }) => (
                <ItemCard key={item.id} item={item} ownedItem={ownedItem} look={look} stars={state.stars} current={state} onAction={onAction} />
              ))}
          </ul>
        </section>
      ))}

      <p className="px-1 text-center text-[11px] font-semibold text-ink-soft">
        Compre com as estrelas que você ganha completando tarefas e metas. Os itens ficam para sempre no seu perfil.
      </p>
    </div>
  );
}

function ItemCard({
  item,
  ownedItem,
  look,
  stars,
  current,
  onAction,
}: {
  item: ShopItem;
  ownedItem: OwnedItemDto | null;
  look: CreatureLook;
  stars: number;
  current: StateDto;
  onAction: (action: "buy" | "equip" | "unequip", itemId: string) => void | Promise<void>;
}) {
  const isOwned = Boolean(ownedItem);
  const preview: CreatureLook =
    item.type === "palette" ? { ...look, paletteId: item.value } : { ...look, [item.type]: item.value };
  const inUse =
    item.type === "palette" ? current.profile.paletteId === item.value : Boolean(ownedItem?.equipped);
  const affordable = stars >= item.price;

  return (
    <li
      className={`card flex flex-col items-center gap-2 p-3 ${inUse ? "!border-[rgba(79,209,139,0.6)] bg-[#F3FCF7]" : ""}`}
    >
      <span className={`h-16 w-16 ${isOwned ? "" : "opacity-90"}`}>
        <Creature look={preview} animated={false} mood="happy" className="h-full w-full" />
      </span>
      <span className="text-center font-display text-sm leading-tight font-extrabold text-ink">{item.name}</span>
      <span className="text-center text-[11px] leading-tight font-semibold text-ink-soft">{item.description}</span>

      {isOwned ? (
        inUse ? (
          <button type="button" onClick={() => onAction("unequip", item.id)} aria-label={`Remover ${item.name}`}
            className="press w-full rounded-2xl bg-mint/20 py-2 text-center font-display text-sm font-extrabold text-[#1f7a52]">
            Em uso · Tirar
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onAction("equip", item.id)}
            className="press w-full rounded-2xl bg-sky py-2 font-display text-sm font-extrabold text-white sticker"
          >
            Usar
          </button>
        )
      ) : (
        <button
          type="button"
          disabled={!affordable}
          onClick={() => onAction("buy", item.id)}
          className={`press flex w-full items-center justify-center gap-1 rounded-2xl py-2 font-display text-sm font-extrabold sticker disabled:opacity-50 ${
            affordable ? "bg-sunny text-ink" : "bg-[rgba(46,42,74,0.12)] text-ink-soft"
          }`}
        >
          {affordable ? (
            <>
              <IconStar className="h-4 w-4" /> {item.price}
            </>
          ) : (
            <>faltam {item.price - stars}</>
          )}
        </button>
      )}
    </li>
  );
}
