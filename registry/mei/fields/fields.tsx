"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { DropdownMenu, RadioGroup } from "radix-ui";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { MenuPanel, type MenuPanelVariant } from "@/registry/mei/menu-panel/menu-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import type { Size } from "@/registry/mei/tint/tint";

export const fieldBox = "h-8 w-full min-w-0 rounded-lg border border-transparent bg-foreground/6 px-2.5 text-sm text-foreground transition-colors placeholder:text-muted-foreground hover:bg-foreground/9 focus-within:bg-foreground/4 max-sm:text-base";
export type Choice = { value: string; label: string; icon?: React.ReactNode };
/** A menu's look for a component that has looks of its own. */
export const menuLook = (variant: string): MenuPanelVariant => (variant === "gooey" || variant === "glass" ? variant : "default");

/** On or off. The knob stretches on its way. */
export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  const reduce = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className={cn("flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50", on ? "justify-end bg-(--tint,var(--foreground))" : "justify-start bg-foreground/20", focusRing)}
    >
      <motion.span aria-hidden layout={!reduce} transition={reduce ? still : { type: "spring", stiffness: 520, damping: 30 }} style={{ borderRadius: 99 }} className={cn("h-4", pressed && !reduce ? "w-5" : "w-4", on ? "bg-(--tint-ink,var(--background))" : "bg-background")} />
    </button>
  );
}

/** One of a few choices, side by side. */
export function Segments({ value, onChange, options, label, gooey, disabled }: { value: string; onChange: (value: string) => void; options: Choice[]; label: string; gooey?: boolean; disabled?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <RadioGroup.Root value={value} onValueChange={onChange} aria-label={label} disabled={disabled} orientation="horizontal" className="relative flex w-fit max-w-full rounded-lg bg-foreground/6 p-0.5">
      <Glide on={value} gooey={gooey && !reduce} className="inset-y-0.5 rounded-md" />
      {options.map((option) => (
        <RadioGroup.Item key={option.value} value={option.value} data-glide={option.value} aria-label={option.label} title={option.icon ? option.label : undefined} className={cn("relative flex h-7 min-w-8 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-3.5", option.value === value ? [litInk, litFill, "in-data-glided:bg-transparent"] : "text-muted-foreground hover:text-foreground", focusRing)}>
          {option.icon ?? option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

/** One of many choices, in a menu. */
export function Pick({ value, onChange, options, label, placeholder = "Choose", look = "default", color, size, disabled, className }: { value?: string; onChange: (value: string) => void; options: Choice[]; label: string; placeholder?: string; look?: MenuPanelVariant; color?: string; size?: Size; disabled?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenu.Trigger disabled={disabled} aria-label={`${label}: ${current?.label ?? placeholder}`} className={cn(fieldBox, "flex cursor-pointer items-center gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0", focusRing, className)}>
        {current?.icon}
        <span className={cn("min-w-0 flex-1 truncate", !current && "text-muted-foreground")}>{current?.label ?? placeholder}</span>
        <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? still : spring} className="flex text-muted-foreground"><ChevronDown /></motion.span>
      </DropdownMenu.Trigger>
      <AnimatePresence>
        {open && (
          <DropdownMenu.Portal forceMount>
            <DropdownMenu.Content forceMount asChild align="start" sideOffset={6} collisionPadding={8} loop>
              <MenuPanel parts={DropdownMenu} items={options.map((option) => ({ label: option.label, checked: option.value === value, onSelect: () => onChange(option.value) }))} variant={look} color={color} size={size} className="max-h-(--radix-dropdown-menu-content-available-height) min-w-40 overflow-y-auto" />
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        )}
      </AnimatePresence>
    </DropdownMenu.Root>
  );
}

/** A number to type, to step with the arrow keys, or to change by pulling its `mark` sideways. */
export function NumberField({ value, onChange, label, mark, min = -Infinity, max = Infinity, step = 1, unit, disabled, className }: { value: number; onChange: (value: number) => void; label: string; mark?: React.ReactNode; min?: number; max?: number; step?: number; unit?: string; disabled?: boolean; className?: string }) {
  const [typed, setTyped] = useState<string>();
  const pull = useRef<{ x: number; value: number } | null>(null);
  const places = (String(step).split(".")[1] ?? "").length;
  const set = (next: number) => Number.isFinite(next) && onChange(Math.min(max, Math.max(min, Number((Math.round(next / step) * step).toFixed(places)))));
  const done = () => {
    if (typed !== undefined && typed.trim()) set(Number(typed.replace(",", ".")));
    setTyped(undefined);
  };
  return (
    <label className={cn(fieldBox, "flex cursor-text items-center gap-1.5 focus-within:ring-2 focus-within:ring-ring", disabled && "opacity-50", className)}>
      {mark != null && (
        <span
          aria-hidden
          onPointerDown={(e) => {
            if (disabled || e.button) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            pull.current = { x: e.clientX, value };
          }}
          onPointerMove={(e) => pull.current && set(pull.current.value + Math.round((e.clientX - pull.current.x) / 3) * step * (e.shiftKey ? 10 : 1))}
          onPointerUp={() => (pull.current = null)}
          onPointerCancel={() => (pull.current = null)}
          className="-ml-1 flex min-w-4 shrink-0 cursor-ew-resize touch-none justify-center px-1 text-xs text-muted-foreground select-none hover:text-foreground [&_svg]:size-3.5"
        >
          {mark}
        </span>
      )}
      <input
        aria-label={label}
        inputMode="decimal"
        disabled={disabled}
        value={typed ?? String(value)}
        onChange={(e) => setTyped(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={done}
        onKeyDown={(e) => {
          if (e.key === "Enter") done();
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          setTyped(undefined);
          set(value + step * (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1));
        }}
        className="w-full min-w-0 bg-transparent tabular-nums outline-none"
      />
      {unit && <span aria-hidden className="shrink-0 text-xs text-muted-foreground">{unit}</span>}
    </label>
  );
}
