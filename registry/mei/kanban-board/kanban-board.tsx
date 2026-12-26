"use client";

import { GripVertical, Plus } from "lucide-react";
import { animate, AnimatePresence, motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { card as surface, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Avatar } from "@/registry/mei/avatar/avatar";
import { Glide } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: cards that swing while you carry them.
 * lanes: every column has a color of its own.
 * gooey: a liquid slot shows where the card will land.
 * compact: cards of one line.
 * glass: see-through columns and cards.
 */
export type KanbanBoardVariant = "default" | "lanes" | "gooey" | "compact" | "glass";
export type KanbanColumn = {
  id: string;
  title: string;
  /** Any CSS color for its dot, and for the whole column with the variant lanes. */
  color?: string;
  /** More cards than this turn its count red. */
  limit?: number;
};
export type KanbanCard = {
  id: string;
  /** The id of the column it is in. */
  column: string;
  title: string;
  note?: string;
  tags?: string[];
  /** Such as Tomorrow. */
  due?: string;
  people?: { name: string; src?: string }[];
};

export type KanbanBoardProps = {
  columns: KanbanColumn[];
  /** Every card, in the order they stand in their columns. */
  cards: KanbanCard[];
  /** A card was dropped somewhere else: all cards in their new order, and the one that moved. */
  onChange: (cards: KanbanCard[], moved: KanbanCard) => void;
  /** A card was pressed. */
  onSelect?: (card: KanbanCard) => void;
  /** Shows a button for a new card in every column. */
  onAdd?: (column: string) => void;
  /** Draws what is in a card your own way. */
  renderCard?: (card: KanbanCard) => React.ReactNode;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the cards and their letters are. */
  size?: Size;
  variant?: KanbanBoardVariant;
  /** Any CSS color for the slot a card will land in. */
  color?: string;
  className?: string;
};

type Place = { id: string; column: string; index: number };
/** All cards, with one of them put at a place in a column. */
export function moveCard(cards: KanbanCard[], { id, column, index }: Place) {
  const moved = cards.find((card) => card.id === id);
  if (!moved) return cards;
  const rest = cards.filter((card) => card.id !== id);
  const own = rest.filter((card) => card.column === column);
  const next = own[index];
  const at = next ? rest.indexOf(next) : own.length ? rest.indexOf(own.at(-1)!) + 1 : rest.length;
  return rest.toSpliced(at, 0, { ...moved, column });
}

function Inside({ card, compact }: { card: KanbanCard; compact: boolean }) {
  return (
    <>
      <p className={cn("font-medium text-pretty", compact && "truncate")}>{card.title}</p>
      {!compact && card.note && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{card.note}</p>}
      {!compact && !!(card.tags?.length || card.due || card.people?.length) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {card.tags?.map((tag) => <span key={tag} className="rounded-full bg-foreground/8 px-2 leading-5">{tag}</span>)}
          {card.due && <span className="whitespace-nowrap">{card.due}</span>}
          {!!card.people?.length && <span className="ml-auto flex -space-x-1.5">{card.people.map((person) => <Avatar key={person.name} {...person} className="size-5 text-[calc(var(--text-xs)-3px)] ring-2 ring-card" />)}</span>}
        </div>
      )}
    </>
  );
}

