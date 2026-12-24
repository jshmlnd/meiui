"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

/**
 * ring: an arc that stretches and shrinks as it turns.
 * dots: three dots that jump one after the other.
 * bars: bars that rise and fall like a sound.
 * gooey: drops that circle, melt together and part again.
 * orbit: two dots that circle at their own speed.
 * grid: nine squares with a wave running through them.
 */
export type SpinnerVariant = "ring" | "dots" | "bars" | "gooey" | "orbit" | "grid";

export type SpinnerProps = {
  variant?: SpinnerVariant;
  /** Width and height in px. */
  size?: number;
  /** 2 is twice as fast. */
  speed?: number;
  /** Any CSS color. It takes the color of the text around it when left out. */
  color?: string;
  /** Read by screen readers. Pass an empty string where the text beside it already says so. */
  label?: string;
  className?: string;
};

/** Shows that something is going on. With reduced motion it only fades in and out. */
export function Spinner({ variant = "ring", size = 32, speed = 1, color, label = "Loading", className }: SpinnerProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const loop = (seconds: number, more?: object) => ({ duration: seconds / speed, repeat: Infinity, ...more });
  const wait = (seconds: number) => ({ delay: seconds / speed });
  const go = <T,>(animate: T) => (reduce ? undefined : animate);

  const drawings: Record<SpinnerVariant, React.ReactNode> = {
    ring: (
      <motion.svg viewBox="0 0 32 32" fill="none" className="size-full" animate={go({ rotate: 360 })} transition={loop(1.6, { ease: "linear" })}>
        <circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="3.5" opacity="0.18" />
        <motion.circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" initial={{ pathLength: 0.28, rotate: 0 }} animate={go({ pathLength: [0.08, 0.7, 0.08], rotate: [0, 110, 360] })} transition={loop(1.6, { ease: "easeInOut" })} />
      </motion.svg>
    ),
    dots: (
      <span className="flex size-full items-center justify-between">
        {[0, 1, 2].map((i) => <motion.span key={i} className="aspect-square w-[26%] rounded-full bg-current" animate={go({ y: ["0%", "-90%", "0%"], scaleY: [0.8, 1.1, 0.8] })} transition={loop(0.75, { ease: "easeInOut", repeatDelay: 0.25 / speed, ...wait(i * 0.12) })} />)}
      </span>
    ),
    bars: (
      <span className="flex size-full items-center justify-between">
        {[0, 1, 2, 3].map((i) => <motion.span key={i} className="h-full w-[16%] rounded-full bg-current" initial={{ scaleY: 0.35 }} animate={go({ scaleY: [0.35, 1, 0.35] })} transition={loop(0.9, { ease: "easeInOut", ...wait(i * 0.13) })} />)}
      </span>
    ),
    gooey: (
      <>
        <Goo id={id} blur={size / 14} />
        <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
          <span className="absolute top-1/2 left-1/2 size-[38%] -translate-1/2 rounded-full bg-current" />
          {[0, 1, 2].map((i) => (
            <motion.span key={i} className="absolute inset-0" initial={{ rotate: i * 120 }} animate={go({ rotate: i * 120 + 360 })} transition={loop(1.5 + i * 0.45, { ease: "linear" })}>
              <motion.span className="absolute left-1/2 aspect-square w-[28%] -translate-x-1/2 rounded-full bg-current" initial={{ top: "0%" }} animate={go({ top: ["0%", "22%", "0%"] })} transition={loop(1.5, { ease: "easeInOut", ...wait(i * 0.25) })} />
            </motion.span>
          ))}
        </span>
      </>
    ),
    orbit: (
      <>
        <span className="absolute inset-[7%] rounded-full border border-current opacity-20" />
        <span className="absolute top-1/2 left-1/2 size-[22%] -translate-1/2 rounded-full bg-current" />
        {[0, 1].map((i) => (
          <motion.span key={i} className={cn("absolute", i ? "inset-[22%]" : "inset-0")} initial={{ rotate: i * 180 }} animate={go({ rotate: i * 180 + (i ? -360 : 360) })} transition={loop(i ? 1 : 1.5, { ease: "linear" })}>
            <span className={cn("absolute top-0 left-1/2 aspect-square -translate-x-1/2 rounded-full bg-current", i ? "w-[24%] opacity-60" : "w-[17%]")} />
          </motion.span>
        ))}
      </>
    ),
    grid: (
      <span className="grid size-full grid-cols-3 gap-[9%]">
        {Array.from({ length: 9 }, (_, i) => <motion.span key={i} className="rounded-[22%] bg-current" animate={go({ scale: [1, 0.35, 1], opacity: [1, 0.35, 1] })} transition={loop(1.1, { ease: "easeInOut", ...wait(((i % 3) + Math.floor(i / 3)) * 0.12) })} />)}
      </span>
    ),
  };

  return (
    <motion.span
      role={label ? "status" : undefined}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size, color }}
      // its key starts the fading over when the setting changes
      key={String(reduce)}
      animate={reduce ? { opacity: [1, 0.35, 1] } : undefined}
      transition={{ duration: 2, repeat: Infinity }}
      className={cn("relative inline-block shrink-0 align-middle", className)}
    >
      {drawings[variant]}
      {label && <span className="sr-only">{label}</span>}
    </motion.span>
  );
}
