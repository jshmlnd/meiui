"use client";

import { ArrowLeft, ChevronRight, Search } from "lucide-react";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "motion/react";
import { Dialog } from "radix-ui";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, card, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a window that drops in.
 * gooey: a drop that spreads into the window.
 * cascade: the rows fold in one after the other.
 * spotlight: only a field, until you type.
 * glass: a see-through window.
 */
export type CommandPaletteVariant = "default" | "gooey" | "cascade" | "spotlight" | "glass";

export type CommandPaletteItem = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Shown at the end of the row. It is only a hint: listen for the keys yourself. */
  shortcut?: string;
  /** More words that find it. */
  keywords?: string[];
  onSelect?: () => void;
  /** Opens a list of its own instead. */
  items?: CommandPaletteItem[];
  disabled?: boolean;
};
export type CommandPaletteGroup = { heading?: string; items: CommandPaletteItem[] };

export type CommandPaletteProps = {
  groups: CommandPaletteGroup[];
  /** The button that opens it. The hotkey works without one. */
  trigger?: React.ReactNode;
  /** Opens it together with Ctrl, or Cmd on a Mac. An empty text turns it off. */
  hotkey?: string;
  /** Shows it on the page itself, without a window. */
  inline?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  placeholder?: string;
  /** Shown when nothing matches. */
  emptyLabel?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the window and its rows are. */
  size?: Size;
  variant?: CommandPaletteVariant;
  /** Any CSS color for the row you are on. Its text turns black or white to suit. */
  color?: string;
  className?: string;
};

function Rows({ groups, placeholder, emptyLabel, label, variant, focus, onDone }: Required<Pick<CommandPaletteProps, "groups" | "placeholder" | "emptyLabel" | "label" | "variant">> & { focus: boolean; onDone: () => void }) {
  const id = useId();
  const reduce = useReducedMotion();
  const [path, setPath] = useState<CommandPaletteItem[]>([]);
  const [query, setQuery] = useState("");
  const [near, setNear] = useState("");
  const inside = path.at(-1);
  const shown = inside ? [{ heading: inside.label, items: inside.items! }] : groups;
  const cascade = variant === "cascade" && !reduce;
  const folded = variant === "spotlight" && !query && !inside;
  const go = (next: CommandPaletteItem[]) => {
    setPath(next);
    setQuery("");
    setNear("");
  };
  let place = 0;
  return (
    <Command label={label} value={near} onValueChange={setNear} loop filter={(_, search, keywords = []) => (search.trim().toLowerCase().split(/\s+/).every((word) => keywords.join(" ").toLowerCase().includes(word)) ? 1 : 0)} className="relative text-sm outline-none">
      <div className={cn("flex items-center gap-2.5 px-3.5", variant === "spotlight" ? "h-14" : "h-12")}>
        <span className="relative grid size-7 shrink-0 place-items-center text-muted-foreground">
          <AnimatePresence initial={false}>
            <motion.span key={String(!!inside)} initial={reduce ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} className="col-start-1 row-start-1">
              {inside ? <button type="button" aria-label="Back" onClick={() => go(path.slice(0, -1))} className={iconButton}><ArrowLeft /></button> : <Search aria-hidden className="size-4" />}
            </motion.span>
          </AnimatePresence>
        </span>
        <Command.Input
          autoFocus={focus}
          value={query}
          onValueChange={setQuery}
          onKeyDown={(e) => {
            if (e.key !== "Backspace" || query || !inside) return;
            e.preventDefault();
            go(path.slice(0, -1));
          }}
          placeholder={inside ? inside.label : placeholder}
          className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      <motion.div initial={false} animate={{ height: folded ? 0 : "auto", opacity: folded ? 0 : 1 }} transition={reduce ? still : spring} className="overflow-hidden" inert={folded}>
        <Command.List className={cn("h-(--cmdk-list-height) max-h-80 scroll-py-8 overflow-y-auto border-t border-border px-1.5 transition-[height] duration-200 ease-out motion-reduce:transition-none [&>div]:py-1.5", thinScroll)}>
          <Command.Empty className="py-8 text-center text-muted-foreground">{emptyLabel}</Command.Empty>
          {shown.map((group, g) => (
            <Command.Group key={`${inside?.id}${g}`} heading={group.heading} className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">
              {group.items.map((item) => {
                const on = near === item.id;
                const i = place++;
                return (
                  <Command.Item
                    key={item.id}
                    value={item.id}
                    keywords={[item.label, group.heading ?? "", ...(item.keywords ?? [])]}
                    disabled={item.disabled}
                    onSelect={() => {
                      if (item.items) return go([...path, item]);
                      item.onSelect?.();
                      onDone();
                    }}
                    className="cursor-pointer rounded-xl outline-none select-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-40"
                  >
                    <motion.div
                      initial={cascade ? { opacity: 0, rotateX: -80, y: -8 } : inside && !reduce ? { opacity: 0, x: 16 } : false}
                      animate={{ opacity: 1, rotateX: 0, x: 0, y: 0 }}
                      transition={{ ...spring, damping: cascade ? 20 : 30, delay: cascade ? i * 0.035 : 0 }}
                      style={cascade ? { transformOrigin: "50% 0%", transformPerspective: 500 } : undefined}
                      className={cn("relative flex h-10 items-center gap-3 rounded-xl px-2.5", on && "text-(--tint-ink,inherit)")}
                    >
                      {on && <motion.span aria-hidden layoutId={reduce ? undefined : id} transition={{ type: "spring", stiffness: 520, damping: 36 }} className="absolute inset-0 rounded-xl bg-(--tint,color-mix(in_oklab,var(--foreground)_10%,transparent))" />}
                      {item.icon && <span aria-hidden className={cn("relative flex shrink-0 [&_svg]:size-4", !on && "text-muted-foreground")}>{item.icon}</span>}
                      <span className="relative min-w-0 flex-1 truncate">{item.label}</span>
                      {item.shortcut && <kbd className="relative flex shrink-0 gap-1 font-sans text-xs">{item.shortcut.split(" ").map((key, k) => <span key={k} className="grid h-5 min-w-5 place-items-center rounded-md bg-current/10 px-1.5"><span className="opacity-80">{key}</span></span>)}</kbd>}
                      {item.items && <ChevronRight aria-hidden className="relative size-4 shrink-0 opacity-60" />}
                    </motion.div>
                  </Command.Item>
                );
              })}
            </Command.Group>
          ))}
        </Command.List>
      </motion.div>
    </Command>
  );
}

