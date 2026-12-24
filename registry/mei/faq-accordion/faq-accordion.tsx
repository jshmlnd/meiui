"use client";

import * as React from "react";
import { Accordion } from "radix-ui";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

export type FaqItem = { question: string; answer: React.ReactNode; value?: string };

// the list, then one question
const looks = {
  cards: ["gap-2", "rounded-3xl bg-card text-card-foreground shadow-xl shadow-black/40"],
  joined: ["rounded-3xl border border-border bg-card text-card-foreground", "not-last:border-b not-last:border-border"],
  lines: ["", "border-b border-border text-foreground"],
  filled: ["gap-2", "rounded-3xl bg-muted text-foreground transition-colors duration-300 data-[state=open]:bg-primary data-[state=open]:text-primary-foreground motion-reduce:transition-none"],
};
export type FaqAccordionVariant = keyof typeof looks;

export function FaqAccordion({
  items,
  defaultValue,
  variant = "cards",
  color,
  className,
}: {
  items: FaqItem[];
  defaultValue?: string;
  variant?: FaqAccordionVariant;
  /** Any CSS color for the open question's button; the filled look paints the whole open answer. */
  color?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = React.useState(defaultValue ?? "");
  const t = reduce ? { duration: 0 } : { duration: 0.25, ease: "easeInOut" as const };

  return (
    <Accordion.Root
      type="single"
      collapsible
      value={open}
      onValueChange={setOpen}
      style={tint(color)}
      className={cn("flex w-full max-w-sm flex-col", looks[variant][0], className)}
    >
      {items.map((item, i) => {
        const value = item.value ?? `item-${i}`;
        const isOpen = open === value;
        return (
          <Accordion.Item key={value} value={value} className={looks[variant][1]}>
            <Accordion.Header>
              <Accordion.Trigger className={cn("flex w-full items-center justify-between gap-4 rounded-3xl py-4 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", variant === "lines" ? "px-1" : "px-5")}>
                {item.question}
                <span
                  className={cn(
                    "relative flex size-6 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none",
                    isOpen ? (variant === "filled" ? "bg-primary-foreground/15" : "bg-primary text-primary-foreground") : variant === "filled" ? "bg-foreground/10" : "bg-muted text-muted-foreground",
                  )}
                >
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={isOpen ? "minus" : "plus"}
                      className="absolute"
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }}
                      transition={t}
                    >
                      {isOpen ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content forceMount asChild>
              <div aria-hidden={!isOpen}>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={t}
                      className="overflow-hidden"
                    >
                      <div className={cn("pb-5 text-sm", variant === "lines" ? "px-1" : "px-5", variant === "filled" ? "opacity-80" : "text-muted-foreground")}>{item.answer}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Accordion.Content>
          </Accordion.Item>
        );
      })}
    </Accordion.Root>
  );
}
