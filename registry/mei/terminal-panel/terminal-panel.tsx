"use client";

import { Eraser, Plus, SquareTerminal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Tabs } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { card, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a card whose lines slide in.
 * type: new lines are typed out.
 * crt: an old screen, with glowing letters and a passing beam.
 * gooey: a liquid mark behind the open tab.
 * glass: a see-through card.
 */
export type TerminalPanelVariant = "default" | "type" | "crt" | "gooey" | "glass";
export type TerminalPanelLine = string | { text: string; kind?: "command" | "output" | "error" | "success" | "info" };
export type TerminalPanelTab = {
  id: string;
  title: string;
  icon?: React.ReactNode;
  /** What it printed so far. Colors in it (ANSI codes) are shown. */
  lines: TerminalPanelLine[];
  /** Something is still running: a dot pulses in the tab, and the prompt waits. */
  running?: boolean;
};

export type TerminalPanelProps = {
  tabs: TerminalPanelTab[];
  value?: string;
  /** The first tab if left out. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Gets what was typed, and the tab it was typed in. Without it there is no prompt. */
  onRun?: (command: string, id: string) => void;
  /** Ctrl C was pressed while something runs. */
  onStop?: (id: string) => void;
  /** Shows a button for a new tab. */
  onAdd?: () => void;
  /** Shows a button that closes a tab. */
  onClose?: (id: string) => void;
  /** Shows a button that empties the open tab. */
  onClear?: (id: string) => void;
  /** Stands before what is typed. */
  prompt?: string;
  /** Only this many of the last lines are kept on the page. */
  maxLines?: number;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the letters, tabs and buttons are. */
  size?: Size;
  variant?: TerminalPanelVariant;
  /** Any CSS color for the prompt, the caret and the open tab. */
  color?: string;
  className?: string;
};

const inks = ["", "text-red-600 dark:text-red-400", "text-emerald-700 dark:text-emerald-400", "text-amber-700 dark:text-amber-300", "text-blue-700 dark:text-blue-400", "text-fuchsia-700 dark:text-fuchsia-400", "text-cyan-700 dark:text-cyan-300", ""];
const kinds = { command: "font-semibold", output: "", error: inks[1], success: inks[2], info: inks[6] };

/** Splits a line at its ANSI codes. Colors, bold and dim are kept, all other codes are dropped. */
export function ansi(line: string) {
  const parts: { text: string; className: string }[] = [];
  let ink = "", bold = false, dim = false;
  // the odd ones out are the codes
  line.split(/\u001b\[([\d;?]*[A-Za-z])/).forEach((text, i) => {
    if (i % 2 === 0) return void (text && parts.push({ text, className: cn(ink, bold && "font-semibold", dim && "opacity-60") }));
    if (!text.endsWith("m")) return;
    for (const code of text.slice(0, -1).split(";").map(Number)) {
      if (code === 0) [ink, bold, dim] = ["", false, false];
      else if (code === 1) bold = true;
      else if (code === 2) dim = true;
      else if (code === 22) bold = dim = false;
      else if (code === 39) ink = "";
      else if (code === 90) dim = true;
      else if ((code >= 30 && code <= 37) || (code >= 91 && code <= 97)) ink = inks[code % 10];
    }
  });
  return parts;
}

function Line({ line, prompt, typed, slide }: { line: TerminalPanelLine; prompt: string; typed: boolean; slide: boolean }) {
  const { text, kind = "output" } = typeof line === "string" ? { text: line } : line;
  const letters = text.replace(/\u001b\[[\d;?]*[A-Za-z]/g, "").length;
  return (
    <motion.div
      initial={typed ? { clipPath: "inset(0 100% 0 0)" } : slide ? { opacity: 0, x: -10 } : false}
      animate={typed ? { clipPath: "inset(0 0% 0 0)" } : { opacity: 1, x: 0 }}
      transition={typed ? { duration: Math.min(0.5, letters * 0.012), ease: "linear" } : { duration: 0.18, ease: "easeOut" }}
      className={cn("min-h-5 break-words whitespace-pre-wrap", kinds[kind])}
    >
      {kind === "command" && <span aria-hidden className="mr-2 text-(--tint,var(--muted-foreground)) select-none">{prompt}</span>}
      {ansi(text).map((part, i) => <span key={i} className={part.className}>{part.text}</span>)}
    </motion.div>
  );
}

function Screen({ tab, prompt, maxLines, variant, onRun, onStop }: { tab: TerminalPanelTab; prompt: string; maxLines: number; variant: TerminalPanelVariant } & Pick<TerminalPanelProps, "onRun" | "onStop">) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const follow = useRef(true);
  const [first] = useState(tab.lines.length); // lines that were there from the start don't move
  const [typed, setTyped] = useState("");
  const [past, setPast] = useState<{ list: string[]; at: number }>({ list: [], at: 0 });
  const skipped = Math.max(0, tab.lines.length - maxLines);
  useEffect(() => {
    if (follow.current) box.current!.scrollTop = box.current!.scrollHeight;
  }, [tab.lines.length, tab.running]);
  const back = (by: number) => {
    const at = Math.min(past.list.length, Math.max(0, past.at + by));
    setPast({ ...past, at });
    setTyped(past.list[at] ?? "");
  };
  return (
    <div
      ref={box}
      onScroll={(e) => {
        const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
        follow.current = scrollHeight - scrollTop - clientHeight < 24;
      }}
      onClick={() => !window.getSelection()?.toString() && input.current?.focus({ preventScroll: true })}
      className={cn("h-full overflow-y-auto px-3.5 py-3 font-mono text-xs leading-5", thinScroll, variant === "crt" && "[text-shadow:0_0_0.6em_color-mix(in_oklab,currentColor_60%,transparent)]")}
    >
      <div role="log" aria-label={`Output of ${tab.title}`}>
        {tab.lines.slice(skipped).map((line, i) => <Line key={i + skipped} line={line} prompt={prompt} typed={variant === "type" && i + skipped >= first && !reduce} slide={i + skipped >= first && !reduce} />)}
      </div>
      {onRun && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (tab.running || !typed.trim()) return;
            follow.current = true;
            onRun(typed, tab.id);
            const list = [...past.list, typed];
            setPast({ list, at: list.length });
            setTyped("");
          }}
          className={cn("flex items-center gap-2 transition-opacity", tab.running && "opacity-40")}
        >
          <motion.span aria-hidden animate={tab.running && !reduce ? { opacity: [1, 0.3, 1] } : { opacity: 1 }} transition={tab.running && !reduce ? { duration: 1.2, repeat: Infinity } : still} className="font-semibold text-(--tint,var(--muted-foreground)) select-none">{prompt}</motion.span>
          <input
            ref={input}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                back(e.key === "ArrowUp" ? -1 : 1);
              }
              if (e.key === "c" && e.ctrlKey && tab.running && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) onStop?.(tab.id);
            }}
            aria-label="Command"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent caret-(--tint,var(--foreground)) outline-none max-sm:text-base"
          />
        </form>
      )}
    </div>
  );
}

