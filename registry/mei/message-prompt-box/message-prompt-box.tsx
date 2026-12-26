"use client";

import { ArrowUp, Paperclip, Square, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { FileIcon } from "@/registry/mei/file-icon/file-icon";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { field, scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: bubbles that spring out of their corner.
 * gooey: bubbles that grow out of a drop.
 * minimal: answers without a bubble, over a single line to type on.
 * glow: a light runs around the box while an answer comes in.
 * glass: see-through bubbles and box.
 */
export type MessagePromptBoxVariant = "default" | "gooey" | "minimal" | "glow" | "glass";

export type MessageProps = {
  from: "user" | "assistant";
  /** What it says, as plain text. */
  text?: string;
  /** More to show below the text, or your own rendering instead of it, such as Markdown. */
  children?: React.ReactNode;
  /** The answer is still coming in: new words fade in, and dots show until the first one. */
  streaming?: boolean;
  /** A small picture or icon beside it. */
  avatar?: React.ReactNode;
  /** Who it is from, read by screen readers. */
  name?: string;
  /** How big the message and its letters are. */
  size?: Size;
  variant?: MessagePromptBoxVariant;
  /** Any CSS color for the user's bubbles. Their text turns black or white to suit. */
  color?: string;
  className?: string;
};

export type PromptBoxProps = {
  /** Gets the text and the files. The box is emptied right after. */
  onSend: (text: string, files: File[]) => void;
  /** An answer is coming in: the send button turns into a stop button. */
  streaming?: boolean;
  onStop?: () => void;
  /** What the box is, read by screen readers. */
  label?: string;
  placeholder?: string;
  /** Lets people add files with a button, by dropping or by pasting. */
  attachments?: boolean;
  /** The kinds of files the button offers, such as "image/*,.pdf". */
  accept?: string;
  disabled?: boolean;
  /** Placed beside the attach button, such as an AI Model Picker. */
  children?: React.ReactNode;
  /** How big the box, its letters and its buttons are. */
  size?: Size;
  variant?: MessagePromptBoxVariant;
  /** Any CSS color for the send button, the ring and the light. */
  color?: string;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 380, damping: 28 };
const still = { duration: 0 };
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Holds the messages. It stays at the newest one, unless the reader has scrolled up. */
export function MessageList({ children, label = "Conversation", size, className }: { children: React.ReactNode; label?: string; /** Set here, it also goes for the messages in it. */ size?: Size; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (follow.current && box.current) box.current.scrollTop = box.current.scrollHeight;
    });
    observer.observe(box.current!);
    observer.observe(inner.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={box}
      role="log"
      aria-label={label}
      tabIndex={0}
      onScroll={(e) => {
        const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
        follow.current = scrollHeight - scrollTop - clientHeight < 40;
      }}
      style={sized(size)}
      className={cn("min-h-0 overflow-y-auto overscroll-contain rounded-lg outline-none [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring", className)}
    >
      <div ref={inner} className="flex flex-col gap-3 p-2">{children}</div>
    </div>
  );
}

/** Words that come in while it streams fade in one by one; those that were there from the start don't. */
function Words({ text, streaming }: { text: string; streaming: boolean }) {
  const reduce = useReducedMotion();
  return text.split(/(\s+)/).map((word, i) =>
    /^\s*$/.test(word) ? word : (
      <motion.span key={i} initial={streaming && !reduce ? { opacity: 0, filter: "blur(6px)", y: 4 } : false} animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} transition={{ duration: 0.35, ease: "easeOut" }} className="inline-block max-w-full">
        {word}
      </motion.span>
    ),
  );
}

function Dots({ gooey }: { gooey: boolean }) {
  const reduce = useReducedMotion();
  const id = useId();
  return (
    <span role="status" aria-label="Writing" className="flex h-5 items-center gap-1 px-0.5" style={gooey ? { filter: `url(#${id})` } : undefined}>
      {gooey && <Goo id={id} blur={2.5} />}
      {[0, 1, 2].map((i) => <motion.span key={i} animate={reduce ? { opacity: [0.3, 1, 0.3] } : gooey ? { x: [0, 7 - i * 7, 0] } : { y: [0, -5, 0] }} transition={{ duration: gooey ? 1.3 : 0.9, repeat: Infinity, delay: gooey ? 0 : i * 0.13, ease: "easeInOut" }} className="size-1.5 rounded-full bg-current opacity-70" />)}
    </span>
  );
}

