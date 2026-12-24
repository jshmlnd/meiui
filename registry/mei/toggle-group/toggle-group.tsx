"use client";

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ToggleGroup as Primitive } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

/**
 * default: a pill that stretches over to the next option; neighbors that are both on join up.
 * gooey: a liquid blob that leaves a drop behind.
 * underline: a line that stretches from one option to the next.
 * keys: keycaps that stay down while they are on.
 * expand: icons that open up to show their label. Needs an icon on every item.
 */
export type ToggleGroupVariant = "default" | "gooey" | "underline" | "keys" | "expand";
export type ToggleGroupItem = { value: string; label: string; icon?: React.ReactNode; disabled?: boolean };

export type ToggleGroupProps = {
  items: ToggleGroupItem[];
  /** What the options are for, read by screen readers. */
  label: string;
  variant?: ToggleGroupVariant;
  /** Shows only the icons. Screen readers still get the labels. */
  hideLabels?: boolean;
  disabled?: boolean;
  /** Any CSS color for what is on. Its label turns black or white to suit. */
  color?: string;
  className?: string;
} & (
  | {
      type?: "single";
      value?: string;
      defaultValue?: string;
      /** Gets an empty string when the option is turned off. */
      onValueChange?: (value: string) => void;
      /** Keeps one option on: clicking it again does nothing. */
      required?: boolean;
    }
  | { type: "multiple"; value?: string[]; defaultValue?: string[]; onValueChange?: (value: string[]) => void; required?: boolean }
);

type Box = { left: number; right: number };
const GAP = 4;
const still = { duration: 0 };
const bouncy = "ease-[cubic-bezier(0.3,1.5,0.5,1)]";

/** The shape behind an option. Its two edges travel on their own springs, so it stretches on the way and snaps shut. */
function Marker({ box, variant, joined }: { box: Box; variant: ToggleGroupVariant; joined: [boolean, boolean] }) {
  const reduce = useReducedMotion();
  const gooey = variant === "gooey";
  const left = useMotionValue(box.left);
  const right = useMotionValue(box.right);
  const drop = useMotionValue((box.left + box.right) / 2);
  const width = useTransform(() => Math.max(0, right.get() - left.get()));
  // pulled long, it gets thin
  const scaleY = useTransform(() => (gooey ? Math.max(0.6, Math.min(1, (box.right - box.left) / Math.max(1, width.get()))) : 1));

  useEffect(() => {
    const ahead = { type: "spring" as const, stiffness: 520, damping: gooey ? 26 : 36 };
    const behind = { type: "spring" as const, stiffness: gooey ? 200 : 260, damping: gooey ? 19 : 28 };
    const forward = box.left > left.get();
    const running = [
      animate(left, box.left, reduce ? still : forward ? behind : ahead),
      animate(right, box.right, reduce ? still : forward ? ahead : behind),
      animate(drop, (box.left + box.right) / 2, reduce ? still : { type: "spring", stiffness: 90, damping: 15 }),
    ];
    return () => running.forEach((run) => run.stop());
  }, [box.left, box.right, drop, gooey, left, reduce, right]);

  const round = (on: boolean) => (on ? 2 : 10);
  return (
    <>
      <motion.span
        style={{ x: left, width, scaleY }}
        initial={{ opacity: 0, scaleX: reduce ? 1 : 0.6 }}
        animate={{
          opacity: 1,
          scaleX: 1,
          ...(variant === "default" && { borderTopLeftRadius: round(joined[0]), borderBottomLeftRadius: round(joined[0]), borderTopRightRadius: round(joined[1]), borderBottomRightRadius: round(joined[1]) }),
        }}
        exit={{ opacity: 0, scaleX: reduce ? 1 : 0.6, transition: { duration: reduce ? 0 : 0.14 } }}
        transition={reduce ? still : { type: "spring", stiffness: 480, damping: 28, opacity: { duration: 0.12 } }}
        className={cn("absolute left-0 bg-primary", variant === "underline" ? "bottom-0 h-0.5 rounded-full" : "inset-y-1", gooey && "rounded-full")}
      />
      {gooey && (
        <motion.span style={{ x: drop }} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={reduce ? still : { duration: 0.2 }} className="absolute inset-y-2.5 left-0 -ml-2.5 w-5 rounded-full bg-primary" />
      )}
    </>
  );
}

