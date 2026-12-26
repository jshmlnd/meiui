"use client";

import { Check, LoaderCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, bouncy, button, card, focusRing, glass, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { fieldBox, menuLook, NumberField, Pick, Segments, Toggle, type Choice } from "@/registry/mei/fields/fields";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: sections at the side, one at a time.
 * page: all sections below each other, with the side following along.
 * cards: all sections as cards, without a side.
 * gooey: a save bar that rises like a drop.
 * glass: a see-through panel.
 */
export type SettingsPanelVariant = "default" | "page" | "cards" | "gooey" | "glass";
export type SettingValue = string | number | boolean;
export type Setting = { name: string; label: string; description?: string; disabled?: boolean } & (
  | { type: "toggle" }
  | { type: "text"; placeholder?: string }
  | { type: "number"; min?: number; max?: number; step?: number; unit?: string }
  | { type: "select" | "segments"; options: Choice[] }
);
export type SettingsSection = { title: string; description?: string; icon?: React.ReactNode; settings: Setting[]; /** Shown below its settings, such as a button that deletes the account. */ children?: React.ReactNode };

export type SettingsPanelProps = {
  sections: SettingsSection[];
  /** The saved values, by the names of the settings. */
  values: Record<string, SettingValue>;
  /** Gets every value once Save is pressed. Return a promise to keep the bar busy; when it fails, its reason shows and nothing is lost. */
  onSave: (values: Record<string, SettingValue>) => unknown;
  /** Checks a value. The text it returns shows below the setting, and stops the saving. */
  validate?: (name: string, value: SettingValue) => string | undefined;
  /** What it is, read by screen readers. */
  label?: string;
  saveLabel?: string;
  /** How big the settings and letters are. */
  size?: Size;
  variant?: SettingsPanelVariant;
  /** Any CSS color for what is on, and the save button. */
  color?: string;
  className?: string;
};

/** The settings of an app, with a bar that comes up once something changed. */
export function SettingsPanel({ sections, values, onSave, validate, label = "Settings", saveLabel = "Save", variant = "default", size, color, className }: SettingsPanelProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<Record<string, SettingValue>>({});
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");
  const [error, setError] = useState("");
  const [picked, setPicked] = useState(sections[0]?.title);
  const gooey = variant === "gooey";
  const cards = variant === "cards";
  const page = variant === "page";
  const move = reduce ? still : spring;
  const changed = Object.keys(draft).filter((name) => draft[name] !== values[name]);
  const problems = Object.fromEntries(changed.map((name) => [name, validate?.(name, draft[name])]).filter(([, problem]) => problem));
  const current = sections.find((section) => section.title === picked) ?? sections[0];
  const bar = changed.length > 0 || state !== "idle";

  const save = async () => {
    if (state === "busy" || Object.keys(problems).length) return;
    setError("");
    setState("busy");
    try {
      await onSave({ ...values, ...draft });
      setDraft({});
      setState("saved");
      setTimeout(() => setState((now) => (now === "saved" ? "idle" : now)), 1300);
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : "It could not be saved. Try again.");
      setState("idle");
    }
  };

  const control = (setting: Setting) => {
    const value = draft[setting.name] ?? values[setting.name];
    const base = { label: setting.label, disabled: setting.disabled || state === "busy" };
    const set = (next: SettingValue) => setDraft({ ...draft, [setting.name]: next });
    switch (setting.type) {
      case "toggle": return <Toggle {...base} on={!!value} onChange={set} />;
      case "number": return <NumberField {...base} value={Number(value ?? 0)} onChange={set} min={setting.min} max={setting.max} step={setting.step} unit={setting.unit} className="w-28" />;
      case "segments": return <Segments {...base} value={String(value ?? "")} onChange={set} options={setting.options} gooey={gooey} />;
      case "select": return <Pick {...base} value={String(value ?? "")} onChange={set} options={setting.options} look={menuLook(variant)} color={color} size={size} className="w-44" />;
      default: return <input aria-label={setting.label} aria-invalid={!!problems[setting.name] || undefined} aria-describedby={problems[setting.name] ? `${id}-${setting.name}` : undefined} disabled={base.disabled} placeholder={setting.placeholder} value={String(value ?? "")} onChange={(e) => set(e.target.value)} className={cn(fieldBox, "h-9 w-56 max-w-full disabled:opacity-50 max-sm:w-full", problems[setting.name] && "border-destructive", focusRing)} />;
    }
  };
  const body = (section: SettingsSection) => (
    <>
      <h3 className="text-base font-semibold tracking-tight">{section.title}</h3>
      {section.description && <p className="mt-0.5 text-pretty text-muted-foreground">{section.description}</p>}
      <div className="mt-2 divide-y divide-border">
        {section.settings.map((setting) => (
          <div key={setting.name} className={cn("flex items-center justify-between gap-x-6 gap-y-2 py-3.5", setting.type !== "toggle" && "max-sm:flex-col max-sm:items-stretch")}>
            <div className="min-w-0">
              <p aria-hidden className="flex items-center gap-2 font-medium">
                {setting.label}
                <AnimatePresence initial={false}>{changed.includes(setting.name) && <motion.span key="dot" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={reduce ? still : bouncy} className="size-1.5 rounded-full bg-(--tint,var(--foreground))" />}</AnimatePresence>
              </p>
              {setting.description && <p className="text-pretty text-muted-foreground">{setting.description}</p>}
              {problems[setting.name] && <motion.p id={`${id}-${setting.name}`} role="alert" initial={reduce ? false : { x: -6 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 700, damping: 10 }} className="text-destructive">{problems[setting.name]}</motion.p>}
            </div>
            <div className="flex shrink-0 max-sm:shrink">{control(setting)}</div>
          </div>
        ))}
      </div>
      {section.children && <div className="mt-3">{section.children}</div>}
    </>
  );

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("relative flex w-full min-w-0 overflow-hidden text-sm max-sm:flex-col", cards ? "rounded-2xl" : ["rounded-2xl", variant === "glass" ? glass : card], className)}>
      {!cards && (
        <nav aria-label="Sections" className="shrink-0 border-border p-2 max-sm:overflow-x-auto max-sm:border-b max-sm:[scrollbar-width:none] sm:w-44 sm:border-r">
          <div className="relative flex gap-0.5 max-sm:hidden sm:flex-col">
            <Glide on={current?.title} axis="y" gooey={gooey && !reduce} className={gooey ? "rounded-full" : "rounded-lg"} />
            {sections.map((section) => tab(section, true))}
          </div>
          <div className="flex w-max gap-0.5 sm:hidden">{sections.map((section) => tab(section, false))}</div>
        </nav>
      )}
      <div
        id={`${id}-body`}
        tabIndex={page || cards ? 0 : undefined}
        onScroll={(e) => {
          if (!page) return;
          const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
          const parts = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-section]")];
          const at = scrollTop + clientHeight >= scrollHeight - 4 ? parts.at(-1) : parts.findLast((part) => part.offsetTop <= scrollTop + clientHeight * 0.3);
          if (at) setPicked(at.dataset.section!);
        }}
        className={cn("relative min-h-0 min-w-0 flex-1 overflow-y-auto pb-18 outline-none", cards ? "space-y-3" : "p-5 pb-20", thinScroll)}
      >
        {page || cards ? sections.map((section) => <div key={section.title} data-section={section.title} className={cn(cards ? [card, "rounded-2xl p-5"] : "pb-8 last:pb-2")}>{body(section)}</div>) : (
          <AnimatePresence initial={false} mode="popLayout">
            {current && <motion.div key={current.title} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -10, transition: { duration: reduce ? 0 : 0.1 } }} transition={move}>{body(current)}</motion.div>}
          </AnimatePresence>
        )}
      </div>
      {gooey && !reduce && (
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 overflow-hidden" style={{ filter: `url(#${id})` }}>
          <Goo id={id} blur={8} />
          <span className="absolute inset-x-0 -bottom-6 h-5 bg-foreground" />
          <motion.span initial={false} animate={bar ? { y: 0, scaleX: 1 } : { y: 90, scaleX: 0.25 }} transition={{ type: "spring", stiffness: 190, damping: 16 }} className="absolute inset-x-3 bottom-3 h-13 rounded-full bg-foreground sm:left-47" />
        </span>
      )}
      <AnimatePresence>
        {bar && (
          <motion.div
            key="bar"
            initial={reduce ? { opacity: 0 } : { opacity: gooey ? 0 : 1, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : 80, transition: { duration: reduce ? 0 : 0.2 } }}
            transition={reduce ? still : gooey ? { ...bouncy, stiffness: 190, damping: 16 } : { ...spring, damping: 24 }}
            role="group"
            aria-label="Changes"
            className={cn("absolute inset-x-3 bottom-3 z-10 flex h-13 items-center gap-2 pr-2 pl-4", !cards && "sm:left-47", gooey ? "rounded-full text-background" : "rounded-2xl bg-foreground text-background shadow-xl shadow-black/25", gooey && reduce && "bg-foreground")}
          >
            <span role={error ? "alert" : "status"} className="min-w-0 flex-1 truncate">{error || (state === "saved" ? "All saved" : `${changed.length} unsaved ${changed.length === 1 ? "change" : "changes"}`)}</span>
            {state !== "saved" && <button type="button" disabled={state === "busy"} onClick={() => { setDraft({}); setError(""); }} className={cn(button, quiet, "h-9 bg-background/12 text-background hover:bg-background/20", gooey && "rounded-full")}>Undo</button>}
            <button type="button" disabled={state !== "idle" || Object.keys(problems).length > 0} aria-busy={state === "busy"} onClick={save} className={cn(button, accent, !color && "bg-background text-foreground", "min-w-18 disabled:opacity-60", state === "saved" && "disabled:opacity-100", gooey && "rounded-full")}>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span key={state} initial={reduce ? false : { y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : -14, opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={move} className="flex">{state === "busy" ? <LoaderCircle aria-label="Saving" className="animate-spin" /> : state === "saved" ? <Check aria-label="Saved" /> : saveLabel}</motion.span>
              </AnimatePresence>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );

  function tab(section: SettingsSection, side: boolean) {
    const on = section === current;
    return (
      <button
        key={section.title}
        type="button"
        data-glide={side ? section.title : undefined}
        aria-current={on || undefined}
        onClick={() => {
          setPicked(section.title);
          if (page) document.getElementById(`${id}-body`)?.querySelector(`[data-section="${CSS.escape(section.title)}"]`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        }}
        className={cn("relative flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left font-medium whitespace-nowrap transition-colors [&_svg]:size-4 [&_svg]:shrink-0", gooey && "rounded-full px-3.5", on ? [litInk, litFill, side && "in-data-glided:bg-transparent"] : "text-muted-foreground hover:text-foreground", focusRing)}
      >
        {section.icon && <span aria-hidden className="flex">{section.icon}</span>}
        <span className="truncate">{section.title}</span>
      </button>
    );
  }
}
