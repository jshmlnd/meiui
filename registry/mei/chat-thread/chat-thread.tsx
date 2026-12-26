"use client";

import { ArrowDown, Check, Copy, Pencil, RotateCcw, ThumbsDown, ThumbsUp, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, button, focusRing, iconButton, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Message, type MessagePromptBoxVariant } from "@/registry/mei/message-prompt-box/message-prompt-box";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: bubbles that spring out of their corner.
 * gooey: bubbles that grow out of a drop.
 * minimal: answers without a bubble.
 * glow: answers without a bubble, and glowing questions.
 * glass: see-through bubbles.
 */
export type ChatThreadVariant = MessagePromptBoxVariant;

export type ChatThreadMessage = {
  id: string;
  from: "user" | "assistant";
  text: string;
  /** The answer is still coming in. */
  streaming?: boolean;
  /** What went wrong, shown below it with a button to try again. */
  error?: string;
  /** Shown beside the buttons, such as 14:02. */
  time?: string;
};

export type ChatThreadProps = {
  messages: ChatThreadMessage[];
  /** Shows a button that asks for the answer again. */
  onRetry?: (id: string) => void;
  /** Lets people change what they wrote. Drop the messages after it and answer anew. */
  onEdit?: (id: string, text: string) => void;
  /** Shows thumbs. Undefined takes the vote back. */
  onRate?: (id: string, rate: "up" | "down" | undefined) => void;
  /** Draws an answer your own way, such as with Markdown. Otherwise it is plain text. */
  renderAnswer?: (message: ChatThreadMessage) => React.ReactNode;
  /** A small picture beside the answers. */
  avatar?: React.ReactNode;
  /** Shown while there are no messages. */
  empty?: React.ReactNode;
  /** Questions to start with, shown while there are no messages. */
  suggestions?: string[];
  onSuggestion?: (text: string) => void;
  /** Stays below the messages, such as a PromptBox. */
  children?: React.ReactNode;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the messages and buttons are. */
  size?: Size;
  variant?: ChatThreadVariant;
  /** Any CSS color for the user's bubbles. Their text turns black or white to suit. */
  color?: string;
  className?: string;
};

function CopyText({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 1500);
    return () => clearTimeout(timer);
  }, [done]);
  return (
    <button type="button" aria-label={done ? "Copied" : "Copy"} title="Copy" onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true), () => {})} className={iconButton}>
      <span className="grid">
        <AnimatePresence initial={false}>
          <motion.span key={String(done)} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.3, opacity: 0 }} transition={{ duration: 0.14 }} className="col-start-1 row-start-1">{done ? <Check /> : <Copy />}</motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}

function Edit({ text, onDone, onSave }: { text: string; onDone: () => void; onSave: (text: string) => void }) {
  const [typed, setTyped] = useState(text);
  const save = () => {
    if (!typed.trim()) return;
    if (typed.trim() !== text) onSave(typed.trim());
    onDone();
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="w-full max-w-[85%] space-y-2 self-end rounded-[20px] border border-border bg-card p-2">
      <textarea
        autoFocus
        aria-label="Edit message"
        rows={Math.min(8, Math.max(2, typed.split("\n").length))}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onDone();
          if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
          e.preventDefault();
          save();
        }}
        className="block w-full resize-none bg-transparent px-2 py-1 text-sm outline-none max-sm:text-base"
      />
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onDone} className={cn(button, quiet, "h-8 px-3")}>Cancel</button>
        <button type="submit" disabled={!typed.trim()} className={cn(button, accent, "h-8 px-3")}>Send</button>
      </div>
    </form>
  );
}

