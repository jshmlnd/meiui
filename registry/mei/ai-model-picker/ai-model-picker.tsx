"use client";

import { Command } from "cmdk";
import { Check, ChevronDown, Search, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useSpring, useTransform, type MotionValue } from "motion/react";
import { Popover } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a list to search that springs from the button.
 * gooey: a liquid drop that spreads into the list.
 * cards: models side by side, dealt out one after the other.
 * wheel: a drum to turn with the wheel, a finger or the arrow keys.
 */
export type AIModelPickerVariant = "default" | "gooey" | "cards" | "wheel";
export type AIModel = {
  /** Differs for every model. */
  id: string;
  name: string;
  /** Who makes it. Models with the same one are listed together. */
  provider?: string;
  description?: string;
  icon?: React.ReactNode;
  /** A short word after the name, such as "New". */
  badge?: string;
  disabled?: boolean;
};

export type AIModelPickerProps = {
  models: AIModel[];
  /** The chosen model's id. */
  value?: string;
  /** The first model if left out. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** What is picked, read by screen readers. */
  label?: string;
  /** Shows a field to search by name, provider and description. `wheel` has none. */
  search?: boolean;
  disabled?: boolean;
  /** How big the button and the list are. */
  size?: Size;
  variant?: AIModelPickerVariant;
  /** Any CSS color for the model under the pointer. Its text turns black or white to suit. */
  color?: string;
  /** Merged onto the button. */
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 480, damping: 32 };
const still = { duration: 0 };
const origin = "origin-(--radix-popover-content-transform-origin)";
const lit = "bg-(--tint,color-mix(in_oklab,var(--foreground)_10%,transparent))";

function About({ model, on }: { model: AIModel; on: boolean }) {
  return (
    <>
      <span aria-hidden className="relative grid size-8 shrink-0 place-items-center rounded-lg bg-foreground/7 [&_svg]:size-4">{model.icon ?? <Sparkles />}</span>
      <span className="relative min-w-0 flex-1 text-left">
        <span className="flex items-center gap-2 font-medium">
          <span className="truncate">{model.name}</span>
          {model.badge && <span className="shrink-0 rounded-full bg-current/12 px-1.5 text-[calc(var(--text-xs)-1px)] leading-4.5">{model.badge}</span>}
        </span>
        {model.description && <span className="block truncate text-xs opacity-65">{model.description}</span>}
      </span>
      <motion.span aria-hidden initial={false} animate={{ scale: on ? 1 : 0 }} transition={spring} className="relative flex shrink-0 [&_svg]:size-4"><Check /></motion.span>
    </>
  );
}

