"use client";

import { ChevronRight, Ellipsis } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { Fragment, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, focusRing, glass, spring, still } from "@/registry/mei/app-look/app-look";
import { menuLook } from "@/registry/mei/fields/fields";
import { Goo } from "@/registry/mei/goo/goo";
import { MenuPanel } from "@/registry/mei/menu-panel/menu-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: plain steps with arrows between them.
 * arrows: steps shaped like arrows that lock into each other.
 * gooey: drops that hang together.
 * fold: a new step folds out of the last one.
 * glass: a see-through bar.
 */
export type BreadcrumbsVariant = "default" | "arrows" | "gooey" | "fold" | "glass";

export type Breadcrumb = {
  label: string;
  icon?: React.ReactNode;
  href?: string;
  onSelect?: () => void;
  /** What else is at this step. The step then opens a menu with them. */
  items?: { label: string; icon?: React.ReactNode; onSelect?: () => void }[];
};

export type BreadcrumbsProps = {
  /** From the outermost step to where you are. */
  items: Breadcrumb[];
  /** With more steps than this, the ones in the middle fold into a button that shows them. */
  max?: number;
  /** What the path is, read by screen readers. */
  label?: string;
  /** How big the steps and their letters are. */
  size?: Size;
  variant?: BreadcrumbsVariant;
  /** Any CSS color for the step you are at. */
  color?: string;
  className?: string;
};

/** The path to where you are. */
export function Breadcrumbs({ items, max = 5, label = "Path", variant = "default", size, color, className }: BreadcrumbsProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const arrows = variant === "arrows";
  const gooey = variant === "gooey";
  const move = reduce ? still : variant === "fold" || gooey ? bouncy : spring;
  const hidden = !all && items.length > Math.max(2, max) ? items.length - Math.max(2, max) : 0;
  const steps = items.map((item, i) => ({ item, i, key: items.slice(0, i + 1).map((one) => one.label).join("/") })).filter(({ i }) => !(hidden && i > 0 && i <= hidden));

  const shape = (last: boolean, first: boolean) =>
    cn(
      "relative flex h-7 max-w-56 items-center gap-1.5 rounded-lg px-2 text-sm whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none [&_svg]:size-3.5 [&_svg]:shrink-0",
      focusRing,
      last ? "font-medium text-(--tint,var(--foreground))" : "text-muted-foreground hover:text-foreground",
      !arrows && !gooey && "hover:bg-foreground/8 data-[state=open]:bg-foreground/8",
      gooey && ["h-8 rounded-full px-3.5", last && "text-(--tint-ink,var(--foreground))"],
      arrows && [
        "h-8 rounded-none pr-5 focus-visible:ring-inset",
        first ? "pl-3 [clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%)]" : "-ml-1.5 pl-5 [clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%,10px_50%)]",
        last ? "bg-(--tint,color-mix(in_oklab,var(--foreground)_18%,var(--card))) text-(--tint-ink,var(--foreground))" : "bg-foreground/8 hover:bg-foreground/12",
      ],
    );

  return (
    <nav aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("max-w-full text-sm", className)}>
      <ol className={cn("relative flex w-fit max-w-full flex-wrap items-center gap-y-1", arrows && "overflow-hidden rounded-lg", variant === "glass" && [glass, "rounded-xl p-1 shadow-lg"])}>
        {gooey && !reduce && <li aria-hidden className="absolute"><Goo id={id} blur={4} /></li>}
        <AnimatePresence initial={false} mode="popLayout">
          {steps.map(({ item, i, key }, n) => {
            const last = i === items.length - 1;
            const inside = (
              <>
                {item.icon && <span aria-hidden className="flex">{item.icon}</span>}
                <span className="truncate">{item.label}</span>
              </>
            );
            const step = item.items ? (
              <DropdownMenu.Root open={open === key} onOpenChange={(on) => setOpen(on ? key : null)} modal={false}>
                <DropdownMenu.Trigger aria-current={last ? "page" : undefined} className={cn(shape(last, n === 0), "cursor-pointer")}>{inside}</DropdownMenu.Trigger>
                <AnimatePresence>
                  {open === key && (
                    <DropdownMenu.Portal forceMount>
                      <DropdownMenu.Content forceMount asChild align="start" sideOffset={6} collisionPadding={8} loop>
                        <MenuPanel parts={DropdownMenu} items={item.items.map((one) => (one.label === item.label ? { ...one, checked: true } : one))} variant={variant === "fold" ? "cascade" : menuLook(variant)} color={color} size={size} />
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  )}
                </AnimatePresence>
              </DropdownMenu.Root>
            ) : item.href ? (
              <a href={item.href} onClick={item.onSelect} aria-current={last ? "page" : undefined} className={shape(last, n === 0)}>{inside}</a>
            ) : item.onSelect && !last ? (
              <button type="button" onClick={item.onSelect} className={cn(shape(last, n === 0), "cursor-pointer")}>{inside}</button>
            ) : (
              <span aria-current={last ? "page" : undefined} className={cn(shape(last, n === 0), "hover:bg-transparent", arrows && last && "hover:bg-(--tint,color-mix(in_oklab,var(--foreground)_18%,var(--card)))")}>{inside}</span>
            );
            return (
              <Fragment key={key}>
                <motion.li
                  layout={reduce ? false : "position"}
                  initial={reduce ? false : variant === "fold" ? { opacity: 0, rotateY: -90 } : gooey ? { opacity: 0, x: -30, scale: 0.6 } : { opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0, scale: 1, rotateY: 0 }}
                  exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, x: -10, transition: { duration: 0.12 } }}
                  transition={move}
                  style={{ transformPerspective: 500, transformOrigin: "0% 50%" }}
                  className={cn("relative flex items-center", gooey && "-ml-1 first:ml-0")}
                >
                  {n > 0 && !arrows && !gooey && <ChevronRight aria-hidden className="mx-0.5 size-3.5 shrink-0 text-muted-foreground/70" />}
                  {gooey && (
                    <span aria-hidden className="absolute -inset-x-3 inset-y-0" style={reduce ? undefined : { filter: `url(#${id})` }}>
                      {n > 0 && <span className={cn("absolute top-1/2 left-0.5 h-3 w-6 -translate-y-1/2", blob)} />}
                      <span className={cn("absolute inset-x-3 inset-y-0 rounded-full transition-colors duration-300", last ? "bg-(--tint,color-mix(in_oklab,var(--foreground)_22%,var(--card)))" : blob)} />
                    </span>
                  )}
                  {step}
                </motion.li>
                {hidden > 0 && i === 0 && (
                  <motion.li key="more" exit={{ opacity: 0, scale: 0.5, transition: { duration: reduce ? 0 : 0.12 } }} className={cn("flex items-center", gooey && "relative")}>
                    {!arrows && !gooey && <ChevronRight aria-hidden className="mx-0.5 size-3.5 shrink-0 text-muted-foreground/70" />}
                    <button type="button" aria-label={`Show ${hidden} more`} onClick={() => setAll(true)} className={cn(shape(false, false), "cursor-pointer", gooey && blob)}><Ellipsis /></button>
                  </motion.li>
                )}
              </Fragment>
            );
          })}
        </AnimatePresence>
      </ol>
    </nav>
  );
}
