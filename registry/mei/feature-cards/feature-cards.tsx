"use client";

import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { inkOn } from "@/registry/mei/tint/tint";

// from and to make the gradient, on is the text on top of it
export const featureCardsThemes = {
  // follows the site's own primary color, light and dark
  mono: { from: "var(--primary)", to: "var(--primary)", on: "var(--primary-foreground)" },
  aurora: { from: "#22C7B8", to: "#8CFFC9", on: "#04211C" },
  sunset: { from: "#FF5C6C", to: "#FFC24D", on: "#2B0710" },
  ocean: { from: "#18B4FF", to: "#B5F5FF", on: "#03182E" },
  candy: { from: "#FF6FCE", to: "#A8E6FF", on: "#240A33" },
  ember: { from: "#FF7A1A", to: "#FFE066", on: "#290D02" },
  olive: { from: "#8A9A3B", to: "#D3DB8C", on: "#171A06" },
};

export type FeatureCardsTheme = keyof typeof featureCardsThemes;
/**
 * spotlight: a light follows the pointer and catches the edges of the cards around it.
 * tilt: each card leans towards the pointer, with a shine on it.
 * flood: the icon's circle grows until it fills the card.
 * glide: no boxes, just one highlight that slides from card to card.
 */
export type FeatureCardsVariant = "spotlight" | "tilt" | "flood" | "glide";

export type FeatureCardItem = {
  /** An icon element, such as <Zap />. */
  icon: React.ReactNode;
  title: string;
  description: React.ReactNode;
  /** Makes the whole card a link. */
  href?: string;
};

export type FeatureCardsProps = {
  items: FeatureCardItem[];
  variant?: FeatureCardsVariant;
  theme?: FeatureCardsTheme;
  /** Your own two CSS colors instead of a theme. The icon on them turns black or white to suit. */
  colors?: [from: string, to: string];
  className?: string;
};

type CardProps = { item: FeatureCardItem; index: number; variant: FeatureCardsVariant; /** The glide highlight is on this card. */ active: boolean; glideId: string; onActive: () => void };