/** The models as a list or as cards, with a field that filters them. */
function List({ models, current, search, label, cards, delay, onPick }: { models: AIModel[]; current?: AIModel; search: boolean; label: string; cards: boolean; delay: number; onPick: (id: string) => void }) {
  const id = useId();
  const reduce = useReducedMotion();
  const [near, setNear] = useState(current?.id ?? "");
  const providers = [...new Set(models.map((model) => model.provider))];
  return (
    <Command label={label} value={near} onValueChange={setNear} loop filter={(value, query, keywords = []) => (keywords.join(" ").toLowerCase().includes(query.trim().toLowerCase()) ? 1 : 0)} className="relative outline-none" tabIndex={search ? undefined : 0}>
      <div className={cn("mb-1 flex items-center gap-2.5 border-b border-border px-3 pb-1", !search && "sr-only")}>
        <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <Command.Input placeholder="Search models" readOnly={!search} className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground max-sm:text-base" />
      </div>
      <Command.List className="max-h-[min(24rem,calc(var(--radix-popover-content-available-height)-4rem))] scroll-py-8 overflow-y-auto overscroll-contain [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin]">
        <Command.Empty className="py-8 text-center text-sm text-muted-foreground">No model found</Command.Empty>
        {providers.map((provider) => (
          <Command.Group key={provider ?? ""} heading={provider} className={cn("[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground", cards && "[&_[cmdk-group-items]]:grid [&_[cmdk-group-items]]:grid-cols-1 [&_[cmdk-group-items]]:gap-1.5 [&_[cmdk-group-items]]:p-1 sm:[&_[cmdk-group-items]]:grid-cols-2")}>
            {models.map((model, i) => {
              const on = near === model.id;
              return model.provider !== provider ? null : (
                <Command.Item key={model.id} value={model.id} keywords={[model.name, model.provider ?? "", model.description ?? ""]} disabled={model.disabled} onSelect={() => onPick(model.id)} className="cursor-pointer rounded-xl text-sm outline-none select-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-40">
                  <motion.div
                    initial={reduce ? false : cards ? { opacity: 0, y: 30, rotate: i % 2 ? 5 : -5, scale: 0.85 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                    transition={reduce ? still : { type: "spring", stiffness: 360, damping: 26, delay: delay + i * (cards ? 0.045 : 0.025) }}
                    className={cn("relative flex items-center gap-2.5 rounded-xl px-2.5 py-2", cards && "h-full border border-border p-3", on && "text-(--tint-ink,inherit)")}
                  >
                    {on && <motion.span aria-hidden layoutId={reduce ? undefined : id} transition={spring} className={cn("absolute inset-0 rounded-xl", lit)} />}
                    <About model={model} on={model === current} />
                  </motion.div>
                </Command.Item>
              );
            })}
          </Command.Group>
        ))}
      </Command.List>
    </Command>
  );
}

const ROW = 44;
const TURN = 24; // degrees between two models on the drum
const radius = (row: number) => row / 2 / Math.tan((TURN / 2) * (Math.PI / 180));

function Spoke({ row, model, i, turn, id, near, onPick }: { row: number; model: AIModel; i: number; turn: MotionValue<number>; id: string; near: boolean; onPick: () => void }) {
  const transform = useTransform(turn, (at) => `rotateX(${(at - i) * TURN}deg) translateZ(${radius(row)}px)`);
  const opacity = useTransform(turn, (at) => Math.max(0, 1 - Math.abs(at - i) / 3.4));
  const visibility = useTransform(turn, (at) => (Math.abs(at - i) > 3.4 ? "hidden" : "visible"));
  return (
    <motion.div id={id} role="option" aria-selected={near} aria-disabled={model.disabled || undefined} onClick={onPick} style={{ transform, opacity, visibility, height: row }} className={cn("absolute inset-x-1 top-1/2 -mt-5.5 flex cursor-pointer items-center justify-center gap-2.5 px-3 text-sm backface-hidden select-none [&_svg]:size-4", near ? "font-medium text-(--tint-ink,var(--foreground))" : "text-muted-foreground", model.disabled && "cursor-not-allowed line-through")}>
      <span aria-hidden className="flex shrink-0">{model.icon ?? <Sparkles />}</span>
      <span className="truncate">{model.name}</span>
      {model.badge && <span className="shrink-0 rounded-full bg-current/12 px-1.5 text-[calc(var(--text-xs)-1px)] leading-4.5">{model.badge}</span>}
    </motion.div>
  );
}

function Wheel({ row, models, current, label, onPick }: { row: number; models: AIModel[]; current?: AIModel; label: string; onPick: (id: string) => void }) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(Math.max(0, models.findIndex((model) => model === current)));
  const turn = useSpring(at, reduce ? { duration: 0 } : { stiffness: 260, damping: 26 });
  const grabbed = useRef(at);
  const moved = useRef(false);
  const to = (i: number) => {
    const next = Math.max(0, Math.min(models.length - 1, i));
    setAt(next);
    turn.set(next);
  };
  const pick = (i: number) => (models[i].disabled ? to(i) : onPick(models[i].id));

  // the page would scroll along, unless the listener may stop it
  const step = useRef(to);
  useEffect(() => {
    step.current = to;
  });
  useEffect(() => {
    const el = box.current!;
    let sum = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      sum += e.deltaMode ? e.deltaY * 30 : e.deltaY;
      if (Math.abs(sum) < 50) return;
      step.current(Math.round(turn.get()) + Math.sign(sum));
      sum = 0;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [turn]);

  return (
    <motion.div
      ref={box}
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${id}-${at}`}
      tabIndex={0}
      onKeyDown={(e) => {
        const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: models.length - 1 }[e.key];
        if (next !== undefined) to(next);
        else if (e.key === "Enter" || e.key === " ") pick(at);
        else return;
        e.preventDefault();
      }}
      onPanStart={() => {
        grabbed.current = turn.get();
        moved.current = true;
      }}
      onPan={(_, { offset }) => turn.set(Math.max(-0.4, Math.min(models.length - 0.6, grabbed.current - offset.y / row)))}
      onPanEnd={(_, { offset, velocity }) => {
        to(Math.round(grabbed.current - (offset.y + velocity.y * 0.12) / row));
        setTimeout(() => (moved.current = false)); // the click that ends a drag picks nothing
      }}
      className="relative h-52 touch-none overflow-hidden rounded-xl outline-none perspective-[600px]"
    >
      <span aria-hidden className={cn("absolute inset-x-1 top-1/2 -mt-5.5 h-11 rounded-xl", lit)} />
      <div className="absolute inset-0 transform-3d" style={{ transform: `translateZ(-${radius(row)}px)` }}>
        {models.map((model, i) => <Spoke key={model.id} row={row} id={`${id}-${i}`} model={model} i={i} turn={turn} near={i === at} onPick={() => !moved.current && pick(i)} />)}
      </div>
    </motion.div>
  );
}

/** A button that shows the chosen AI model and opens the others. */
export function AIModelPicker({ models, value, defaultValue, onValueChange, label = "AI model", search = true, disabled = false, variant = "default", size = "md", color, className }: AIModelPickerProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState(defaultValue ?? models[0]?.id);
  const current = models.find((model) => model.id === (value ?? own));
  const gooey = variant === "gooey" && !reduce;
  const pick = (next: string) => {
    setOwn(next);
    if (next !== current?.id) onValueChange?.(next);
    setOpen(false);
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        disabled={disabled}
        style={sized(size)}
        aria-label={current ? `${label}: ${current.name}` : label}
        className={cn("flex h-9 w-fit max-w-full cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=open]:bg-foreground/8 motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0", className)}
      >
        {/* the new model rolls in over the old one */}
        <span className="relative flex min-w-0">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={current?.id ?? ""} initial={reduce ? false : { y: 14, opacity: 0, filter: "blur(4px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={reduce ? { opacity: 0, transition: still } : { y: -14, opacity: 0, filter: "blur(4px)" }} transition={spring} className="flex min-w-0 items-center gap-2">
              <span aria-hidden className="flex shrink-0">{current?.icon ?? <Sparkles />}</span>
              <span className="truncate">{current?.name ?? "Pick a model"}</span>
            </motion.span>
          </AnimatePresence>
        </span>
        <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? still : spring} className="flex text-muted-foreground"><ChevronDown /></motion.span>
      </Popover.Trigger>
      <AnimatePresence>
        {open && (
          <Popover.Portal forceMount>
            <Popover.Content forceMount asChild align="start" sideOffset={8} collisionPadding={8} aria-label={label}>
              <motion.div
                style={{ ...tint(color), ...sized(size) }}
                initial={reduce ? { opacity: 0 } : gooey ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.94, transition: { duration: reduce ? 0 : 0.12 } }}
                transition={reduce ? still : { ...spring, damping: 28, opacity: { duration: 0.1 } }}
                className={cn("z-50 max-w-[calc(100vw-1rem)] rounded-2xl p-1.5 text-popover-foreground outline-none", origin, variant === "cards" ? "w-128" : variant === "wheel" ? "w-64" : "w-80", !gooey && "border border-border bg-popover shadow-2xl shadow-black/40")}
              >
                {gooey && (
                  <span aria-hidden className="absolute inset-0 drop-shadow-2xl">
                    <Goo id={id} blur={8} />
                    <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
                      {[0, 1].map((i) => <motion.span key={i} initial={{ scaleX: 0.1, scaleY: 0.05 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ scaleX: { type: "spring", stiffness: 250, damping: 18, delay: i * 0.12 }, scaleY: { type: "spring", stiffness: 250, damping: 18, delay: (1 - i) * 0.12 } }} className={cn("absolute inset-0 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_8%,var(--popover))]", origin)} />)}
                    </span>
                  </span>
                )}
                {variant === "wheel" ? <Wheel row={ROW * scaleOf[size]} models={models} current={current} label={label} onPick={pick} /> : <List models={models} current={current} search={search} label={label} cards={variant === "cards"} delay={gooey ? 0.14 : 0} onPick={pick} />}
              </motion.div>
            </Popover.Content>
          </Popover.Portal>
        )}
      </AnimatePresence>
    </Popover.Root>
  );
}