/** Cards in columns, to carry from one to the other. With the keyboard, Space picks a card up and the arrow keys move it. */
export function KanbanBoard({ columns, cards, onChange, onSelect, onAdd, renderCard, label = "Board", variant = "default", size, color, className }: KanbanBoardProps) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const press = useRef<{ card: KanbanCard; x: number; y: number; left: number; top: number; width: number; height: number; pointer: number } | null>(null);
  const [place, setPlace] = useState<Place>();
  const [carried, setCarried] = useState<{ card: KanbanCard; width: number }>();
  const [said, setSaid] = useState("");
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const swing = useSpring(useTransform(useVelocity(x), [-1200, 1200], [-9, 9]), { stiffness: 320, damping: 18 });
  const compact = variant === "compact";
  const gooey = variant === "gooey";
  const move = reduce ? still : spring;
  const shown = place ? moveCard(cards, place) : cards;
  const spot = (column: string, index: number) => `${columns.find(({ id }) => id === column)?.title}, place ${index + 1}`;

  // a card that goes to another column is a new element there, which has to get the focus back
  const byKey = !!place && !carried;
  useEffect(() => {
    if (byKey) box.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(place.id)}"]`)?.focus();
  }, [byKey, place]);

  const settle = (to: Place | undefined) => {
    setPlace(undefined);
    if (!to) return;
    const next = moveCard(cards, to);
    if (next.some((card, i) => card.id !== cards[i].id || card.column !== cards[i].column)) onChange(next, next.find((card) => card.id === to.id)!);
  };

  const carry = (e: React.PointerEvent) => {
    const from = press.current;
    if (!from || from.pointer !== e.pointerId) return;
    if (!carried) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 5) return;
      box.current!.setPointerCapture(e.pointerId);
      setCarried({ card: from.card, width: from.width });
      x.jump(from.left);
      y.jump(from.top);
    }
    x.set(from.left + e.clientX - from.x);
    y.set(from.top + e.clientY - from.y);
    const middle = y.get() + from.height / 2;
    const across = x.get() + from.width / 2;
    const all = [...box.current!.querySelectorAll<HTMLElement>("[data-column]")];
    const far = (el: HTMLElement) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return Math.max(left - across, across - right, 0) + Math.max(top - middle, middle - bottom, 0);
    };
    const column = all.toSorted((a, b) => far(a) - far(b))[0];
    if (!column) return;
    const index = [...column.querySelectorAll<HTMLElement>("[data-card]")].filter((el) => {
      const { top, height } = el.getBoundingClientRect();
      return el.dataset.card !== from.card.id && top + height / 2 < middle;
    }).length;
    const next = { id: from.card.id, column: column.dataset.column!, index };
    if (place?.column !== next.column || place.index !== next.index) setPlace(next);
  };
  const drop = async (keep: boolean) => {
    const from = press.current;
    press.current = null;
    if (!from || !carried) return;
    const to = keep ? place : undefined;
    if (!keep) setPlace(undefined);
    const slot = box.current?.querySelector(`[data-card="${CSS.escape(from.card.id)}"]`)?.getBoundingClientRect();
    if (slot && keep && !reduce) await Promise.all([animate(x, slot.left, spring), animate(y, slot.top, spring)]);
    settle(to);
    setCarried(undefined);
  };
  // the page can take the pointer away, and Escape puts the card back
  const dropped = useRef(drop);
  useEffect(() => {
    dropped.current = drop;
  });
  useEffect(() => {
    if (!carried) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && dropped.current(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [carried]);

  const look = cn("relative w-full rounded-xl text-left", compact ? "px-3 py-2" : "p-3", variant === "glass" ? "border border-foreground/12 bg-card/70 backdrop-blur-md" : cn(surface, "shadow-xs"));
  const style = { ...tint(color), ...sized(size) };
  return (
    <div
      ref={box}
      role="group"
      aria-label={label}
      onPointerMove={carry}
      onPointerUp={() => {
        if (press.current && !carried) onSelect?.(press.current.card);
        drop(true);
      }}
      onPointerCancel={() => drop(false)}
      style={style}
      className={cn("flex w-full min-w-0 items-start gap-3 overflow-x-auto pb-1 text-sm", thinScroll, className)}
    >
      {columns.map((column) => {
        const own = shown.filter((card) => card.column === column.id);
        const over = column.limit !== undefined && own.length > column.limit;
        return (
          <section
            key={column.id}
            data-column={column.id}
            aria-label={column.title}
            style={{ "--lane": column.color ?? "var(--muted-foreground)" } as React.CSSProperties}
            className={cn("flex max-h-full min-w-50 flex-1 flex-col rounded-2xl p-2 transition-colors duration-200", variant === "glass" ? glass : variant === "lanes" ? "bg-[color-mix(in_oklab,var(--lane)_16%,var(--background))]" : "bg-foreground/5", place?.column === column.id && "ring-1 ring-(--tint,color-mix(in_oklab,var(--foreground)_30%,transparent))")}
          >
            <header className="flex h-8 shrink-0 items-center gap-2 px-1.5">
              <span aria-hidden className="size-2 rounded-full bg-(--lane)" />
              <h3 className="truncate font-medium">{column.title}</h3>
              <span className={cn("grid overflow-hidden rounded-full px-1.5 text-xs leading-5 tabular-nums", over ? "bg-red-600 text-white" : "bg-foreground/8 text-muted-foreground")}>
                <AnimatePresence initial={false}><motion.span key={own.length} initial={reduce ? false : { y: "100%" }} animate={{ y: 0 }} exit={{ y: "-100%", transition: { duration: reduce ? 0 : 0.14 } }} transition={move} className="col-start-1 row-start-1">{own.length}{column.limit !== undefined && `/${column.limit}`}</motion.span></AnimatePresence>
              </span>
              {onAdd && <button type="button" aria-label={`Add a card to ${column.title}`} onClick={() => onAdd(column.id)} className={cn(iconButton, "ml-auto")}><Plus /></button>}
            </header>
            <ul className={cn("relative mt-1 flex min-h-16 flex-1 flex-col gap-2 overflow-x-clip overflow-y-auto", thinScroll)}>
              {gooey && <Glide on={place?.column === column.id ? place.id : null} axis="y" gooey={!reduce} className="rounded-xl bg-[color-mix(in_oklab,var(--tint,var(--foreground))_30%,var(--card))]" />}
              {own.map((card, i) => {
                const ghost = carried?.card.id === card.id;
                const lifted = place?.id === card.id && !carried;
                return (
                  <motion.li
                    key={card.id}
                    data-card={card.id}
                    data-glide={card.id}
                    layout={reduce ? false : "position"}
                    transition={move}
                    tabIndex={0}
                    aria-roledescription="movable card"
                    aria-label={`${card.title}${card.note ? `, ${card.note}` : ""}`}
                    onPointerDown={(e) => {
                      // on a touch screen the grip carries, so the rest still scrolls
                      if (e.button || carried || (e.target as Element).closest("a, button, input") || (e.pointerType !== "mouse" && !(e.target as Element).closest("[data-grip]"))) return;
                      const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
                      press.current = { card, x: e.clientX, y: e.clientY, left, top, width, height, pointer: e.pointerId };
                    }}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (!lifted) {
                        if (e.key === "Enter") onSelect?.(card);
                        if (e.key !== " ") return;
                        e.preventDefault();
                        setPlace({ id: card.id, column: column.id, index: i });
                        setSaid(`${card.title} picked up. ${spot(column.id, i)}. Arrow keys move it, Space drops it, Escape puts it back.`);
                        return;
                      }
                      if (e.key === " " || e.key === "Enter") {
                        settle(place);
                        setSaid(`${card.title} dropped. ${spot(column.id, i)}.`);
                      } else if (e.key === "Escape") {
                        setPlace(undefined);
                        setSaid(`${card.title} put back.`);
                      } else {
                        const c = columns.indexOf(column) + ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0);
                        const down = { ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0;
                        if (!e.key.startsWith("Arrow") || !columns[c]) return;
                        const most = shown.filter((one) => one.column === columns[c].id && one.id !== card.id).length;
                        const next = { id: card.id, column: columns[c].id, index: Math.min(most, Math.max(0, i + down)) };
                        setPlace(next);
                        setSaid(spot(next.column, next.index));
                      }
                      e.preventDefault();
                    }}
                    className={cn("group/card shrink-0 cursor-grab rounded-xl select-none", focusRing, "focus-visible:ring-inset")}
                  >
                    <motion.div initial={false} animate={{ scale: lifted && !reduce ? 1.03 : 1, rotate: lifted && !reduce ? 1.5 : 0 }} transition={move} className={cn(look, ghost && (gooey ? "opacity-0" : "border-dashed border-(--tint,color-mix(in_oklab,var(--foreground)_40%,transparent)) bg-[color-mix(in_oklab,var(--tint,var(--foreground))_9%,transparent)] shadow-none *:invisible"), lifted && "border-(--tint,var(--foreground)) shadow-lg")}>
                      {renderCard?.(card) ?? <Inside card={card} compact={compact} />}
                      <span aria-hidden data-grip="" className="absolute top-1.5 right-1 hidden touch-none p-1.5 text-muted-foreground pointer-coarse:block"><GripVertical className="size-4" /></span>
                    </motion.div>
                  </motion.li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {carried && createPortal(
        <motion.div aria-hidden style={{ ...style, x, y, width: carried.width, rotate: reduce ? 0 : swing }} className="pointer-events-none fixed top-0 left-0 z-50 text-sm text-foreground">
          <motion.div initial={{ scale: 1 }} animate={{ scale: reduce ? 1 : 1.04 }} transition={move} className={cn(look, "shadow-2xl shadow-black/30")}>{renderCard?.(carried.card) ?? <Inside card={carried.card} compact={compact} />}</motion.div>
        </motion.div>,
        document.body,
      )}
      <span role="status" className="sr-only">{said}</span>
    </div>
  );
}
