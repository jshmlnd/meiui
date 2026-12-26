"use client";

import { ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Accordion } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: one card with a line between the sections.
 * cards: every section is a card, and open ones move away from the others.
 * rail: a line along the side that lights up next to open sections.
 * gooey: closed sections melt into one shape, and open ones break off.
 * fold: what is inside folds out like paper.
 */
export type ListVariant = "default" | "cards" | "rail" | "gooey" | "fold";

export type ListSection = {
  id: string;
  title: string;
  content: React.ReactNode;
  icon?: React.ReactNode;
  /** A small number at the end of the row. */
  count?: number;
  disabled?: boolean;
};

export type ListProps = {
  sections: ListSection[];
  /** Shown above the sections, beside a button that opens or closes all of them. */
  title?: string;
  /** Ids of the open sections. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (open: string[]) => void;
  /** How big the rows and what is in them are. */
  size?: Size;
  variant?: ListVariant;
  /** Any CSS color for the open sections' arrow, count and rail. */
  color?: string;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 360, damping: 32 };
const still = { duration: 0 };

/** Sections that open and close on their own, so any number can be open at once. */
export function List({ sections, title, value, defaultValue = [], onValueChange, variant = "default", size = "md", color, className }: ListProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const open = value ?? own;
  const change = (next: string[]) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const can = sections.filter((section) => !section.disabled);
  const all = can.every((section) => open.includes(section.id));
  const move = reduce ? still : spring;
  const gooey = variant === "gooey";
  const apart = variant === "cards" || gooey;
  const rail = variant === "rail";
  const joined = variant === "default" || variant === "fold";

  return (
    <div style={{ ...tint(color), ...sized(size) }} className={cn("w-full text-sm text-foreground", className)}>
      {title && (
        <div className="mb-2 flex items-center justify-between gap-3 px-1">
          <span id={`${id}-title`} className="font-semibold tracking-tight">{title}</span>
          <button type="button" onClick={() => change(all ? open.filter((one) => !can.some((section) => section.id === one)) : [...new Set([...open, ...can.map((section) => section.id)])])} className="cursor-pointer rounded-lg px-2 py-1 text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            {all ? "Close all" : "Open all"}
          </button>
        </div>
      )}
      <Accordion.Root type="multiple" value={open} onValueChange={change} aria-labelledby={title && `${id}-title`} style={gooey && !reduce ? { filter: `url(#${id})` } : undefined} className={cn("relative flex flex-col", joined && "overflow-hidden rounded-2xl border border-border bg-card")}>
        {gooey && !reduce && <Goo id={id} blur={6} />}
        {sections.map((section, i) => {
          const on = open.includes(section.id);
          const next = sections[i + 1];
          const gap = !apart || !next ? 0 : on || open.includes(next.id) ? 14 * scaleOf[size] : gooey ? 0 : 4 * scaleOf[size];
          return (
            <Accordion.Item key={section.id} value={section.id} disabled={section.disabled} asChild>
              <motion.div initial={false} animate={{ marginBottom: gap }} transition={gooey && !reduce ? { type: "spring", stiffness: 260, damping: 16 } : move} className={cn("relative", joined && "not-last:border-b not-last:border-border", variant === "cards" && "rounded-2xl border border-border bg-card", gooey && "rounded-2xl bg-muted", rail && "pl-4")}>
                {rail && (
                  <>
                    <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-border" />
                    <motion.span aria-hidden initial={false} animate={{ scaleY: on ? 1 : 0 }} transition={move} className="absolute inset-y-0 left-0 w-0.5 origin-top bg-(--tint,var(--foreground))" />
                  </>
                )}
                <Accordion.Header>
                  <Accordion.Trigger className="group/row flex w-full cursor-pointer items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-50">
                    <motion.span aria-hidden initial={false} animate={{ rotate: on ? 90 : 0 }} transition={reduce ? still : { type: "spring", stiffness: 420, damping: 18 }} className={cn("flex shrink-0 transition-colors", on ? "text-(--tint,var(--foreground))" : "text-muted-foreground group-hover/row:text-foreground")}><ChevronRight className="size-4" /></motion.span>
                    {section.icon && <span aria-hidden className="flex shrink-0 [&_svg]:size-4">{section.icon}</span>}
                    <span className="min-w-0 flex-1 truncate">{section.title}</span>
                    {section.count !== undefined && <span className={cn("rounded-full px-1.5 text-xs leading-5 tabular-nums transition-colors duration-300", on ? "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))" : "bg-foreground/10 text-muted-foreground")}>{section.count}</span>}
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content forceMount asChild>
                  <div aria-hidden={!on} className="perspective-[700px]">
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, ...(variant === "fold" && !reduce && { rotateX: -75 }) }}
                          animate={{ height: "auto", opacity: 1, rotateX: 0 }}
                          exit={{ height: 0, opacity: 0, ...(variant === "fold" && !reduce && { rotateX: -75 }) }}
                          transition={{ ...move, opacity: { duration: reduce ? 0 : 0.18 } }}
                          className="origin-top overflow-hidden"
                        >
                          <div className="pr-3 pb-3 pl-9.5">{section.content}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </Accordion.Content>
              </motion.div>
            </Accordion.Item>
          );
        })}
      </Accordion.Root>
    </div>
  );
}
