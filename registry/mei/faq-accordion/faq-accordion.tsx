"use client";

import * as React from "react";
import { Accordion } from "radix-ui";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type FaqItem = { question: string; answer: React.ReactNode; value?: string };

export function FaqAccordion({
  items,
  defaultValue,
  className,
}: {
  items: FaqItem[];
  defaultValue?: string;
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
      className={cn("flex w-full max-w-sm flex-col gap-2", className)}
    >
      {items.map((item, i) => {
        const value = item.value ?? `item-${i}`;
        const isOpen = open === value;
        return (
          <Accordion.Item key={value} value={value} className="rounded-3xl bg-card text-card-foreground shadow-xl shadow-black/40">
            <Accordion.Header>
              <Accordion.Trigger className="flex w-full items-center justify-between gap-4 rounded-3xl px-5 py-4 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {item.question}
                <span
                  className={cn(
                    "relative flex size-6 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none",
                    isOpen ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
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
                      <div className="px-5 pb-5 text-sm text-muted-foreground">{item.answer}</div>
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
