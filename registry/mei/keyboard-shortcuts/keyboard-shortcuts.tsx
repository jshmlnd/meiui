"use client";

import { RotateCcw, Search, TriangleAlert, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { card, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: flat keys.
 * keycaps: thick keys that go down when you press them on your keyboard.
 * gooey: keys that hang together like drops.
 * cards: a card for each group.
 * glass: a see-through card.
 */
export type KeyboardShortcutsVariant = "default" | "keycaps" | "gooey" | "cards" | "glass";
export type KeyboardShortcut = {
  id: string;
  label: string;
  /** Joined with a plus, such as "Ctrl+Shift+P". Empty when it has none. */
  keys: string;
  /** What Reset goes back to. */
  defaultKeys?: string;
  group?: string;
  /** Can't be changed. */
  locked?: boolean;
};

export type KeyboardShortcutsProps = {
  shortcuts: KeyboardShortcut[];
  /** New keys were recorded, or taken away. Without it the list is only to read. */
  onChange?: (id: string, keys: string) => void;
  /** Shows a field that finds a shortcut by its name or its keys. */
  search?: boolean;
  /** What it is, shown at the top. */
  title?: string;
  /** How big the rows and keys are. */
  size?: Size;
  variant?: KeyboardShortcutsVariant;
  /** Any CSS color for keys that are pressed or being recorded. */
  color?: string;
  className?: string;
};

const holds = ["Control", "Alt", "Shift", "Meta"];
const names: Record<string, string> = { " ": "Space", Control: "Ctrl", Escape: "Esc", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Delete: "Del", "+": "Plus" };
const nameOf = (key: string) => names[key] ?? (key.length === 1 ? key.toUpperCase() : key);
const spoken: Record<string, string> = { "↑": "Up", "↓": "Down", "←": "Left", "→": "Right" };
/** Which keys are down, such as "Ctrl+Shift+P". */
export const keysOf = (e: Pick<KeyboardEvent, "key" | "ctrlKey" | "altKey" | "shiftKey" | "metaKey">) => [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta", !holds.includes(e.key) && nameOf(e.key)].filter(Boolean).join("+");

function Keys({ keys, down, variant, lit = false }: { keys: string; down: string[]; variant: KeyboardShortcutsVariant; lit?: boolean }) {
  const id = useId();
  const reduce = useReducedMotion();
  const gooey = variant === "gooey";
  const caps = variant === "keycaps";
  return (
    <span className={cn("relative flex", gooey ? "gap-0" : "gap-1")}>
      <span className="sr-only">{keys.split("+").map((key) => spoken[key] ?? key).join(" ")}</span>
      <span aria-hidden className={cn("flex", gooey ? "gap-px" : "gap-1")} style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}>
        {gooey && !reduce && <Goo id={id} blur={2.5} />}
        {keys.split("+").map((key, i) => {
          const on = lit || down.includes(key);
          return (
            <motion.kbd
              key={`${key}${i}`}
              initial={reduce ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: gooey && on && !reduce ? 1.18 : 1, opacity: 1, y: caps && on && !reduce ? 2 : 0 }}
              transition={reduce ? still : { type: "spring", stiffness: 700, damping: 24 }}
              className={cn(
                "grid h-6 min-w-6 place-items-center px-1.5 font-sans text-xs font-medium transition-[background-color,color,box-shadow] duration-100",
                gooey ? "rounded-full px-2" : "rounded-md",
                on ? "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))" : gooey ? "bg-[color-mix(in_oklab,var(--foreground)_14%,var(--card))]" : "bg-foreground/9",
                caps && ["border border-foreground/15", !on && "bg-[color-mix(in_oklab,var(--foreground)_10%,var(--card))]", on ? "shadow-[0_0_0_color-mix(in_oklab,var(--foreground)_30%,var(--card))]" : "shadow-[0_2px_0_color-mix(in_oklab,var(--foreground)_30%,var(--card))]"],
              )}
            >
              {key}
            </motion.kbd>
          );
        })}
      </span>
    </span>
  );
}

/** Every shortcut of an app, which people can find and change. */
export function KeyboardShortcuts({ shortcuts, onChange, search = true, title = "Keyboard shortcuts", variant = "default", size, color, className }: KeyboardShortcutsProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [recording, setRecording] = useState<string>();
  const [held, setHeld] = useState("");
  const [down, setDown] = useState<string[]>([]);
  const cards = variant === "cards";
  const move = reduce ? still : spring;

  // the keys in the list light up along with those on the keyboard
  useEffect(() => {
    const press = (e: KeyboardEvent) => e.key && setDown((now) => (now.includes(nameOf(e.key)) ? now : [...now, nameOf(e.key)]));
    const lift = (e: KeyboardEvent) => e.key && setDown((now) => (e.key === "Meta" ? [] : now.filter((key) => key !== nameOf(e.key)))); // a Mac says nothing about keys let go while Cmd is down
    const clear = () => setDown([]);
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", lift);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", lift);
      window.removeEventListener("blur", clear);
    };
  }, []);

  const words = query.trim().toLowerCase().split(/\s+/);
  const shown = shortcuts.filter(({ label, keys, group = "" }) => words.every((word) => `${label} ${keys} ${group}`.toLowerCase().includes(word)));
  const groups = [...new Set(shown.map(({ group }) => group))];
  const stop = () => {
    setRecording(undefined);
    setHeld("");
  };

  return (
    <section aria-labelledby={`${id}-title`} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-2xl text-sm", variant === "glass" ? glass : card, className)}>
      <header className="flex min-h-12 shrink-0 items-center gap-3 border-b border-border px-4">
        <h3 id={`${id}-title`} className="shrink-0 font-medium">{title}</h3>
        {search && (
          <label className="ml-auto flex h-8 w-44 min-w-0 items-center gap-2 rounded-lg bg-foreground/6 px-2.5 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
            <Search aria-hidden className="size-3.5 shrink-0" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find a shortcut" placeholder="Find" className="w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground max-sm:text-base" />
          </label>
        )}
      </header>
      <div className={cn("min-h-0 flex-1 overflow-y-auto p-2", cards && "space-y-2.5 p-3", thinScroll)}>
        {!shown.length && <p role="status" className="py-8 text-center text-muted-foreground">Nothing found</p>}
        {groups.map((group) => (
          <div key={group ?? ""} role="group" aria-label={group ?? title} className={cn(cards && "rounded-xl border border-border bg-background/60 p-1.5")}>
            {group && <h4 aria-hidden className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">{group}</h4>}
            <ul>
              <AnimatePresence initial={false} mode="popLayout">
                {shown.filter((one) => one.group === group).map((one) => {
                  const live = recording === one.id;
                  const twin = one.keys && shortcuts.find((other) => other.id !== one.id && other.keys.toLowerCase() === one.keys.toLowerCase());
                  const keys = live ? held : one.keys;
                  const inside = keys ? <Keys key={keys} keys={keys} down={live ? [] : down} variant={variant} lit={live} /> : <span className={cn("text-xs", live ? "text-foreground" : "text-muted-foreground")}>{live ? "Press keys" : "None"}</span>;
                  return (
                    <motion.li key={one.id} layout={reduce ? false : "position"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={move} className="group/row rounded-lg px-2 hover:bg-foreground/4">
                      <div className="flex min-h-10 items-center gap-2">
                        <span className="min-w-0 flex-1 py-1.5">{one.label}</span>
                        {onChange && !one.locked && !live && (
                          <span className="flex opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100">
                            {one.defaultKeys !== undefined && one.defaultKeys !== one.keys && <button type="button" aria-label={`Reset ${one.label}`} title="Reset" onClick={() => onChange(one.id, one.defaultKeys!)} className={cn(iconButton, "size-6 [&_svg]:size-3.5")}><RotateCcw /></button>}
                            {one.keys && <button type="button" aria-label={`Remove the keys of ${one.label}`} title="Remove" onClick={() => onChange(one.id, "")} className={cn(iconButton, "size-6 [&_svg]:size-3.5")}><X /></button>}
                          </span>
                        )}
                        {onChange && !one.locked ? (
                          <button
                            type="button"
                            aria-label={live ? `Recording keys for ${one.label}. Escape cancels` : `Change ${one.label}: ${one.keys || "none"}`}
                            onClick={() => (live ? stop() : (setHeld(""), setRecording(one.id)))}
                            onBlur={() => live && stop()}
                            onKeyDown={(e) => {
                              if (!live) return;
                              if (e.key === "Tab" && !e.ctrlKey && !e.altKey) return stop(); // the way out for keyboards
                              e.preventDefault();
                              e.stopPropagation();
                              if (e.key === "Escape") return stop();
                              if (holds.includes(e.key)) return setHeld(keysOf(e));
                              onChange(one.id, keysOf(e));
                              stop();
                            }}
                            onKeyUp={(e) => {
                              if (!live) return;
                              e.preventDefault(); // Space would press the button
                              setHeld(keysOf({ ...e, key: "Shift", ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey, metaKey: e.metaKey }));
                            }}
                            className={cn("relative flex min-h-8 min-w-20 shrink-0 cursor-pointer items-center justify-end rounded-lg px-1.5", live && "justify-center bg-foreground/6", focusRing)}
                          >
                            {live && <motion.span aria-hidden initial={{ opacity: 0 }} animate={reduce ? { opacity: 1 } : { opacity: [1, 0.35, 1] }} transition={{ duration: 1.4, repeat: reduce ? 0 : Infinity }} className="absolute inset-0 rounded-lg border-2 border-(--tint,var(--foreground))" />}
                            {inside}
                          </button>
                        ) : <span className="flex min-h-8 items-center px-1.5">{inside}</span>}
                      </div>
                      <Fold open={!!twin}><p className="flex items-center gap-1.5 pb-2 text-xs text-amber-700 dark:text-amber-300"><TriangleAlert aria-hidden className="size-3.5 shrink-0" />Also used by {twin && twin.label}</p></Fold>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
