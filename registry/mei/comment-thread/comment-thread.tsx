"use client";

import { Check, MessageCirclePlus, RotateCcw, SendHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, blob, bouncy, boxOf, button, focusRing, glass, iconButton, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Avatar } from "@/registry/mei/avatar/avatar";
import { fieldBox } from "@/registry/mei/fields/fields";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: numbered pins that open a card.
 * sidebar: every thread in a list beside the picture.
 * bubble: pins with a face, which show their first words.
 * gooey: a card that swells out of its pin.
 * glass: see-through cards.
 */
export type CommentThreadVariant = "default" | "sidebar" | "bubble" | "gooey" | "glass";
export type ThreadComment = {
  id: string;
  author: string;
  text: string;
  /** In your own words, such as "2 hours ago". */
  when?: string;
  /** A picture of the author. */
  src?: string;
};
export type Thread = {
  id: string;
  /** From the left, 0 to 1. */
  x: number;
  /** From the top, 0 to 1. */
  y: number;
  comments: ThreadComment[];
  resolved?: boolean;
};

export type CommentThreadProps = {
  threads: Thread[];
  /** What is talked about, such as a picture. */
  children: React.ReactNode;
  value?: string | null;
  /** The id of the thread that is open. */
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  /** Lets people answer. */
  onReply?: (id: string, text: string) => void;
  /** Lets people press anywhere to start a thread there. */
  onAdd?: (place: { x: number; y: number }, text: string) => void;
  /** Lets people settle a thread, and open it again. */
  onResolve?: (id: string, resolved: boolean) => void;
  /** Shows the settled threads too. */
  showResolved?: boolean;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the pins, cards and letters are. */
  size?: Size;
  variant?: CommentThreadVariant;
  /** Any CSS color for the pins and buttons. */
  color?: string;
  className?: string;
};

function Writer({ label, onSend, autoFocus }: { label: string; onSend: (text: string) => void; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const send = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-1.5">
      <textarea aria-label={label} placeholder={label} autoFocus={autoFocus} rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} className={cn(fieldBox, "field-sizing-content h-auto max-h-28 min-h-8 resize-none py-1.5 leading-5", focusRing)} />
      <button type="submit" aria-label="Send" disabled={!text.trim()} className={cn("grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg transition active:scale-90 disabled:cursor-default disabled:opacity-40 [&_svg]:size-4", accent, focusRing)}><SendHorizontal /></button>
    </form>
  );
}

