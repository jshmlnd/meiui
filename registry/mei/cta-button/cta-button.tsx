"use client";

import { motion, useSpring } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn } from "@/registry/mei/tint/tint";

// surface and ink at rest, fill and fillInk for the badge that floods the button, light for the edge and the glow
export const ctaThemes = {
  // follows the site's own primary color, light and dark
  mono: { surface: "var(--primary)", ink: "var(--primary-foreground)", fill: "var(--primary-foreground)", fillInk: "var(--primary)", light: "var(--muted-foreground)" },
  aurora: { surface: "#06201F", ink: "#E9FFF8", fill: "linear-gradient(100deg, #22C7B8, #8CFFC9)", fillInk: "#04211C", light: "#5CF2C6" },
  sunset: { surface: "#2A0B1E", ink: "#FFF1EC", fill: "linear-gradient(100deg, #FF5C6C, #FFC24D)", fillInk: "#2B0710", light: "#FF8A5C" },
  ocean: { surface: "#061A33", ink: "#EAF6FF", fill: "linear-gradient(100deg, #18B4FF, #B5F5FF)", fillInk: "#03182E", light: "#4CC6FF" },
  candy: { surface: "#220B33", ink: "#FBEFFF", fill: "linear-gradient(100deg, #FF6FCE, #A8E6FF)", fillInk: "#240A33", light: "#FF7AD5" },
  ember: { surface: "#260B04", ink: "#FFF3E6", fill: "linear-gradient(100deg, #FF7A1A, #FFE066)", fillInk: "#290D02", light: "#FF9A3D" },
  olive: { surface: "#1A1D0A", ink: "#F7F8E8", fill: "linear-gradient(100deg, #8A9A3B, #D3DB8C)", fillInk: "#171A06", light: "#B4C25A" },
};

export type CtaButtonVariant = keyof typeof ctaThemes;

// motion redefines the drag and animation handlers with its own types
type Native<T extends "a" | "button"> = Omit<React.ComponentProps<T>, "style" | "onPointerMove" | "onPointerLeave" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart">;

export type CtaButtonProps = {
  /** The label. */
  children: React.ReactNode;
  variant?: CtaButtonVariant;
  /** Any CSS color instead of a variant: the badge has it, the button is a dark shade of it. */
  color?: string;
  /** Sizes follow the font size, so text-sm or text-xl makes the whole button smaller or larger. */
  className?: string;
} & (({ /** Makes it a link instead of a button. */ href: string } & Native<"a">) | ({ href?: undefined } & Native<"button">));

/** A call to action whose arrow badge floods the whole button on hover. */
export function CtaButton({ children, variant = "mono", color, className, ...props }: CtaButtonProps) {
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 260, damping: 18 });
  const y = useSpring(0, { stiffness: 260, damping: 18 });
  const { surface, ink, fill, fillInk, light } = color
    ? { surface: `color-mix(in oklab, ${color} 20%, #08080A)`, ink: "#FFFFFF", fill: color, fillInk: inkOn(color), light: color }
    : ctaThemes[variant];

  const shared = {
    // leans towards the mouse; its own offset is taken out, or it would chase itself
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (reduce || e.pointerType !== "mouse") return;
      const box = e.currentTarget.getBoundingClientRect();
      x.set((e.clientX - box.x + x.get() - box.width / 2) * 0.12);
      y.set((e.clientY - box.y + y.get() - box.height / 2) * 0.25);
    },
    onPointerLeave: () => {
      x.set(0);
      y.set(0);
    },
    whileTap: reduce ? undefined : { scale: 0.96 },
    style: { x, y, "--surface": surface, "--ink": ink, "--fill": fill, "--fill-ink": fillInk, "--light": light } as React.ComponentProps<typeof motion.a>["style"],
    className: cn(
      "group relative isolate inline-flex max-w-full cursor-pointer overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--light)_30%,var(--surface))] p-[1.5px] text-base font-semibold whitespace-nowrap no-underline outline-none select-none",
      "transition-shadow duration-500 hover:shadow-[0_0.5em_2em_-0.5em_var(--light)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none disabled:pointer-events-none disabled:opacity-50",
      className,
    ),
    children: (
      <>
        <motion.span
          aria-hidden
          className="absolute top-1/2 left-1/2 -z-10 aspect-square w-[115%] -translate-1/2 bg-[conic-gradient(transparent_60%,var(--light)_90%,transparent)]"
          animate={reduce ? undefined : { transform: ["rotate(0deg)", "rotate(360deg)"] }}
          transition={{ duration: 4, ease: "linear", repeat: Infinity }}
        />
        <span className="flex h-[3.25em] items-center rounded-full bg-(--surface) pr-[3.75em] pl-[1.6em] text-(--ink)">{children}</span>
        {/* the same button in the other colors, seen only through a circle: that is the badge, and on hover it grows */}
        <span
          aria-hidden
          className="absolute inset-[1.5px] flex items-center rounded-full pl-[1.6em] text-(--fill-ink) transition-[clip-path] duration-600 ease-[cubic-bezier(0.5,0,0.2,1)] [background:var(--fill)] [clip-path:circle(1.25em_at_calc(100%-1.625em)_50%)] group-hover:[clip-path:circle(150%_at_calc(100%-1.625em)_50%)] group-focus-visible:[clip-path:circle(150%_at_calc(100%-1.625em)_50%)] group-active:[clip-path:circle(150%_at_calc(100%-1.625em)_50%)] motion-reduce:transition-none"
        >
          {children}
          <span className="absolute right-[0.375em] grid size-[2.5em] place-items-center overflow-hidden rounded-full *:col-start-1 *:row-start-1 *:size-[1.2em] *:transition-transform *:duration-500 *:ease-[cubic-bezier(0.3,0.8,0.3,1)] motion-reduce:*:transition-none">
            <ArrowRight className="group-hover:translate-x-[2em] group-focus-visible:translate-x-[2em]" />
            <ArrowRight className="-translate-x-[2em] group-hover:translate-x-0 group-focus-visible:translate-x-0" />
          </span>
        </span>
      </>
    ),
  };

  return props.href !== undefined ? <motion.a {...props} {...shared} /> : <motion.button type="button" {...props} {...shared} />;
}
