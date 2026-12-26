"use client";

import { GripVertical, Scaling, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";
import { blob, card, glass, iconButton, spring, still } from "@/registry/mei/app-look/app-look";
import { useWidth } from "@/registry/mei/fit-width/use-width";
import { follow } from "@/registry/mei/follow/follow";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: tiles with room between them.
 * dense: tiles in one frame, with lines between them.
 * bento: round tiles in soft colors.
 * gooey: tiles that pull at each other while they move.
 * glass: see-through tiles.
 */
export type DashboardGridVariant = "default" | "dense" | "bento" | "gooey" | "glass";
export type DashboardTile = {
  id: string;
  title: string;
  icon?: React.ReactNode;
  /** How many columns it takes. */
  width: number;
  /** How many rows it takes. */
  height: number;
  content: React.ReactNode;
};

export type DashboardGridProps = {
  /** In their order. Tiles fill the gaps by themselves. */
  tiles: DashboardTile[];
  /** Lets people move and resize tiles, and gets all of them in their new order and sizes. */
  onChange?: (tiles: DashboardTile[]) => void;
  /** Lets people take a tile away. */
  onRemove?: (id: string) => void;
  /** How many columns there are. Narrow places get fewer. */
  columns?: number;
  /** How high one row is, in pixels. */
  rowHeight?: number;
  /** The most rows a tile can take. */
  maxHeight?: number;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the letters, the rows and the gaps are. */
  size?: Size;
  variant?: DashboardGridVariant;
  /** Any CSS color for what is picked up, and for soft tiles. */
  color?: string;
  className?: string;
};

const soft = ["#F59E0B", "#0EA5E9", "#10B981", "#EC4899", "#8B5CF6", "#EF4444"];
/** The tiles with one put where another one is. */
export function placeTile(tiles: DashboardTile[], id: string, over: string) {
  const [from, to] = [tiles.findIndex((tile) => tile.id === id), tiles.findIndex((tile) => tile.id === over)];
  if (from < 0 || to < 0 || from === to) return tiles;
  return tiles.toSpliced(from, 1).toSpliced(to, 0, tiles[from]);
}

/** Tiles to arrange: pull them to a new place, or their corner to a new size. */
export function DashboardGrid({ tiles, onChange, onRemove, columns = 4, rowHeight = 112, maxHeight = 4, label = "Dashboard", variant = "default", size = "md", color, className }: DashboardGridProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [list, width] = useWidth<HTMLUListElement>();
  const [draft, setDraft] = useState<DashboardTile[] | null>(null);
  const [held, setHeld] = useState<{ id: string; x: number; y: number; sizing?: boolean } | null>(null);
  const [said, setSaid] = useState("");
  const gooey = variant === "gooey";
  const dense = variant === "dense";
  const gap = dense ? 1 : 12 * scaleOf[size];
  const row = rowHeight * scaleOf[size];
  // before it is measured it has all its columns, which is right for most screens
  const fits = width ? Math.max(1, Math.min(columns, width < 420 ? 2 : width < 640 ? 3 : columns)) : columns;
  const shown = draft ?? tiles;
  const move = reduce ? still : { ...spring, stiffness: 330, damping: 30 };
  const clamp = (tile: DashboardTile, w: number, h: number) => ({ ...tile, width: Math.min(fits, Math.max(1, w)), height: Math.min(maxHeight, Math.max(1, h)) });
  const finish = (next: DashboardTile[] | null) => {
    setHeld(null);
    setDraft(null);
    if (next && next !== tiles) onChange?.(next);
  };

  const grab = (e: React.PointerEvent, tile: DashboardTile) => {
    if (e.button || !onChange) return;
    const item = e.currentTarget.closest("li")!;
    const box = item.parentElement!;
    const [left, top] = [item.offsetLeft, item.offsetTop];
    let next = tiles;
    let last = 0;
    follow(
      e,
      (dx, dy, at) => {
        // it may have a new place already, and still has to stay under the pointer
        const stay = () => setHeld({ id: tile.id, x: dx + left - item.offsetLeft, y: dy + top - item.offsetTop });
        stay();
        // the others need a moment to get out of the way, or two would trade places forever
        if (at.timeStamp - last < 180) return;
        const under = [...box.querySelectorAll<HTMLElement>("[data-tile]")].find((el) => {
          if (el.dataset.tile === tile.id) return false;
          const { left, top, width: w, height: h } = el.getBoundingClientRect();
          return Math.abs(at.clientX - left - w / 2) < w * 0.35 && Math.abs(at.clientY - top - h / 2) < h * 0.35;
        });
        if (!under) return;
        last = at.timeStamp;
        next = placeTile(next, tile.id, under.dataset.tile!);
        flushSync(() => setDraft(next));
        stay();
      },
      (kept) => finish(kept ? next : null),
    );
  };
  const pull = (e: React.PointerEvent, tile: DashboardTile) => {
    if (e.button || !onChange) return;
    e.stopPropagation();
    const cell = (e.currentTarget.closest("ul")!.clientWidth + gap) / fits;
    let next = tiles;
    follow(
      e,
      (dx, dy) => {
        next = tiles.map((one) => (one.id === tile.id ? clamp(one, Math.min(tile.width, fits) + Math.round(dx / cell), tile.height + Math.round(dy / (row + gap))) : one));
        setHeld({ id: tile.id, x: 0, y: 0, sizing: true });
        setDraft(next);
      },
      (kept, moved) => finish(kept && moved ? next : null),
    );
  };
  const keys = (e: React.KeyboardEvent, tile: DashboardTile) => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
    if (!onChange || (!dx && !dy)) return;
    e.preventDefault();
    if (e.shiftKey) {
      const next = clamp(tile, Math.min(tile.width, fits) + dx, tile.height + dy);
      setSaid(`${tile.title} is ${next.width} wide and ${next.height} high`);
      return onChange(tiles.map((one) => (one.id === tile.id ? next : one)));
    }
    const at = tiles.indexOf(tile);
    const other = tiles[at + (dx || dy)];
    if (!other) return;
    setSaid(`${tile.title} is number ${at + (dx || dy) + 1} of ${tiles.length}`);
    onChange(placeTile(tiles, tile.id, other.id));
  };

  return (
    <div role="group" aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("w-full min-w-0 text-sm", dense && ["rounded-2xl border border-border bg-card", !held && "overflow-hidden"], className)}>
      {gooey && !reduce && <Goo id={id} blur={8} />}
      <ul ref={list} style={{ gridTemplateColumns: `repeat(${fits}, minmax(0, 1fr))`, gridAutoRows: row, gap }} className="relative grid grid-flow-dense">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((tile, i) => {
            const up = held?.id === tile.id;
            const carried = up && !held.sizing;
            const [w, h] = [Math.min(fits, tile.width), tile.height];
            return (
              <motion.li
                key={tile.id}
                data-tile={tile.id}
                layout={!reduce && !carried}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.8, transition: { duration: reduce ? 0 : 0.15 } }}
                transition={move}
                // borderRadius last: Motion writes it there in the browser, and React compares the order with the server's
                style={{ gridColumn: `span ${w}`, gridRow: `span ${h}`, "--soft": color ? "var(--tint)" : soft[tiles.findIndex((one) => one.id === tile.id) % soft.length], borderRadius: dense ? 0 : variant === "bento" ? 26 : 16 } as unknown as React.CSSProperties}
                className={cn("group/tile relative min-w-0", up && "z-20")}
              >
                {/* where it will land */}
                {carried && <span aria-hidden className="absolute inset-0 rounded-[inherit] border-2 border-dashed border-(--tint,var(--foreground)) opacity-40" />}
                {gooey && !reduce && <motion.span aria-hidden initial={false} animate={{ scale: carried ? 1 : 0 }} transition={spring} style={{ filter: `url(#${id})` }} className="pointer-events-none absolute -inset-6"><span className={cn("absolute inset-9 rounded-3xl", blob)} /><span style={{ transform: `translate(${(held?.x ?? 0) * 0.6}px, ${(held?.y ?? 0) * 0.6}px)` }} className={cn("absolute inset-14 rounded-3xl", blob)} /></motion.span>}
                <motion.div layout={!reduce && !carried} transition={move} style={{ borderRadius: "inherit" }} className="absolute inset-0">
                  <div style={{ transform: carried ? `translate(${held.x}px, ${held.y}px) rotate(${reduce ? 0 : 1.2}deg)` : undefined, borderRadius: "inherit" }} className={cn("flex h-full flex-col overflow-hidden", carried ? "shadow-2xl shadow-black/40" : "transition-[box-shadow,transform] duration-200 motion-reduce:transition-none", variant === "glass" ? glass : dense ? "bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]" : variant === "bento" ? "bg-[color-mix(in_oklab,var(--soft)_20%,var(--card))] text-card-foreground" : card, up && held.sizing && "ring-2 ring-(--tint,var(--foreground))")}>
                    <motion.header layout={reduce || carried ? false : "position"} transition={move} className="flex h-10 shrink-0 items-center gap-2 pr-1.5 pl-3.5">
                      {tile.icon && <span aria-hidden className={cn("flex [&_svg]:size-4", variant === "bento" ? "text-[color-mix(in_oklab,var(--soft)_75%,var(--foreground))]" : "text-muted-foreground")}>{tile.icon}</span>}
                      <h3 className="mr-auto truncate font-medium">{tile.title}</h3>
                      {/* the title has all the room until somebody comes near */}
                      <span className="flex shrink-0 pointer-fine:not-group-focus-within/tile:not-group-hover/tile:sr-only">{onRemove && <button type="button" aria-label={`Remove ${tile.title}`} title="Remove" onClick={() => onRemove(tile.id)} className={iconButton}><X /></button>}
                      {onChange && <button type="button" aria-label={`Move ${tile.title}`} aria-describedby={`${id}keys`} title="Pull to move" onPointerDown={(e) => grab(e, tile)} onKeyDown={(e) => keys(e, tile)} className={cn(iconButton, "cursor-grab touch-none active:cursor-grabbing")}><GripVertical /></button>}</span>
                    </motion.header>
                    <motion.div layout={reduce || carried ? false : "position"} transition={move} className="min-h-0 flex-1 px-3.5 pb-3.5">{tile.content}</motion.div>
                  </div>
                  {onChange && <span aria-hidden data-corner="" onPointerDown={(e) => pull(e, tile)} className="absolute right-0 bottom-0 grid size-7 cursor-nwse-resize touch-none place-items-center text-muted-foreground opacity-0 transition-opacity group-hover/tile:opacity-100 pointer-coarse:opacity-100"><Scaling className="size-3.5 rotate-90" /></span>}
                </motion.div>
                <span className="sr-only">{`Number ${i + 1}, ${w} wide, ${h} high`}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      <span id={`${id}keys`} hidden>Arrow keys move it, with Shift they change its size</span>
      <span role="status" className="sr-only">{said}</span>
    </div>
  );
}