/** A field that finds and runs whatever an app can do. */
export function CommandPalette({ groups, trigger, hotkey = "k", inline = false, open, onOpenChange, placeholder = "Search or run a command", emptyLabel = "Nothing found", label = "Command palette", variant = "default", size, color, className }: CommandPaletteProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(false);
  const shown = open ?? own;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  useEffect(() => {
    if (!hotkey || inline) return;
    const press = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== hotkey.toLowerCase()) return;
      e.preventDefault();
      setOwn(!shown);
      onOpenChange?.(!shown);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [hotkey, inline, shown, onOpenChange]);

  const gooey = variant === "gooey" && !reduce;
  const box = cn("relative w-full max-w-xl rounded-2xl outline-none", variant === "glass" ? glass : !gooey && card);
  const back = gooey && (
    <span aria-hidden className={cn("absolute inset-0", !inline && "drop-shadow-2xl")}>
      <Goo id={id} blur={9} />
      <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
        {[0, 1].map((i) => <motion.span key={i} initial={{ scaleX: 0.1, scaleY: 0.1 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ scaleX: { type: "spring", stiffness: 220, damping: 18, delay: i * 0.1 }, scaleY: { type: "spring", stiffness: 220, damping: 18, delay: (1 - i) * 0.1 } }} className={cn("absolute inset-0 origin-top rounded-2xl", blob)} />)}
      </span>
    </span>
  );
  const rows = { groups, placeholder, emptyLabel, label, variant };
  const style = { ...tint(color), ...sized(size) };
  if (inline) return <div style={style} className={cn(box, className)}>{back}<Rows {...rows} focus={false} onDone={() => {}} /></div>;
  return (
    <Dialog.Root open={shown} onOpenChange={change}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <AnimatePresence>
        {shown && (
          <Dialog.Portal forceMount key="palette">
            <Dialog.Overlay forceMount asChild>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.18 }} className="fixed inset-0 z-50 bg-black/50" />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center p-4 pt-[14vh]">
              <Dialog.Content forceMount asChild aria-describedby={undefined}>
                <motion.div style={style} initial={reduce ? { opacity: 0 } : gooey ? { opacity: 1 } : { opacity: 0, y: -24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.97, transition: { duration: reduce ? 0 : 0.12 } }} transition={reduce ? still : { ...spring, opacity: { duration: 0.12 } }} className={cn("pointer-events-auto", box, !gooey && "shadow-2xl shadow-black/40", className)}>
                  <Dialog.Title className="sr-only">{label}</Dialog.Title>
                  {back}
                  <Rows {...rows} focus onDone={() => change(false)} />
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