/** The messages of an AI chat, with buttons to copy, change and ask again. */
export function ChatThread({ messages, onRetry, onEdit, onRate, renderAnswer, avatar, empty, suggestions = [], onSuggestion, children, label = "Conversation", variant = "default", size, color, className }: ChatThreadProps) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const [away, setAway] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [rates, setRates] = useState<Record<string, "up" | "down" | undefined>>({});
  const busy = messages.some((message) => message.streaming);
  const look = { variant, size, color };

  // stays at the newest words, unless the reader has scrolled up
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (follow.current && box.current) box.current.scrollTop = box.current.scrollHeight;
    });
    observer.observe(box.current!);
    observer.observe(inner.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col gap-3 text-sm", className)}>
      <div className="relative min-h-0 flex-1">
        <div
          ref={box}
          role="log"
          aria-label="Messages"
          tabIndex={0}
          onScroll={(e) => {
            const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
            const rest = scrollHeight - scrollTop - clientHeight;
            follow.current = rest < 40;
            setAway(rest > 120);
          }}
          className={cn("h-full overflow-y-auto rounded-lg", thinScroll, focusRing)}
        >
          <div ref={inner} className={cn("flex flex-col gap-1.5 p-2", !messages.length && "min-h-full justify-center")}>
            {!messages.length && (
              <div className="grid justify-items-center gap-4 text-center">
                {empty}
                <ul className="flex flex-wrap justify-center gap-2">
                  {suggestions.map((text, i) => (
                    <motion.li key={text} initial={reduce ? false : { opacity: 0, y: 14, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring, delay: reduce ? 0 : 0.1 + i * 0.06 }}>
                      <button type="button" onClick={() => onSuggestion?.(text)} className={cn("cursor-pointer rounded-full border border-border bg-card px-3.5 py-2 transition-colors hover:bg-foreground/8", focusRing)}>{text}</button>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}
            {messages.map((message) => {
              const mine = message.from === "user";
              if (editing === message.id) return <Edit key={message.id} text={message.text} onDone={() => setEditing(undefined)} onSave={(text) => onEdit?.(message.id, text)} />;
              const own = !mine && renderAnswer && message.text ? renderAnswer(message) : undefined;
              const rate = (value: "up" | "down") => {
                const next = rates[message.id] === value ? undefined : value;
                setRates({ ...rates, [message.id]: next });
                onRate?.(message.id, next);
              };
              return (
                <div key={message.id} className="group/message flex flex-col">
                  <Message {...look} from={message.from} text={own ? undefined : message.text} streaming={message.streaming && !message.error} avatar={!mine && avatar}>{own}</Message>
                  {message.error && (
                    <motion.p role="alert" initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 600, damping: 12 }} className={cn("mt-1.5 flex max-w-[85%] items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-destructive", avatar && "ml-9", mine && "ml-0 self-end")}>
                      <TriangleAlert aria-hidden className="size-4 shrink-0" />{message.error}
                      {onRetry && <button type="button" onClick={() => onRetry(message.id)} className={cn("shrink-0 cursor-pointer rounded font-medium underline underline-offset-3", focusRing)}>Try again</button>}
                    </motion.p>
                  )}
                  {/* keeps its room while it is hidden, so nothing jumps */}
                  <div className={cn("flex h-8 items-center gap-0.5 px-1 transition-opacity duration-200", mine && "self-end", !mine && avatar && "ml-9", message.streaming ? "invisible opacity-0" : "opacity-0 group-last/message:opacity-100 group-focus-within/message:opacity-100 group-hover/message:opacity-100 pointer-coarse:opacity-100")}>
                    <CopyText text={message.text} />
                    {mine && onEdit && <button type="button" aria-label="Edit" title="Edit" disabled={busy} onClick={() => setEditing(message.id)} className={iconButton}><Pencil /></button>}
                    {!mine && onRetry && <button type="button" aria-label="Ask again" title="Ask again" disabled={busy} onClick={() => onRetry(message.id)} className={cn(iconButton, "group/again")}><RotateCcw className="transition-transform duration-300 group-hover/again:-rotate-90 motion-reduce:transition-none" /></button>}
                    {!mine && onRate && (["up", "down"] as const).map((value) => {
                      const on = rates[message.id] === value;
                      const Thumb = value === "up" ? ThumbsUp : ThumbsDown;
                      return <button key={value} type="button" aria-pressed={on} aria-label={value === "up" ? "Good answer" : "Bad answer"} onClick={() => rate(value)} className={cn(iconButton, on && "text-foreground")}><motion.span animate={{ scale: on && !reduce ? [1, 1.4, 1] : 1, rotate: on && !reduce ? [0, value === "up" ? -18 : 18, 0] : 0 }} transition={{ duration: 0.35 }} className="flex"><Thumb fill={on ? "currentColor" : "none"} /></motion.span></button>;
                    })}
                    {message.time && <time className="px-1 text-xs text-muted-foreground tabular-nums">{message.time}</time>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <AnimatePresence>
          {away && (
            <motion.button
              key="down"
              type="button"
              aria-label="Go to the newest message"
              onClick={() => {
                follow.current = true;
                box.current!.scrollTo({ top: box.current!.scrollHeight, behavior: reduce ? "auto" : "smooth" });
              }}
              initial={{ opacity: 0, y: 12, scale: 0.6, x: "-50%" }}
              animate={{ opacity: 1, y: 0, scale: 1, x: "-50%" }}
              exit={{ opacity: 0, y: 12, scale: 0.6, x: "-50%" }}
              transition={reduce ? still : spring}
              className={cn("absolute bottom-2 left-1/2 grid size-9 cursor-pointer place-items-center rounded-full border border-border bg-popover text-popover-foreground shadow-lg [&_svg]:size-4", focusRing)}
            >
              <ArrowDown />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      {children}
    </section>
  );
}