/** A row of options, one or several of which are on. Arrow keys move between them. */
export function ToggleGroup(props: ToggleGroupProps) {
  const { items, label, variant = "default", hideLabels = false, disabled, required, color, className } = props;
  const multiple = props.type === "multiple";
  const id = useId();
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<string[]>(() => [props.defaultValue ?? []].flat().filter(Boolean));
  const [boxes, setBoxes] = useState<Record<string, Box>>();
  const selected = props.value === undefined ? own : [props.value].flat().filter(Boolean);
  const moves = variant === "default" || variant === "gooey" || variant === "underline";

  const change = (next: string | string[]) => {
    const list = [next].flat().filter(Boolean);
    if (required && !list.length) return;
    setOwn(list);
    if (props.type === "multiple") props.onValueChange?.(list);
    else props.onValueChange?.(list[0] ?? "");
  };

  const order = items.map((item) => item.value).join("\n");
  useEffect(() => {
    if (!moves) return;
    const buttons = [...root.current!.querySelectorAll<HTMLElement>("[data-value]")];
    const observer = new ResizeObserver(() => setBoxes(Object.fromEntries(buttons.map((b) => [b.dataset.value, { left: b.offsetLeft, right: b.offsetLeft + b.offsetWidth }]))));
    [root.current!, ...buttons].forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [moves, order, hideLabels]);

  const on = (i: number) => !!items[i] && selected.includes(items[i].value);
  const markers = items.flatMap((item, i) => {
    const box = boxes?.[item.value];
    if (!box || !on(i)) return [];
    const joined: [boolean, boolean] = [multiple && on(i - 1), multiple && on(i + 1)];
    const reach = variant === "default" ? GAP / 2 - 0.5 : 0; // joined neighbors meet in the middle of the gap, a hairline apart
    return [<Marker key={`${variant}-${multiple ? item.value : "one"}`} variant={variant} joined={joined} box={{ left: box.left - (joined[0] ? reach : 0), right: box.right + (joined[1] ? reach : 0) }} />];
  });

  const shared = {
    ref: root,
    "aria-label": label,
    disabled,
    className: cn(
      "relative flex w-fit max-w-full overflow-x-auto [scrollbar-width:none]",
      variant === "underline" ? "border-b border-border" : variant === "keys" ? "gap-1.5 px-0.5 pt-0.5 pb-1.5" : "rounded-[14px] border border-border bg-muted/60 p-1",
      (variant === "gooey" || variant === "expand") && "rounded-full",
      className,
    ),
    style: { ...tint(color), gap: variant === "keys" ? undefined : GAP },
  };

  const content = (
    <>
      {moves && (
        <span aria-hidden className="pointer-events-none absolute inset-0" style={variant === "gooey" ? { filter: `url(#${id})` } : undefined}>
          <AnimatePresence initial={false}>{markers}</AnimatePresence>
        </span>
      )}
      {variant === "gooey" && (
        <svg aria-hidden className="absolute size-0">
          <filter id={id} x="-10%" y="-50%" width="120%" height="200%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </svg>
      )}
      {items.map((item, i) => {
        const active = on(i);
        const bare = hideLabels && !!item.icon;
        return (
          <Primitive.Item
            key={item.value}
            value={item.value}
            data-value={item.value}
            disabled={item.disabled}
            aria-label={item.label}
            className={cn(
              "relative flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] px-3.5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors duration-200 select-none",
              "hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none [&_svg]:size-4",
              bare && "w-10 px-0",
              variant === "underline" ? "data-[state=on]:text-foreground" : "data-[state=on]:text-primary-foreground",
              // until the marker has been measured, and where there is none
              moves && !boxes && variant !== "underline" && "data-[state=on]:bg-primary",
              variant === "gooey" && "rounded-full",
              variant === "expand" && "rounded-full px-3 transition-[color,background-color] data-[state=on]:bg-primary",
              variant === "keys" && [
                "rounded-lg border border-border bg-card shadow-[0_4px_0_0_var(--border)] transition-[translate,box-shadow,color,background-color]", bouncy,
                "active:translate-y-1 active:shadow-[0_0px_0_0_var(--border)] data-[state=on]:translate-y-[3px] data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:shadow-[0_1px_0_0_var(--border)]",
              ],
            )}
          >
            {item.icon && (
              <motion.span aria-hidden initial={false} animate={{ scale: active && !reduce ? [0.7, 1.18, 1] : 1 }} transition={reduce ? still : { duration: 0.32 }} className="flex">
                {item.icon}
              </motion.span>
            )}
            {!bare &&
              (variant === "expand" && item.icon ? (
                <span className={cn("grid opacity-0 transition-[grid-template-columns,opacity] duration-300 motion-reduce:transition-none", bouncy, active ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr]")}>
                  <span className="min-w-0 overflow-hidden"><span className="pl-2">{item.label}</span></span>
                </span>
              ) : (
                <span className={cn(item.icon && "pl-2")}>{item.label}</span>
              ))}
          </Primitive.Item>
        );
      })}
    </>
  );

  return multiple ? (
    <Primitive.Root type="multiple" value={selected} onValueChange={change} {...shared}>{content}</Primitive.Root>
  ) : (
    <Primitive.Root type="single" value={selected[0] ?? ""} onValueChange={change} {...shared}>{content}</Primitive.Root>
  );
}