function Card({ item: { icon, title, description, href }, index, variant, active, glideId, onActive }: CardProps) {
  const reduce = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 220, damping: 18 });
  const rotateY = useSpring(0, { stiffness: 220, damping: 18 });
  // the icon moves a little further than the card, which reads as depth
  const iconX = useTransform(rotateY, (v) => v * 0.7);
  const iconY = useTransform(rotateX, (v) => v * -0.7);
  const flood = variant === "flood";
  const flooded = flood && "group-hover/card:text-(--on) group-focus-within/card:text-(--on)";

  return (
    <motion.li
      className="group/card relative"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 18, delay: Math.min(index, 5) * 0.07 }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onActive()}
      onFocus={onActive}
      onPointerMove={(e) => {
        if (variant !== "tilt" || reduce || e.pointerType !== "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        rotateY.set(((e.clientX - box.x) / box.width - 0.5) * 14);
        rotateX.set(((e.clientY - box.y) / box.height - 0.5) * -14);
      }}
      onPointerLeave={() => {
        rotateX.set(0);
        rotateY.set(0);
      }}
    >
      <motion.div
        style={{ rotateX, rotateY, transformPerspective: 900 }}
        className={cn("relative isolate flex h-full flex-col items-start rounded-2xl p-6", variant !== "glide" && "border border-border bg-card text-card-foreground")}
      >
        {variant === "spotlight" && (
          <span aria-hidden className="absolute inset-0 -z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 group-focus-within/card:opacity-100 group-hover/cards:opacity-100 motion-reduce:transition-none">
            {/* the outer light shows only on the border: the card's color covers the rest, with a faint light over it */}
            <span className="absolute -inset-px rounded-[inherit] bg-[radial-gradient(16rem_circle_at_var(--x,50%)_var(--y,0%),var(--to),var(--from)_45%,transparent)]" />
            <span className="absolute inset-0 rounded-[calc(1rem-1px)] bg-card bg-[radial-gradient(22rem_circle_at_var(--x,50%)_var(--y,0%),color-mix(in_oklab,var(--from)_16%,transparent),transparent)]" />
          </span>
        )}
        {variant === "tilt" && (
          <span aria-hidden className="absolute inset-0 -z-10 rounded-[inherit] bg-[radial-gradient(18rem_circle_at_var(--x,50%)_var(--y,0%),color-mix(in_oklab,var(--to)_18%,transparent),transparent)] opacity-0 shadow-[0_1.5em_3em_-1.5em_var(--from)] transition-opacity duration-300 group-focus-within/card:opacity-100 group-hover/card:opacity-100 motion-reduce:transition-none" />
        )}
        {flood && (
          // starts as the circle behind the icon
          <span aria-hidden className="absolute -inset-px -z-10 rounded-[inherit] bg-linear-to-br from-(--from) to-(--to) transition-[clip-path] duration-600 ease-[cubic-bezier(0.5,0,0.2,1)] [clip-path:circle(1.5rem_at_calc(3rem+1px)_calc(3rem+1px))] group-focus-within/card:[clip-path:circle(150%_at_calc(3rem+1px)_calc(3rem+1px))] group-hover/card:[clip-path:circle(150%_at_calc(3rem+1px)_calc(3rem+1px))] motion-reduce:transition-none" />
        )}
        {variant === "glide" && active && (
          // stays on the last card, unseen, so it slides on from there
          <motion.span
            aria-hidden
            layoutId={glideId}
            className="absolute inset-0 -z-10 border border-[color-mix(in_oklab,var(--from)_45%,transparent)] bg-[color-mix(in_oklab,var(--from)_14%,transparent)] opacity-0 transition-opacity duration-300 group-focus-within/cards:opacity-100 group-hover/cards:opacity-100 motion-reduce:transition-none"
            style={{ borderRadius: 16 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 350, damping: 32 }}
          />
        )}

        <motion.span aria-hidden style={{ x: iconX, y: iconY }} className={cn("grid size-12 place-items-center text-(--on)", flood ? "rounded-full" : "rounded-xl bg-linear-to-br from-(--from) to-(--to)")}>
          <span className="transition-transform duration-500 ease-[cubic-bezier(0.3,1.8,0.5,1)] motion-safe:group-hover/card:scale-115 motion-safe:group-hover/card:-rotate-8 [&_svg]:size-5.5">{icon}</span>
        </motion.span>
        <h3 className={cn("mt-5 text-base font-semibold transition-colors duration-300 motion-reduce:transition-none", flooded)}>
          {href === undefined ? title : <a href={href} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring">{title}</a>}
        </h3>
        <p className={cn("mt-2 text-sm leading-relaxed text-pretty text-foreground/70 transition-colors duration-300 motion-reduce:transition-none", flooded)}>{description}</p>
        {href !== undefined && (
          <ArrowUpRight aria-hidden className={cn("absolute top-6 right-6 size-4.5 text-muted-foreground transition duration-300 motion-safe:group-hover/card:translate-x-0.5 motion-safe:group-hover/card:-translate-y-0.5 motion-reduce:transition-none", flooded || "group-hover/card:text-foreground")} />
        )}
      </motion.div>
    </motion.li>
  );
}

/** A grid of features that rises into view and reacts to the pointer; one to three columns, depending on its own width. */
export function FeatureCards({ items, variant = "spotlight", theme = "mono", colors, className }: FeatureCardsProps) {
  const glideId = useId();
  const [active, setActive] = useState<number | null>(null);
  const { from, to, on } = colors ? { from: colors[0], to: colors[1], on: inkOn(colors[0]) } : featureCardsThemes[theme];
  return (
    <div className={cn("@container w-full", className)}>
      <ul
        style={{ "--from": from, "--to": to, "--on": on } as React.CSSProperties}
        className={cn("group/cards grid @xl:grid-cols-2 @4xl:grid-cols-3", variant === "glide" ? "gap-1" : "gap-4")}
        onPointerMove={(e) => {
          if (variant !== "spotlight" && variant !== "tilt") return;
          // every card gets the pointer in its own coordinates, so the light runs on across the gaps
          const cards = [...e.currentTarget.children] as HTMLElement[];
          const boxes = cards.map((card) => card.getBoundingClientRect());
          cards.forEach((card, i) => {
            card.style.setProperty("--x", `${e.clientX - boxes[i].x}px`);
            card.style.setProperty("--y", `${e.clientY - boxes[i].y}px`);
          });
        }}
      >
        {items.map((item, i) => (
          <Card key={item.title} item={item} index={i} variant={variant} active={active === i} glideId={glideId} onActive={() => setActive(i)} />
        ))}
      </ul>
    </div>
  );
}