/** One message of a chat. */
export function Message({ from, text = "", children, streaming = false, avatar, name = from === "user" ? "You" : "Assistant", variant = "default", size, color, className }: MessageProps) {
  const reduce = useReducedMotion();
  const id = useId();
  const mine = from === "user";
  const gooey = variant === "gooey" && !reduce;
  const bare = !mine && (variant === "minimal" || variant === "glow");
  const fill = mine ? "bg-(--tint,var(--foreground))" : "bg-muted";
  return (
    <motion.article
      aria-label={name}
      aria-busy={streaming || undefined}
      layout={reduce ? false : "position"}
      style={{ ...tint(color), ...sized(size) }}
      initial={reduce || gooey ? false : { opacity: 0, y: 18, scale: bare ? 1 : 0.85 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduce ? still : spring}
      className={cn("flex max-w-[85%] items-end gap-2 text-sm leading-relaxed", mine ? "origin-bottom-right flex-row-reverse self-end" : "origin-bottom-left self-start", className)}
    >
      {avatar && <span aria-hidden className="mb-1 grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-foreground [&_svg]:size-4">{avatar}</span>}
      <div
        className={cn(
          "relative min-w-0",
          !bare && "rounded-[20px] px-4 py-2.5",
          !bare && !gooey && (variant === "glass" ? "border border-foreground/15 shadow-lg shadow-black/10 backdrop-blur-xl" : fill),
          variant === "glass" && (mine ? "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_85%,transparent)]" : "bg-card/60"),
          !bare && !gooey && (mine ? "rounded-br-md" : "rounded-bl-md"),
          mine ? "text-(--tint-ink,var(--background))" : "text-foreground",
          variant === "glow" && mine && "shadow-[0_3px_12px_-4px_var(--tint,var(--foreground))]",
        )}
      >
        {gooey && (
          <>
            <Goo id={id} blur={7} />
            {/* one runs ahead sideways, the other upwards, and they melt into one bubble */}
            <span aria-hidden className="absolute inset-0" style={{ filter: `url(#${id})` }}>
              {[0, 1].map((i) => (
                <motion.span key={i} initial={{ scaleX: 0.1, scaleY: 0.2 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ scaleX: { type: "spring", stiffness: 240, damping: 18, delay: i * 0.12 }, scaleY: { type: "spring", stiffness: 240, damping: 18, delay: (1 - i) * 0.12 } }} className={cn("absolute inset-0 rounded-[20px]", mine ? "origin-bottom-right" : "origin-bottom-left", fill)} />
              ))}
            </span>
          </>
        )}
        <motion.div initial={gooey ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: gooey ? 0.18 : 0 }} className="relative">
          {streaming && !text && !children ? <Dots gooey={gooey} /> : text && <p className="break-words whitespace-pre-wrap">{mine ? text : <Words text={text} streaming={streaming} />}</p>}
          {children}
        </motion.div>
      </div>
    </motion.article>
  );
}

