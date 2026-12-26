"use client";

import { AnimatePresence, motion, useSpring } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Avatar, colorOf } from "@/registry/mei/avatar/avatar";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: arrows with a name.
 * bubble: faces that float along.
 * spotlight: arrows with a soft light around them.
 * gooey: drops that pull a tail behind them.
 * glass: arrows with see-through names.
 */
export type LiveCursorsVariant = "default" | "bubble" | "spotlight" | "gooey" | "glass";
export type LiveCursor = {
  id: string;
  name: string;
  /** From the left, 0 to 1. */
  x: number;
  /** From the top, 0 to 1. */
  y: number;
  /** Any CSS color. Without one, a name always gets the same color. */
  color?: string;
  /** What they say, in a bubble at their cursor. */
  message?: string;
  /** A picture of them, for the look bubble. */
  src?: string;
  /** They have not moved for a while, so they fade. */
  idle?: boolean;
};

export type LiveCursorsProps = {
  /** The others. Leave yourself out. */
  cursors: LiveCursor[];
  /** What they move over. */
  children: React.ReactNode;
  /** Your own pointer, 0 to 1 from the left and top, or null when it left. Send it to the others. */
  onMove?: (place: { x: number; y: number } | null) => void;
  /** Lets people press / and write at their pointer. It gets every letter, and an empty text when they are done. */
  onMessage?: (text: string) => void;
  /** The least time between two calls of onMove, in milliseconds. */
  every?: number;
  /** Shows the names. */
  names?: boolean;
  /** What the place is, read by screen readers. */
  label?: string;
  /** How big the cursors and letters are. */
  size?: Size;
  variant?: LiveCursorsVariant;
  /** Any CSS color for all cursors without their own. */
  color?: string;
  className?: string;
};