/** Terminals in tabs, with what they print and a prompt to type at. */
export function TerminalPanel({ tabs, value, defaultValue, onValueChange, onRun, onStop, onAdd, onClose, onClear, prompt = "$", maxLines = 1000, label = "Terminals", variant = "default", size, color, className }: TerminalPanelProps) {
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue ?? tabs[0]?.id);
  const current = tabs.find((tab) => tab.id === (value ?? own)) ?? tabs[0];
  const crt = variant === "crt";
  const change = (id: string) => {
    setOwn(id);
    onValueChange?.(id);
  };
  return (
    <Tabs.Root value={current?.id ?? ""} onValueChange={change} style={{ ...tint(color), ...sized(size) }} className={cn("relative flex w-full min-w-0 flex-col overflow-hidden rounded-2xl text-sm", variant === "glass" ? glass : card, className)}>
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border px-1.5">
        <Tabs.List aria-label={label} className="relative flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none]">
          <Glide on={current?.id} gooey={variant === "gooey" && !reduce} watch={tabs.map((tab) => tab.id).join()} className={cn("inset-y-0.5", variant === "gooey" ? "rounded-full" : "rounded-lg")} />
          <AnimatePresence initial={false} mode="popLayout">
            {tabs.map((tab) => (
              <motion.div key={tab.id} data-glide={tab.id} layout={reduce ? false : "position"} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={reduce ? still : spring} className={cn("group/tab relative flex h-8 shrink-0 items-center rounded-lg transition-colors", tab === current ? [litInk, litFill, "in-data-glided:bg-transparent"] : "text-muted-foreground hover:text-foreground")}>
                <Tabs.Trigger value={tab.id} className={cn("flex h-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3.5", onClose && "pr-1", focusRing, "focus-visible:ring-inset")}>
                  <span aria-hidden className="relative flex">
                    {tab.icon ?? <SquareTerminal />}
                    {tab.running && <motion.span animate={reduce ? undefined : { scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-emerald-500" />}
                  </span>
                  {tab.title}
                  {tab.running && <span className="sr-only">, running</span>}
                </Tabs.Trigger>
                {onClose && <button type="button" aria-label={`Close ${tab.title}`} onClick={() => onClose(tab.id)} className={cn(iconButton, "mr-1 size-5 rounded-md text-inherit opacity-60 hover:bg-current/15 hover:text-inherit hover:opacity-100 [&_svg]:size-3")}><X /></button>}
              </motion.div>
            ))}
          </AnimatePresence>
        </Tabs.List>
        {onAdd && <button type="button" aria-label="New terminal" onClick={onAdd} className={iconButton}><Plus /></button>}
        {onClear && current && <button type="button" aria-label={`Clear ${current.title}`} onClick={() => onClear(current.id)} className={cn(iconButton, "ml-auto")}><Eraser /></button>}
      </div>
      <div className="relative min-h-0 flex-1">
        {tabs.length === 0 && <p className="grid h-full place-items-center p-6 text-muted-foreground">No terminal is open</p>}
        {current && <Tabs.Content key={current.id} value={current.id} tabIndex={-1} className="h-full outline-none"><Screen tab={current} prompt={prompt} maxLines={maxLines} variant={variant} onRun={onRun} onStop={onStop} /></Tabs.Content>}
        {crt && (
          <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[repeating-linear-gradient(to_bottom,color-mix(in_oklab,var(--foreground)_7%,transparent)_0_1px,transparent_1px_3px)] shadow-[inset_0_0_3rem_color-mix(in_oklab,var(--background)_70%,transparent)]">
            {!reduce && <motion.span initial={{ top: "-30%" }} animate={{ top: "110%" }} transition={{ duration: 5, repeat: Infinity, ease: "linear" }} className="absolute inset-x-0 h-1/4 bg-linear-to-b from-transparent via-[color-mix(in_oklab,var(--tint,var(--foreground))_8%,transparent)] to-transparent" />}
          </span>
        )}
      </div>
    </Tabs.Root>
  );
}