/** Comments that stay where they belong: on a spot of a picture, a page or a design. */
export function CommentThread({ threads, children, value, defaultValue = null, onValueChange, onReply, onAdd, onResolve, showResolved = false, label = "Comments", variant = "default", size, color, className }: CommentThreadProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const open = value === undefined ? own : value;
  const side = variant === "sidebar";
  const gooey = variant === "gooey";
  const move = reduce ? still : spring;
  const shown = threads.filter((thread) => showResolved || !thread.resolved || thread.id === open);
  const numbers = new Map(threads.map((thread, i) => [thread.id, i + 1]));

  const show = (next: string | null, back = false) => {
    setDraft(null);
    setOwn(next);
    onValueChange?.(next);
    if (back) document.getElementById(`${id}${open}`)?.focus();
  };
  const settle = (thread: Thread) => {
    onResolve?.(thread.id, !thread.resolved);
    if (!thread.resolved) show(null);
  };
  const talk = (thread: Thread) => (
    <>
      <ul className={cn("max-h-56 space-y-3 overflow-y-auto p-3", thinScroll)}>
        <AnimatePresence initial={false}>
          {thread.comments.map((comment) => (
            <motion.li key={comment.id} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={move} className="flex gap-2.5">
              <Avatar name={comment.author} src={comment.src} className="size-7" />
              <div className="min-w-0 flex-1"><p className="flex items-baseline gap-2"><b className="truncate font-medium">{comment.author}</b>{comment.when && <span className="shrink-0 text-xs text-muted-foreground">{comment.when}</span>}</p><p className="break-words whitespace-pre-wrap">{comment.text}</p></div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {(onReply || onResolve) && <div className="space-y-2 border-t border-border p-2.5">{onReply && !thread.resolved && <Writer label="Reply" onSend={(text) => onReply(thread.id, text)} />}{side && onResolve && <button type="button" onClick={() => settle(thread)} className={cn(button, quiet, "h-8 w-full")}>{thread.resolved ? <RotateCcw aria-hidden /> : <Check aria-hidden />}{thread.resolved ? "Open again" : "Settle"}</button>}</div>}
    </>
  );
  // beside the spot, and never out of the picture
  const beside = ({ x, y }: { x: number; y: number }): React.CSSProperties => ({ left: `clamp(0.5rem, calc(${x * 100}% - 7.5rem), calc(100% - 18.5rem))`, ...(y > 0.5 ? { bottom: `calc(${(1 - y) * 100}% + 1.6rem)` } : { top: `calc(${y * 100}% + 1.6rem)` }), transformOrigin: `50% ${y > 0.5 ? "100%" : "0%"}` });
  const cardOf = (key: string, spot: { x: number; y: number }, name: string, content: React.ReactNode, close: () => void) => (
    <motion.div
      key={key}
      role="dialog"
      aria-label={name}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } }}
      initial={reduce || gooey ? { opacity: reduce ? 0 : 1 } : { opacity: 0, scale: 0.7, y: spot.y > 0.5 ? 12 : -12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.9, transition: { duration: reduce ? 0 : 0.12 } }}
      transition={move}
      style={beside(spot)}
      className={cn("absolute z-20 w-72 max-w-[calc(100%-1rem)] rounded-2xl text-popover-foreground", !gooey && (variant === "glass" ? cn(glass, "bg-popover/75") : "border border-border bg-popover shadow-2xl shadow-black/40"))}
    >
      {gooey && (
        <span aria-hidden className="absolute -inset-8 drop-shadow-xl" style={reduce ? undefined : { filter: `url(#${id})` }}>
          <motion.span initial={reduce ? false : { scaleX: 0.1, scaleY: 0.1 }} animate={{ scaleX: 1, scaleY: 1 }} transition={reduce ? still : { ...bouncy, stiffness: 240, damping: 17 }} style={{ transformOrigin: `50% ${spot.y > 0.5 ? "100%" : "0%"}` }} className={cn("absolute inset-8 rounded-2xl", blob)} />
          <span className={cn("absolute left-1/2 -ml-3 size-6 rounded-full", blob, spot.y > 0.5 ? "bottom-5" : "top-5")} />
        </span>
      )}
      <div className="relative">{content}</div>
    </motion.div>
  );
  const current = !side && shown.find((thread) => thread.id === open);
  const start = (x: number, y: number) => {
    show(null);
    setDraft({ x: Math.min(0.98, Math.max(0.02, x)), y: Math.min(0.98, Math.max(0.02, y)) });
    setAdding(false);
  };
  const add = (text: string) => {
    if (draft) onAdd?.(draft, text);
    setDraft(null);
  };

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size), "--pin": "var(--tint, #2563EB)", "--pin-ink": "var(--tint-ink, #fff)" } as React.CSSProperties} className={cn("@container w-full min-w-0 text-sm", className)}>
      {gooey && !reduce && <Goo id={id} blur={6} />}
      <div className={cn(side && [boxOf(variant), "flex flex-col overflow-hidden @2xl:flex-row"])}>
        <div className="relative min-w-0 flex-1">
          <div className="relative">
            <div className={cn("overflow-hidden", !side && "rounded-2xl")}>{children}</div>
            {adding && <button type="button" autoFocus aria-label="Press where the comment belongs. Enter puts it in the middle, Escape stops." onKeyDown={(e) => e.key === "Escape" && setAdding(false)} onClick={(e) => { const box = e.currentTarget.getBoundingClientRect(); if (e.detail) start((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height); else start(0.5, 0.5); }} className="absolute inset-0 z-10 cursor-crosshair rounded-2xl ring-3 ring-(--pin) outline-none ring-inset" />}
            <AnimatePresence>
              {shown.map((thread, i) => {
                const on = open === thread.id;
                const first = thread.comments[0];
                return (
                  <motion.span key={thread.id} initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0, y: -20 }} animate={{ opacity: thread.resolved ? 0.6 : 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: reduce ? 1 : 0, transition: { duration: reduce ? 0 : 0.15 } }} transition={reduce ? still : { ...bouncy, delay: Math.min(i, 8) * 0.05 }} style={{ left: `${thread.x * 100}%`, top: `${thread.y * 100}%` }} className={cn("absolute -mt-4 -ml-4 origin-center", on ? "z-10" : "hover:z-10")}>
                    {on && !reduce && <motion.span aria-hidden animate={{ scale: [1, 1.9], opacity: [0.5, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }} className="absolute top-0 left-0 size-8 rounded-full bg-(--pin)" />}
                    <button type="button" id={`${id}${thread.id}`} aria-expanded={side ? undefined : on} aria-pressed={side ? on : undefined} aria-label={`Comment ${numbers.get(thread.id)}${thread.resolved ? ", settled" : ""}: ${first?.author ?? ""}, ${first?.text ?? ""}`} onClick={() => show(on ? null : thread.id)} className={cn("group/pin relative flex h-8 min-w-8 cursor-pointer items-center rounded-full rounded-bl-sm border-2 border-white font-semibold shadow-lg shadow-black/35 transition-transform hover:scale-105 active:scale-95", thread.resolved ? "bg-emerald-600 text-white" : "bg-(--pin) text-(--pin-ink)", variant === "bubble" ? "" : "justify-center", focusRing)}>
                      {variant === "bubble" && first ? <><Avatar name={first.author} src={first.src} className="size-7" /><span className="max-w-0 truncate text-xs font-medium transition-[max-width,padding] duration-300 group-hover/pin:max-w-40 group-hover/pin:px-2 group-focus-visible/pin:max-w-40 group-focus-visible/pin:px-2 motion-reduce:transition-none">{first.text}</span></> : thread.resolved ? <Check aria-hidden className="size-4" strokeWidth={3} /> : numbers.get(thread.id)}
                    </button>
                  </motion.span>
                );
              })}
              {draft && <motion.span key="draft" aria-hidden initial={reduce ? false : { scale: 0, y: -24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0 }} transition={reduce ? still : bouncy} style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%` }} className="absolute -mt-4 -ml-4 size-8 rounded-full rounded-bl-sm border-2 border-white bg-(--pin) shadow-lg shadow-black/35" />}
            </AnimatePresence>
            <AnimatePresence>
              {current && cardOf(current.id, current, `Comment ${numbers.get(current.id)}`, <><div className="flex items-center gap-1 border-b border-border py-1.5 pr-1.5 pl-3"><span className="mr-auto text-xs font-medium text-muted-foreground">{current.comments.length} {current.comments.length === 1 ? "comment" : "comments"}</span>{onResolve && <button type="button" aria-label={current.resolved ? "Open again" : "Settle"} title={current.resolved ? "Open again" : "Settle"} onClick={() => settle(current)} className={iconButton}>{current.resolved ? <RotateCcw /> : <Check />}</button>}<button type="button" autoFocus aria-label="Close" onClick={() => show(null, true)} className={iconButton}><X /></button></div>{talk(current)}</>, () => show(null, true))}
              {draft && cardOf("new", draft, "New comment", <div className="p-2.5"><Writer label="Write a comment" autoFocus onSend={add} /></div>, () => setDraft(null))}
            </AnimatePresence>
          </div>
          {onAdd && <button type="button" aria-pressed={adding} onClick={() => { setAdding(!adding); setDraft(null); }} className={cn(button, adding ? "bg-(--pin) text-(--pin-ink)" : "border border-border bg-card text-card-foreground hover:bg-[color-mix(in_oklab,var(--foreground)_8%,var(--card))]", "absolute bottom-3 left-3 z-10 h-9 shadow-lg shadow-black/25")}><MessageCirclePlus aria-hidden />{adding ? "Press a spot" : "Comment"}</button>}
        </div>
        {side && (
          <ul className={cn("shrink-0 divide-y divide-border border-border @max-2xl:border-t @2xl:max-h-96 @2xl:w-72 @2xl:overflow-y-auto @2xl:border-l", thinScroll)}>
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((thread) => {
                const on = open === thread.id;
                return (
                  <motion.li key={thread.id} layout={reduce ? false : "position"} exit={{ opacity: 0, x: reduce ? 0 : 40, transition: { duration: reduce ? 0 : 0.15 } }} transition={move}>
                    <button type="button" aria-expanded={on} onClick={() => show(on ? null : thread.id)} className={cn("flex w-full cursor-pointer items-center gap-2.5 p-3 text-left transition-colors hover:bg-foreground/4", on && "bg-foreground/5", focusRing, "focus-visible:ring-inset")}><span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full rounded-bl-sm text-xs font-semibold", thread.resolved ? "bg-emerald-600 text-white" : "bg-(--pin) text-(--pin-ink)")}>{thread.resolved ? <Check className="size-3.5" /> : numbers.get(thread.id)}</span><span className="min-w-0 flex-1"><span className="block truncate font-medium">{thread.comments[0]?.author}</span><span className="block truncate text-xs text-muted-foreground">{thread.comments[0]?.text}</span></span><span className="text-xs text-muted-foreground tabular-nums">{thread.comments.length}</span></button>
                    <Fold open={on}>{talk(thread)}</Fold>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {!shown.length && <li className="px-4 py-10 text-center text-muted-foreground">No comments yet</li>}
          </ul>
        )}
      </div>
    </section>
  );
}