function Cursor({ cursor, variant, names, fallback }: { cursor: LiveCursor; variant: LiveCursorsVariant; names: boolean; fallback?: string }) {
  const id = useId();
  const reduce = useReducedMotion();
  const color = cursor.color ?? fallback ?? colorOf(cursor.name);
  // springs between the places that arrive, so ten a second already look smooth
  const feel = reduce ? { stiffness: 10000, damping: 200 } : { stiffness: 260, damping: 28, mass: 0.6 };
  const [x, y] = [useSpring(cursor.x * 100, feel), useSpring(cursor.y * 100, feel)];
  const [tailX, tailY] = [useSpring(cursor.x * 100, { stiffness: 90, damping: 15 }), useSpring(cursor.y * 100, { stiffness: 90, damping: 15 })];
  const [endX, endY] = [useSpring(cursor.x * 100, { stiffness: 50, damping: 13 }), useSpring(cursor.y * 100, { stiffness: 50, damping: 13 })];
  useEffect(() => {
    for (const value of [x, tailX, endX]) value.set(cursor.x * 100);
    for (const value of [y, tailY, endY]) value.set(cursor.y * 100);
  }, [cursor.x, cursor.y, x, y, tailX, tailY, endX, endY]);
  const gooey = variant === "gooey" && !reduce;
  const bubble = variant === "bubble";
  const at = (left: typeof x, top: typeof y) => ({ "--x": left, "--y": top, left: "calc(var(--x) * 1%)", top: "calc(var(--y) * 1%)" }) as unknown as React.CSSProperties;
  const ink = inkOn(color);
  // near an edge the words go to the other side, or they would be cut off
  const [left, up] = [cursor.x > 0.65, cursor.y > 0.8];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: cursor.idle ? 0.35 : 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.25 }} className="pointer-events-none absolute inset-0" style={{ "--own": color } as React.CSSProperties}>
      {variant === "spotlight" && <motion.span style={{ ...at(x, y), background: "radial-gradient(closest-side, color-mix(in oklab, var(--own) 38%, transparent), transparent)" }} className="absolute size-56 -translate-1/2 rounded-full" />}
      {gooey && (
        <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
          <Goo id={id} blur={4} />
          <motion.span style={at(endX, endY)} className="absolute size-2.5 -translate-1/2 rounded-full bg-(--own)" />
          <motion.span style={at(tailX, tailY)} className="absolute size-4 -translate-1/2 rounded-full bg-(--own)" />
          <motion.span style={at(x, y)} className="absolute size-5 -translate-1/2 rounded-full bg-(--own)" />
        </span>
      )}
      <motion.div style={at(x, y)} className="absolute">
        <motion.div initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} exit={{ scale: reduce ? 1 : 0 }} transition={reduce ? still : bouncy} className="origin-top-left">
          {bubble ? <Avatar name={cursor.name} src={cursor.src} className="-mt-4 -ml-4 size-8 shadow-lg ring-3 shadow-black/30 ring-(--own)" /> : !gooey && <svg aria-hidden viewBox="0 0 20 20" className="-mt-0.5 -ml-0.5 size-5 drop-shadow-md"><path d="M2 2l5.2 15.2 2.7-6.5 6.6-2.6z" fill="var(--own)" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" /></svg>}
          {(names || cursor.message) && (
            // borderRadius last: Motion writes it there in the browser, and React compares the order with the server's
            <motion.div layout={!reduce} transition={reduce ? still : spring} style={{ ...(variant !== "glass" && { background: color, color: ink }), borderRadius: 14 }} className={cn("absolute top-4 left-4 w-max max-w-56 px-2.5 py-1 text-xs font-medium shadow-md shadow-black/25", variant === "glass" && "border border-(--own) bg-card/60 text-foreground backdrop-blur-md", bubble && "top-3 left-4", gooey && "top-3 left-3", left && "right-full left-auto", up && "top-auto bottom-full")}>
              {names && <motion.p layout={reduce ? false : "position"} transition={reduce ? still : spring} className={cn("truncate", cursor.message && "text-xs opacity-75")}>{cursor.name}</motion.p>}
              {cursor.message && <motion.p layout={reduce ? false : "position"} transition={reduce ? still : spring} className="text-sm break-words whitespace-pre-wrap">{cursor.message}</motion.p>}
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/** The pointers of everyone who is here, moving over the same page. */
export function LiveCursors({ cursors, children, onMove, onMessage, every = 50, names = true, label = "Shared canvas", variant = "default", size, color, className }: LiveCursorsProps) {
  const reduce = useReducedMotion();
  const sent = useRef<{ timer?: ReturnType<typeof setTimeout>; next?: { x: number; y: number } }>({});
  const box = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 0.5, y: 0.5 });
  const [text, setText] = useState<string | null>(null);
  useEffect(() => { const now = sent.current; return () => clearTimeout(now.timer); }, []);

  const send = (place: { x: number; y: number } | null) => {
    const now = sent.current;
    if (now.timer && place) {
      now.next = place;
      return;
    }
    clearTimeout(now.timer);
    now.next = undefined;
    onMove?.(place);
    now.timer = setTimeout(() => {
      now.timer = undefined;
      // the last place always arrives, also when it came too early
      if (now.next) send(now.next);
    }, every);
  };
  const say = (next: string | null) => {
    setText(next);
    onMessage?.(next ?? "");
  };
  return (
    <div
      ref={box}
      role="group"
      aria-label={label}
      tabIndex={onMessage ? 0 : undefined}
      onPointerMove={(e) => {
        const area = e.currentTarget.getBoundingClientRect();
        const place = { x: Math.min(1, Math.max(0, (e.clientX - area.left) / area.width)), y: Math.min(1, Math.max(0, (e.clientY - area.top) / area.height)) };
        if (onMessage) setSpot(place);
        if (onMove) send(place);
      }}
      onPointerLeave={() => onMove && send(null)}
      onPointerEnter={(e) => { if (onMessage && document.activeElement === document.body) e.currentTarget.focus({ preventScroll: true }); }}
      onKeyDown={(e) => {
        if (e.key !== "/" || !onMessage || text !== null || (e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
        e.preventDefault();
        say("");
      }}
      style={{ ...tint(color), ...sized(size) }}
      className={cn("relative w-full min-w-0 overflow-hidden text-sm", onMessage && focusRing, className)}
    >
      {children}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20"><AnimatePresence>{cursors.map((cursor) => <Cursor key={cursor.id} cursor={cursor} variant={variant} names={names} fallback={color} />)}</AnimatePresence></div>
      <p role="status" className="sr-only">{cursors.length ? `Here now: ${cursors.map((cursor) => cursor.name).join(", ")}` : "Nobody else is here"}</p>
      <p aria-live="polite" className="sr-only">{cursors.filter((cursor) => cursor.message).map((cursor) => `${cursor.name}: ${cursor.message}`).join(". ")}</p>
      <AnimatePresence>
        {text !== null && (
          <motion.input
            key="say"
            autoFocus
            aria-label="Say something at your pointer"
            placeholder="Say something"
            value={text}
            maxLength={120}
            onChange={(e) => say(e.target.value)}
            onBlur={() => say(null)}
            onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); say(null); box.current?.focus({ preventScroll: true }); } }}
            initial={reduce ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, scale: reduce ? 1 : 0.8, transition: { duration: reduce ? 0 : 0.1 } }}
            transition={reduce ? still : bouncy}
            style={{ left: `min(${spot.x * 100}%, 100% - 13rem)`, top: `min(${spot.y * 100}%, 100% - 3rem)` }}
            className="absolute z-30 mt-3 ml-3 h-9 max-w-52 min-w-36 origin-top-left rounded-2xl rounded-tl-sm bg-(--tint,var(--foreground)) px-3 text-(--tint-ink,var(--background)) shadow-lg shadow-black/30 field-sizing-content outline-none placeholder:text-current/60 max-sm:text-base"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