/** Where a message is written. Enter sends it, and Shift Enter starts a new line. */
export function PromptBox({ onSend, streaming = false, onStop, label = "Message", placeholder = "Ask anything", attachments = true, accept, disabled = false, children, variant = "default", size = "md", color, className }: PromptBoxProps) {
  const reduce = useReducedMotion();
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<{ id: number; file: File }[]>([]);
  const [count, setCount] = useState(0);
  const [over, setOver] = useState(false);
  const [sent, setSent] = useState(0);
  const move = reduce ? still : spring;
  const ready = !disabled && !streaming && (!!text.trim() || files.length > 0);
  const glow = variant === "glow";
  const line = variant === "minimal";

  // as tall as its text; CSS can't do this in every browser yet
  useBrowserLayoutEffect(() => {
    const el = area.current!;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);

  const add = (list: FileList | File[]) => {
    const more = [...list].map((file, i) => ({ id: count + i, file }));
    if (!more.length || disabled) return;
    setCount(count + more.length);
    setFiles((now) => [...now, ...more]);
  };
  const send = () => {
    if (!ready) return;
    onSend(text.trim(), files.map(({ file }) => file));
    setText("");
    setFiles([]);
    setSent(sent + 1);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      onDragOver={(e) => {
        if (!attachments || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(false)}
      onDrop={(e) => {
        if (!attachments) return;
        e.preventDefault();
        setOver(false);
        add(e.dataTransfer.files);
      }}
      style={{ ...field(color), ...sized(size) }}
      className={cn("group/box @container relative isolate w-full text-sm text-foreground", glow && "rounded-[23px] bg-border p-px", disabled && "opacity-60", className)}
    >
      {glow && (
        <span aria-hidden className={cn("absolute inset-0 -z-10 transition-opacity duration-500", streaming ? "opacity-100" : "opacity-50 group-focus-within/box:opacity-90")}>
          {["blur-md", ""].map((soft) => (
            <span key={soft} className={cn("absolute inset-0 overflow-hidden rounded-[23px]", soft)}>
              <motion.span animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: streaming ? 2.2 : 9, repeat: Infinity, ease: "linear" }} className="absolute top-1/2 left-1/2 -mt-[60cqw] -ml-[60cqw] size-[120cqw] min-h-full min-w-full bg-[conic-gradient(from_0deg,transparent_0_25%,var(--tint,var(--foreground))_40%,transparent_50%_75%,var(--tint,var(--foreground))_90%,transparent)]" />
            </span>
          ))}
        </span>
      )}
      <div
        className={cn(
          "relative grid gap-1 transition-[border-color,box-shadow] duration-200",
          line ? "border-b border-border pb-1.5 focus-within:border-(--tint,var(--foreground))" : "rounded-[22px] p-2",
          (variant === "default" || variant === "gooey") && "border border-border bg-card shadow-lg shadow-black/10 focus-within:border-[color-mix(in_oklab,var(--tint,var(--foreground))_45%,transparent)]",
          glow && "bg-card",
          variant === "glass" && "border border-foreground/15 bg-card/60 shadow-xl shadow-black/15 backdrop-blur-xl focus-within:border-foreground/35",
        )}
      >
        <ul aria-label="Files" className="flex flex-wrap gap-1.5 empty:hidden">
          <AnimatePresence initial={false} mode="popLayout">
            {files.map(({ id, file }) => (
              <motion.li key={id} layout={!reduce} initial={reduce ? false : { scale: 0.5, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: reduce ? 1 : 0.5, opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }} transition={move} className="flex max-w-48 items-center gap-1.5 rounded-xl border border-border bg-muted py-1 pr-1 pl-2.5 text-xs [&_svg]:size-3.5 [&_svg]:shrink-0">
                <FileIcon name={file.name} />
                <span className="truncate">{file.name}</span>
                <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles(files.filter((other) => other.id !== id))} className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring">
                  <X aria-hidden />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <textarea
          ref={area}
          rows={1}
          aria-label={label}
          placeholder={placeholder}
          disabled={disabled}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            if (!attachments || !e.clipboardData.files.length) return;
            e.preventDefault();
            add(e.clipboardData.files);
          }}
          onKeyDown={(e) => {
            // Enter also confirms a word in Japanese, Chinese and Korean keyboards, which is not sending
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            send();
          }}
          className="max-h-44 w-full resize-none bg-transparent px-2.5 py-2 leading-normal outline-none [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin] placeholder:text-muted-foreground disabled:cursor-not-allowed max-sm:text-base"
        />
        <div className="flex items-center gap-1">
          {attachments && (
            <>
              <input ref={picker} type="file" multiple accept={accept} aria-label="Choose files" tabIndex={-1} className="sr-only" onChange={(e) => {
                add(e.target.files ?? []);
                e.target.value = "";
              }} />
              <motion.button type="button" aria-label="Attach files" disabled={disabled} onClick={() => picker.current?.click()} whileHover={reduce ? undefined : { rotate: -18 }} whileTap={reduce ? undefined : { scale: 0.85 }} className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed">
                <Paperclip aria-hidden className="size-4" />
              </motion.button>
            </>
          )}
          <div className="flex min-w-0 flex-1 items-center gap-1">{children}</div>
          <motion.button
            type={streaming ? "button" : "submit"}
            aria-label={streaming ? "Stop" : "Send"}
            aria-disabled={!ready && !streaming}
            onClick={streaming ? onStop : undefined}
            initial={false}
            animate={{ scale: ready || streaming ? 1 : 0.88, borderRadius: (streaming ? 12 : 18) * scaleOf[size] }}
            whileTap={reduce || (!ready && !streaming) ? undefined : { scale: 0.85 }}
            transition={move}
            className={cn("relative grid size-9 shrink-0 place-items-center overflow-hidden outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card", ready || streaming ? "cursor-pointer bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))" : "cursor-default bg-foreground/10 text-muted-foreground")}
          >
            {/* the arrow flies off, and the next one comes in from below */}
            <AnimatePresence initial={false}>
              <motion.span key={streaming ? "stop" : sent} aria-hidden initial={reduce ? false : streaming ? { scale: 0 } : { y: 26 }} animate={{ y: 0, scale: 1 }} exit={reduce ? { opacity: 0, transition: still } : streaming ? { y: -26 } : { scale: 0 }} transition={move} className="col-start-1 row-start-1 flex">
                {streaming ? <Square className="size-3 fill-current" /> : <ArrowUp className="size-4.5" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
        <AnimatePresence>
          {over && (
            <motion.div initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={move} className="pointer-events-none absolute inset-0 grid place-items-center rounded-[21px] border-2 border-dashed border-(--tint,var(--foreground)) bg-card/90 font-medium">
              Drop files here
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}
