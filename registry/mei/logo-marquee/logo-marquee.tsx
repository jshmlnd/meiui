"use client";

import { isValidElement, useEffect, useRef, useState } from "react";
import { motion, useAnimationFrame, useMotionValue, wrap } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

/**
 * An image URL, an icon component from any library that accepts className (lucide-react, react-icons,
 * Heroicons, an SVG imported as a component...), or a ready element like <MeiUILogo />.
 * From a server component pass a URL or an element: component functions can't cross to the client.
 */
export type LogoSource = string | React.ComponentType<{ className?: string }> | React.ReactElement;

export type MarqueeLogo = {
  /** Shown beside the logo, or read by screen readers only when showNames is false. */
  name: string;
  logo: LogoSource;
  href?: string;
};

const looks = {
  plain: "",
  cards: "rounded-2xl border border-border bg-card px-6 py-4 shadow-sm",
  pills: "rounded-full border border-foreground/25 px-5 py-2.5",
  divided: "",
};
export type LogoMarqueeVariant = keyof typeof looks;

export type LogoMarqueeProps = {
  logos: MarqueeLogo[];
  direction?: "left" | "right";
  /** Pixels per second. */
  speed?: number;
  /** Logo height in px; the width follows the logo's own shape. */
  size?: number;
  /** Space between logos in px. */
  gap?: number;
  /** Show each name next to its logo. Turn off for logos that already contain the name. */
  showNames?: boolean;
  /** Ease to a stop while the pointer is over the row. */
  pauseOnHover?: boolean;
  /** Fade the left and right edges. */
  fade?: boolean;
  /** Paint every logo in one colour: black in light mode, white in dark mode. */
  monochrome?: boolean;
  /** plain: the logos alone. cards: each on a card. pills: each in an outline. divided: a line between them. */
  variant?: LogoMarqueeVariant;
  /** Any CSS color for the names, and for logos drawn in currentColor. Image files keep their own colors. */
  color?: string;
  /** Accessible name of the row. */
  label?: string;
  className?: string;
};

function Logo({ source, size, monochrome }: { source: LogoSource; size: number; monochrome: boolean }) {
  const tone = monochrome && "brightness-0 dark:invert";
  if (typeof source === "string")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={source} alt="" draggable={false} style={{ height: size }} className={cn("w-auto max-w-none", tone)} />;
  const Icon = source as React.ComponentType<{ className?: string }>;
  return (
    <span aria-hidden style={{ height: size }} className={cn("block [&>*]:h-full [&>*]:w-auto", tone)}>
      {isValidElement(source) ? source : <Icon className="h-full w-auto" />}
    </span>
  );
}

/** An endless row of logos. With reduced motion it is a static, wrapped row instead. */
export function LogoMarquee({
  logos,
  direction = "left",
  speed = 40,
  size = 28,
  gap = 56,
  showNames = true,
  pauseOnHover = true,
  fade = true,
  monochrome = false,
  variant = "plain",
  color,
  label = "Logos",
  className,
}: LogoMarqueeProps) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLUListElement>(null);
  const [copies, setCopies] = useState(2);
  const x = useMotionValue(0);
  const period = useRef(0); // width of one group, its trailing gap included
  const velocity = useRef(speed);
  const hovered = useRef(false);
  const focused = useRef(false);

  useEffect(() => {
    if (!box.current || !group.current) return;
    // also fires as images load and widen the group
    const ro = new ResizeObserver(() => {
      period.current = group.current?.offsetWidth ?? 0;
      if (period.current) setCopies(Math.ceil((box.current?.offsetWidth ?? 0) / period.current) + 1);
    });
    ro.observe(box.current);
    ro.observe(group.current);
    return () => ro.disconnect();
  }, [reduce]);

  useAnimationFrame((_, delta) => {
    if (reduce || !period.current) return;
    const target = focused.current || (pauseOnHover && hovered.current) ? 0 : speed;
    velocity.current += (target - velocity.current) * Math.min(1, delta / 180);
    x.set(wrap(-period.current, 0, x.get() + ((direction === "left" ? -1 : 1) * velocity.current * delta) / 1000));
  });

  const item = (l: MarqueeLogo, i: number, copy: boolean) => {
    const content = (
      <>
        <Logo source={l.logo} size={size} monochrome={monochrome} />
        <span className={showNames ? "whitespace-nowrap font-semibold tracking-tight" : "sr-only"} style={{ fontSize: size * 0.72 }}>
          {l.name}
        </span>
      </>
    );
    const row = "relative flex shrink-0 items-center gap-2.5";
    return (
      <li key={`${l.name}-${i}`} className={cn(row, looks[variant])}>
        {variant === "divided" && <span aria-hidden className="absolute inset-y-0 w-px bg-border" style={{ left: -gap / 2 }} />}
        {l.href ? (
          <a href={l.href} tabIndex={copy ? -1 : undefined} className={cn(row, "rounded-md outline-none transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none")}>
            {content}
          </a>
        ) : (
          content
        )}
      </li>
    );
  };

  if (reduce)
    return (
      <div role="group" aria-label={label} style={{ color }} className={cn("w-full text-foreground", className)}>
        <ul className="flex flex-wrap items-center justify-center" style={{ columnGap: gap, rowGap: gap / 2 }}>
          {logos.map((l, i) => item(l, i, false))}
        </ul>
      </div>
    );

  return (
    <div
      ref={box}
      role="group"
      style={{ color }}
      aria-label={label}
      // mouse only: a tap would otherwise leave it paused
      onPointerEnter={(e) => (hovered.current = e.pointerType === "mouse")}
      onPointerLeave={() => (hovered.current = false)}
      onFocus={(e) => {
        if (!e.target.matches(":focus-visible")) return;
        // stop, and bring the focused logo in from wherever the loop had carried it
        focused.current = true;
        velocity.current = 0;
        const li = e.target.closest("li");
        const room = Math.max(0, e.currentTarget.offsetWidth - (li?.offsetWidth ?? 0)) / 2;
        x.set(Math.min(0, room - (li?.offsetLeft ?? 0)));
      }}
      onBlur={() => (focused.current = false)}
      // the browser scrolls clipped boxes to reveal focus; x already did that
      onScroll={(e) => (e.currentTarget.scrollLeft = 0)}
      className={cn(
        "w-full overflow-hidden py-1 text-foreground",
        fade && "[mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]",
        className,
      )}
    >
      <motion.div style={{ x }} className="relative flex w-max">
        {Array.from({ length: copies }, (_, c) => (
          <ul key={c} ref={c === 0 ? group : undefined} aria-hidden={c > 0 || undefined} className="flex shrink-0 items-center" style={{ gap, paddingRight: gap }}>
            {logos.map((l, i) => item(l, i, c > 0))}
          </ul>
        ))}
      </motion.div>
    </div>
  );
}
