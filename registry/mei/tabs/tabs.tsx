"use client";

import { AnimatePresence, motion } from "motion/react";
import { Tabs as Primitive } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a pill that stretches over to the next tab.
 * underline: a line that does.
 * gooey: a liquid pill that leaves a drop behind.
 * folder: the open tab is one piece with its panel.
 * vertical: tabs beside the panel, which slides up and down.
 */
export type TabsVariant = "default" | "underline" | "gooey" | "folder" | "vertical";
export type TabsItem = {
  value: string;
  label: string;
  icon?: React.ReactNode;
  /** A small count after the label. */
  count?: number;
  disabled?: boolean;
  /** What the tab shows. */
  content: React.ReactNode;
};

export type TabsProps = {
  items: TabsItem[];
  /** What the tabs are for, read by screen readers. */
  label: string;
  value?: string;
  /** The first tab if left out. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** How big the tabs and what is in the panel are. */
  size?: Size;
  variant?: TabsVariant;
  /** Any CSS color for the open tab. Its label turns black or white to suit. */
  color?: string;
  className?: string;
  /** Merged onto the panel. */
  panelClassName?: string;
};

const spring = { type: "spring" as const, stiffness: 360, damping: 34 };
const still = { duration: 0 };
const slide = {
  from: ({ by, up }: { by: number; up: boolean }) => ({ opacity: 0, [up ? "y" : "x"]: by * 40, filter: by ? "blur(4px)" : "blur(0px)" }),
  here: { opacity: 1, x: 0, y: 0, filter: "blur(0px)" },
  to: ({ by, up }: { by: number; up: boolean }) => ({ opacity: 0, [up ? "y" : "x"]: by * -40, filter: by ? "blur(4px)" : "blur(0px)" }),
};

/** The height of whatever is in it, so the panel can spring to it. */
function useHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  useEffect(() => {
    const observer = new ResizeObserver(() => setHeight(ref.current?.offsetHeight ?? "auto"));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return [ref, height] as const;
}

/** Tabs whose panel slides the way you went, and springs to its new height. */
export function Tabs({ items, label, value, defaultValue, onValueChange, variant = "default", size, color, className, panelClassName }: TabsProps) {
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue ?? items[0]?.value);
  const current = items.find((item) => item.value === (value ?? own)) ?? items[0];
  const place = items.indexOf(current);
  const [last, setLast] = useState({ place, by: 0 });
  if (last.place !== place) setLast({ place, by: Math.sign(place - last.place) });
  const [inner, height] = useHeight();
  const up = variant === "vertical";
  const folder = variant === "folder";
  const line = variant === "underline";
  const custom = { by: reduce ? 0 : last.by, up };
  if (!current) return null;

  return (
    <Primitive.Root
      value={current.value}
      onValueChange={(next) => {
        setOwn(next);
        onValueChange?.(next);
      }}
      orientation={up ? "vertical" : "horizontal"}
      style={{ ...tint(color), ...sized(size) }}
      className={cn("w-full text-sm", up && "flex gap-4", className)}
    >
      <Primitive.List
        aria-label={label}
        className={cn(
          "relative flex max-w-full",
          up ? "w-40 shrink-0 flex-col gap-1 self-start" : "overflow-x-auto [scrollbar-width:none]",
          (variant === "default" || variant === "gooey") && "w-fit gap-1 rounded-xl border border-border bg-muted/60 p-1",
          variant === "gooey" && "rounded-full",
          line && "gap-1 border-b border-border",
          folder && "gap-1 px-5.5",
        )}
      >
        <Glide
          on={current.value}
          axis={up ? "y" : "x"}
          gooey={variant === "gooey" && !reduce}
          className={cn(
            up ? "rounded-xl" : "inset-y-1 rounded-lg",
            variant === "gooey" && "rounded-full bg-(--tint,var(--foreground))",
            line && "top-auto bottom-0 h-0.5 rounded-full bg-(--tint,var(--foreground))",
            // the two ears round the corners into the panel
            folder && "inset-y-0 rounded-t-xl rounded-b-none bg-(--tint,var(--card)) before:absolute before:right-full before:bottom-0 before:size-2.5 before:bg-[radial-gradient(circle_at_0_0,transparent_calc(var(--spacing)*2.5),var(--tint,var(--card))_calc(var(--spacing)*2.5+0.5px))] after:absolute after:bottom-0 after:left-full after:size-2.5 after:bg-[radial-gradient(circle_at_100%_0,transparent_calc(var(--spacing)*2.5),var(--tint,var(--card))_calc(var(--spacing)*2.5+0.5px))]",
          )}
        />
        {items.map((item) => {
          const on = item === current;
          return (
            <Primitive.Trigger
              key={item.value}
              value={item.value}
              disabled={item.disabled}
              data-glide={item.value}
              // Radix focuses it by script, which would show the keyboard's focus ring to the mouse
              onMouseDown={(e) => e.button === 0 && !e.ctrlKey && e.currentTarget.focus({ focusVisible: false } as FocusOptions)}
              className={cn(
                "relative flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-3.5 font-medium whitespace-nowrap outline-none transition-colors duration-200 select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none [&_svg]:size-4",
                up && "justify-start",
                variant === "gooey" && "rounded-full",
                !on && "text-muted-foreground hover:text-foreground",
                on && (line ? "text-foreground" : variant === "gooey" ? ["bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))", "in-data-glided:bg-transparent"] : folder ? "text-(--tint-ink,var(--foreground))" : [litInk, litFill, "in-data-glided:bg-transparent"]),
              )}
            >
              {item.icon && <motion.span aria-hidden initial={false} animate={{ scale: on && !reduce ? [0.75, 1.15, 1] : 1 }} transition={reduce ? still : { duration: 0.32 }} className="flex">{item.icon}</motion.span>}
              {item.label}
              {item.count !== undefined && <span className={cn("rounded-full bg-current/12 px-1.5 text-xs leading-5 tabular-nums", up && "ml-auto")}>{item.count}</span>}
            </Primitive.Trigger>
          );
        })}
      </Primitive.List>
      <motion.div
        initial={false}
        animate={{ height }}
        transition={reduce ? still : spring}
        className={cn("relative min-w-0 flex-1 overflow-hidden", folder ? "rounded-xl bg-(--tint,var(--card)) text-(--tint-ink,var(--card-foreground))" : !up && "mt-3", panelClassName)}
      >
        <div ref={inner} className="relative">
          <AnimatePresence initial={false} mode="popLayout" custom={custom}>
            {/* Radix would hide a closed panel at once, so it is told not to while that slides away */}
            <Primitive.Content key={current.value} value={current.value} forceMount asChild className="outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
              <motion.div hidden={false} custom={custom} variants={slide} initial="from" animate="here" exit="to" transition={reduce ? still : spring} className={cn("rounded-xl", folder && "p-4")}>
                {current.content}
              </motion.div>
            </Primitive.Content>
          </AnimatePresence>
        </div>
      </motion.div>
    </Primitive.Root>
  );
}
