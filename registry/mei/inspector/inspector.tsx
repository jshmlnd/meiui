"use client";

import { ChevronRight, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { card, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { fieldBox, menuLook, NumberField, Pick, Segments, Toggle, type Choice } from "@/registry/mei/fields/fields";
import { Fold } from "@/registry/mei/fold/fold";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: sections that fold, with a line between them.
 * cards: every section is a card.
 * tabs: one section at a time.
 * gooey: liquid marks and sliders.
 * glass: a see-through panel.
 */
export type InspectorVariant = "default" | "cards" | "tabs" | "gooey" | "glass";
export type InspectorValue = string | number | boolean;
export type InspectorRow = {
  /** Which value it changes. */
  name: string;
  label: string;
  /** Takes half of the width, so two fit beside each other. For number and color. */
  half?: boolean;
  disabled?: boolean;
} & (
  | { type: "number"; /** A letter or icon in the field, to pull sideways. */ mark?: React.ReactNode; min?: number; max?: number; step?: number; unit?: string }
  | { type: "slider"; min: number; max: number; step?: number; unit?: string }
  | { type: "color" | "toggle" | "text" }
  | { type: "select" | "segments"; options: Choice[] }
);
export type InspectorSection = { title: string; icon?: React.ReactNode; rows: InspectorRow[]; /** Starts folded. */ closed?: boolean };

export type InspectorProps = {
  sections: InspectorSection[];
  values: Record<string, InspectorValue>;
  onChange: (name: string, value: InspectorValue) => void;
  /** What values start as. A changed one then gets a button that puts it back. */
  defaults?: Record<string, InspectorValue>;
  /** What is being changed, shown at the top. */
  title?: string;
  icon?: React.ReactNode;
  /** How big the fields and letters are. */
  size?: Size;
  variant?: InspectorVariant;
  /** Any CSS color for what is on, and for sliders. */
  color?: string;
  className?: string;
};

function Slider({ value, onChange, label, min, max, step = 1, disabled, gooey }: { value: number; onChange: (value: number) => void; label: string; min: number; max: number; step?: number; disabled?: boolean; gooey: boolean }) {
  const share = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  return (
    <span className={cn("group/slide relative flex h-8 min-w-0 flex-1 items-center", gooey && "rounded-full has-focus-visible:ring-2 has-focus-visible:ring-ring")}>
      <span aria-hidden className={cn("absolute inset-x-0 overflow-hidden rounded-full bg-foreground/12 transition-[height] duration-200", gooey ? "h-4 group-active/slide:h-6" : "h-1.5 group-active/slide:h-2.5")}>
        <span className="absolute inset-y-0 left-0 rounded-full bg-(--tint,var(--foreground))" style={{ width: gooey ? `calc(${share * 100}% + ${(1 - share)} * var(--spacing) * 4)` : `${share * 100}%` }} />
      </span>
      {!gooey && <span aria-hidden className="absolute size-3.5 -translate-x-1/2 rounded-full border-2 border-(--tint,var(--foreground)) bg-background shadow transition-transform duration-200 group-hover/slide:scale-115 group-active/slide:scale-130 group-has-focus-visible/slide:ring-2 group-has-focus-visible/slide:ring-ring" style={{ left: `calc(${share * 100}% + ${0.5 - share} * var(--spacing) * 3.5)` }} />}
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="absolute inset-0 w-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />
    </span>
  );
}

function ColorField({ value, onChange, label, disabled }: { value: string; onChange: (value: string) => void; label: string; disabled?: boolean }) {
  const [typed, setTyped] = useState<string>();
  const done = () => {
    if (typed !== undefined && /^#?([\da-f]{3}|[\da-f]{6})$/i.test(typed.trim())) {
      const hex = typed.trim().replace("#", "");
      onChange(`#${hex.length === 3 ? hex.replace(/./g, "$&$&") : hex}`.toUpperCase());
    }
    setTyped(undefined);
  };
  return (
    <span className={cn(fieldBox, "flex items-center gap-2 px-1.5 focus-within:ring-2 focus-within:ring-ring", disabled && "opacity-50")}>
      <span className="relative size-5 shrink-0 overflow-hidden rounded-md border border-foreground/20 transition-colors duration-200" style={{ background: value }}>
        <input type="color" aria-label={`${label}, picker`} value={/^#[\da-f]{6}$/i.test(value) ? value : "#000000"} disabled={disabled} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute -inset-2 size-10 cursor-pointer opacity-0" />
      </span>
      <input aria-label={label} value={typed ?? value} disabled={disabled} spellCheck={false} onChange={(e) => setTyped(e.target.value)} onBlur={done} onKeyDown={(e) => e.key === "Enter" && done()} className="w-full min-w-0 bg-transparent uppercase tabular-nums outline-none" />
    </span>
  );
}

/** The properties of whatever is picked, to change in place. */
export function Inspector({ sections, values, onChange, defaults, title, icon, variant = "default", size, color, className }: InspectorProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [closed, setClosed] = useState(() => sections.filter((section) => section.closed).map((section) => section.title));
  const [tab, setTab] = useState(sections[0]?.title);
  const gooey = variant === "gooey";
  const tabs = variant === "tabs";
  const move = reduce ? still : spring;
  const current = sections.find((section) => section.title === tab) ?? sections[0];

  const field = (row: InspectorRow) => {
    const value = values[row.name];
    const set = (next: InspectorValue) => onChange(row.name, next);
    const base = { label: row.label, disabled: row.disabled };
    switch (row.type) {
      case "number": return <NumberField {...base} value={Number(value ?? 0)} onChange={set} mark={row.mark} min={row.min} max={row.max} step={row.step} unit={row.unit} />;
      case "slider": return (
        <span className="flex w-full items-center gap-2.5">
          <Slider {...base} gooey={gooey} value={Number(value ?? row.min)} onChange={set} min={row.min} max={row.max} step={row.step} />
          <NumberField label={`${row.label}, number`} disabled={row.disabled} value={Number(value ?? row.min)} onChange={set} min={row.min} max={row.max} step={row.step} unit={row.unit} className="w-22 shrink-0" />
        </span>
      );
      case "color": return <ColorField {...base} value={String(value ?? "")} onChange={set} />;
      case "toggle": return <span className="flex h-8 flex-1 items-center justify-end"><Toggle {...base} on={!!value} onChange={set} /></span>;
      case "segments": return <Segments {...base} value={String(value ?? "")} onChange={set} options={row.options} gooey={gooey} />;
      case "select": return <Pick {...base} value={String(value ?? "")} onChange={set} options={row.options} look={menuLook(variant)} color={color} size={size} />;
      default: return <input aria-label={row.label} disabled={row.disabled} value={String(value ?? "")} onChange={(e) => set(e.target.value)} className={cn(fieldBox, focusRing)} />;
    }
  };
  const rows = (section: InspectorSection) => (
    <div className="@container"><div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
      {section.rows.map((row) => {
        const changed = defaults && row.name in defaults && defaults[row.name] !== values[row.name];
        return (
          <div key={row.name} className={cn("group/line flex min-w-0 items-center gap-2", row.half ? "flex-col items-stretch gap-1" : "col-span-2")}>
            <span aria-hidden className={cn("flex shrink-0 items-center gap-1 text-xs text-muted-foreground", row.half ? "h-5" : "w-22 @max-[17rem]:w-14")}>
              <span className="truncate">{row.label}</span>
              <AnimatePresence initial={false}>
                {changed && <motion.span key="dot" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={move} className="size-1 shrink-0 rounded-full bg-(--tint,var(--foreground))" />}
              </AnimatePresence>
            </span>
            <span className="flex min-w-0 flex-1 items-center justify-end">{field(row)}</span>
            {changed && !row.half && <button type="button" aria-label={`Reset ${row.label}`} title="Reset" onClick={() => onChange(row.name, defaults[row.name])} className={cn(iconButton, "-mr-1.5 -ml-1 size-6 [&_svg]:size-3.5")}><RotateCcw /></button>}
          </div>
        );
      })}
    </div></div>
  );

  return (
    <section aria-label={title ?? "Properties"} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-2xl text-sm", variant === "glass" ? glass : card, className)}>
      {title && (
        <header className="flex h-12 shrink-0 items-center gap-2.5 border-b border-border px-4 [&_svg]:size-4">
          {icon && <span aria-hidden className="flex text-muted-foreground">{icon}</span>}
          <h3 className="truncate font-medium">{title}</h3>
        </header>
      )}
      {tabs && current && <div className="shrink-0 overflow-x-auto p-3 pb-0 [scrollbar-width:none]"><Segments label="Section" value={current.title} onChange={setTab} options={sections.map((section) => ({ value: section.title, label: section.title, icon: section.icon }))} /></div>}
      <div className={cn("min-h-0 flex-1 overflow-y-auto", variant === "cards" && "space-y-2 p-2.5", thinScroll)}>
        {tabs ? (
          <AnimatePresence initial={false} mode="popLayout">
            {current && (
              <motion.div key={current.title} initial={reduce ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : -24, transition: { duration: reduce ? 0 : 0.12 } }} transition={move} className="p-4 pt-3">
                <h4 className="mb-2 font-medium">{current.title}</h4>
                {rows(current)}
              </motion.div>
            )}
          </AnimatePresence>
        ) : sections.map((section) => {
          const open = !closed.includes(section.title);
          return (
            <div key={section.title} className={cn(variant === "cards" ? "rounded-xl border border-border bg-background/60" : "border-b border-border last:border-0")}>
              <button type="button" aria-expanded={open} aria-controls={`${id}-${section.title}`} onClick={() => setClosed(open ? [...closed, section.title] : closed.filter((one) => one !== section.title))} className={cn("flex h-10 w-full cursor-pointer items-center gap-2 rounded-xl px-4 text-left font-medium [&_svg]:size-4", variant === "cards" && "px-3", focusRing, "focus-visible:ring-inset")}>
                {section.icon && <span aria-hidden className="flex text-muted-foreground">{section.icon}</span>}
                {section.title}
                <motion.span aria-hidden initial={false} animate={{ rotate: open ? 90 : 0 }} transition={move} className="ml-auto flex text-muted-foreground"><ChevronRight /></motion.span>
              </button>
              <Fold open={open} id={`${id}-${section.title}`} className={cn("px-4 pb-4", variant === "cards" && "px-3 pb-3")}>{rows(section)}</Fold>
            </div>
          );
        })}
      </div>
    </section>
  );
}
