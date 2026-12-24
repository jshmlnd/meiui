"use client";

import { motion } from "motion/react";
import { Switch as Primitive } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

/**
 * default: the knob stretches on its way across.
 * fill: the color floods the switch from under the knob.
 * gooey: the knob leaves a drop behind that has to catch up.
 * icon: the knob rolls over, and its cross turns into a check.
 * outline: only an edge, with a knob that takes the color.
 */
export type SwitchVariant = "default" | "fill" | "gooey" | "icon" | "outline";

export type SwitchProps = Omit<React.ComponentProps<typeof Primitive.Root>, "children" | "asChild" | "color"> & {
  /** Text beside the switch. Without it, pass an aria-label. */
  label?: React.ReactNode;
  /** A second line under the label. */
  description?: React.ReactNode;
  variant?: SwitchVariant;
  size?: "sm" | "md" | "lg";
  /** Any CSS color for when it is on. */
  color?: string;
};

const sizes = { sm: { width: 36, height: 20 }, md: { width: 46, height: 26 }, lg: { width: 60, height: 34 } };
const PAD = 3;

/** An on/off switch. The knob widens while you press it. */
export function Switch({ label, description, variant = "default", size = "md", color, id, checked, defaultChecked = false, onCheckedChange, className, ...props }: SwitchProps) {
  const reduce = useReducedMotion();
  const ownId = useId();
  const boxId = id ?? ownId;
  const [inner, setInner] = useState(defaultChecked);
  const [pressed, setPressed] = useState(false);
  const on = checked ?? inner;
  const { width, height } = sizes[size];
  const knob = height - PAD * 2;
  const spare = width - PAD * 2 - knob; // how far the knob has to go
  const grow = pressed && !reduce ? knob * 0.22 : 0;
  const gooey = variant === "gooey";
  const outline = variant === "outline";

  // the front edge is quicker than the back edge, so the knob stretches on the way
  const ahead = { type: "spring" as const, stiffness: 620, damping: 34 };
  const behind = { type: "spring" as const, stiffness: gooey ? 210 : 300, damping: gooey ? 21 : 26 };
  const move = reduce ? { duration: 0 } : { left: on ? behind : ahead, right: on ? ahead : behind };
  const left = PAD + (on ? spare - grow : 0);
  const right = PAD + (on ? 0 : spare - grow);
  // white, except on the theme's own color, which may itself be white
  const face = outline ? (on ? "var(--primary)" : "color-mix(in oklab, var(--muted-foreground) 80%, transparent)") : on && !color ? "var(--primary-foreground)" : "#fff";

  return (
    <div style={tint(color)} className={cn("inline-flex max-w-full items-start gap-3 text-foreground", className)}>
      <Primitive.Root
        aria-describedby={description ? `${boxId}-text` : undefined}
        {...props}
        id={boxId}
        checked={on}
        onCheckedChange={(next) => {
          setInner(next);
          onCheckedChange?.(next);
        }}
        onPointerDown={(e) => {
          setPressed(true);
          props.onPointerDown?.(e);
        }}
        onPointerUp={(e) => {
          setPressed(false);
          props.onPointerUp?.(e);
        }}
        onPointerLeave={(e) => {
          setPressed(false);
          props.onPointerLeave?.(e);
        }}
        style={{ width, height, ...props.style }}
        className={cn(
          "peer relative shrink-0 cursor-pointer touch-manipulation rounded-full outline-none transition-colors duration-200 before:absolute before:-inset-2.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
          outline
            ? "border-2 border-[color-mix(in_oklab,var(--muted-foreground)_60%,transparent)] data-[state=checked]:border-primary"
            : cn("bg-[color-mix(in_oklab,var(--muted-foreground)_45%,var(--background))]", variant !== "fill" && "data-[state=checked]:bg-primary"),
        )}
      >
        {variant === "fill" && (
          <span aria-hidden className="absolute inset-0 overflow-hidden rounded-full">
            <motion.span
              className="absolute rounded-full bg-primary"
              // from under the knob, as wide as it takes to cover everything
              style={{ width: width * 2.2, height: width * 2.2, top: height / 2 - width * 1.1 }}
              initial={false}
              animate={{ left: (on ? width - PAD - knob / 2 : PAD + knob / 2) - width * 1.1, scale: on ? 1 : 0 }}
              transition={reduce ? { duration: 0 } : { duration: on ? 0.5 : 0.32, ease: [0.3, 0.8, 0.3, 1], left: { duration: 0.22 } }}
            />
          </span>
        )}
        {gooey && <Goo id={`${ownId}goo`} blur={knob / 6} />}
        <span aria-hidden className={cn("absolute", outline ? "-inset-0.5" : "inset-0")} style={gooey ? { filter: `url(#${ownId}goo)` } : undefined}>
          {gooey && (
            <motion.span
              className="absolute rounded-full"
              style={{ width: knob * 0.62, height: knob * 0.62, top: PAD + knob * 0.19 }}
              initial={false}
              animate={{ left: PAD + knob * 0.19 + (on ? spare : 0), backgroundColor: face }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 13, backgroundColor: { duration: 0.2 } }}
            />
          )}
          <motion.span
            className={cn("absolute flex items-center justify-center overflow-hidden rounded-full", !gooey && !outline && "shadow-[0_1px_4px_rgb(0_0_0/0.35)]")}
            style={{ top: PAD, height: knob }}
            initial={false}
            animate={{ left, right, backgroundColor: face }}
            transition={{ ...move, backgroundColor: { duration: reduce ? 0 : 0.2 } }}
          >
            {variant === "icon" && (
              <motion.svg viewBox="0 0 24 24" fill="none" stroke={!on ? "#52525B" : color ? "color-mix(in oklab, var(--primary) 70%, black)" : "var(--primary)"} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" className="size-[68%] shrink-0" initial={false} animate={{ rotate: on ? 360 : 0 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 22 }}>
                <motion.path initial={false} animate={{ d: on ? "M5 12.5L10 17.5" : "M7 7L17 17" }} transition={{ duration: reduce ? 0 : 0.25 }} />
                <motion.path initial={false} animate={{ d: on ? "M10 17.5L19 7.5" : "M7 17L17 7" }} transition={{ duration: reduce ? 0 : 0.25 }} />
              </motion.svg>
            )}
          </motion.span>
        </span>
      </Primitive.Root>
      {(label || description) && (
        <div className="grid min-w-0 gap-0.5 text-sm peer-disabled:opacity-50" style={{ paddingTop: Math.max(0, (height - 20) / 2) }}>
          {label && <label htmlFor={boxId} className="cursor-pointer font-medium select-none">{label}</label>}
          {description && <p id={`${boxId}-text`} className="text-pretty text-muted-foreground">{description}</p>}
        </div>
      )}
    </div>
  );
}
