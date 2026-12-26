"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Menubar } from "radix-ui";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { MenuPanel, type MenuItem } from "@/registry/mei/menu-panel/menu-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a pill glides between the buttons, and the next menu slides in from the side you came from.
 * gooey: a liquid pill, and menus that spread out of a drop.
 * cascade: rows that tumble down one after the other.
 * glass: a see-through row and menus.
 * compact: one button that unfolds into the row.
 */
export type MenuButtonsVariant = "default" | "gooey" | "cascade" | "glass" | "compact";
export type MenuButtonsItem = MenuItem;

export type MenuButtonsProps = {
  /** The buttons, each with the rows of its menu. Labels have to differ. */
  menus: { label: string; items: MenuButtonsItem[] }[];
  /** What the row is, read by screen readers. */
  label?: string;
  /** How big the buttons and the menus are. */
  size?: Size;
  variant?: MenuButtonsVariant;
  /** Any CSS color for the button and row under the pointer. Their text turns black or white to suit. */
  color?: string;
  /** Merged onto the row of buttons. */
  className?: string;
  /** Merged onto the menus. */
  menuClassName?: string;
};

/** The row of menus at the top of an app: File, Edit, View. Once one is open, pointing at the next opens that. */
export function MenuButtons({ menus, label = "Menu", variant = "default", size, color, className, menuClassName }: MenuButtonsProps) {
  const reduce = useReducedMotion();
  const [{ open, from }, setOpen] = useState({ open: "", from: 0 });
  const [near, setNear] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState(false);
  const compact = variant === "compact";
  const at = (name: string) => menus.findIndex((menu) => menu.label === name);
  const lit = open || near;

  const row = (
    <Menubar.Root
      aria-label={label}
      value={open}
      onValueChange={(next) => setOpen((now) => ({ open: next, from: now.open && next ? Math.sign(at(next) - at(now.open)) : 0 }))}
      onPointerLeave={() => setNear(null)}
      className={cn("relative flex w-max items-center", variant === "glass" && "rounded-xl border border-foreground/15 bg-card/60 p-1 backdrop-blur-xl", !compact && className)}
    >
      <Glide on={lit} gooey={variant === "gooey" && !reduce} className={cn(variant === "glass" ? "inset-y-1 rounded-lg" : variant === "gooey" ? "rounded-full" : "rounded-lg")} />
      {menus.map((menu) => (
        <Menubar.Menu key={menu.label} value={menu.label}>
          <Menubar.Trigger
            data-glide={menu.label}
            onPointerEnter={() => setNear(menu.label)}
            onFocus={() => setNear(menu.label)}
            onBlur={() => setNear(null)}
            className={cn("relative h-8 shrink-0 cursor-default rounded-lg px-3 text-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset transition-colors duration-150 motion-reduce:transition-none", lit === menu.label ? litInk : "text-muted-foreground")}
          >
            {menu.label}
          </Menubar.Trigger>
          {/* on the way to the next menu it goes at once: one that is still leaving would close the new one */}
          {(!open || open === menu.label) && (
            <AnimatePresence>
              {open === menu.label && (
                <Menubar.Portal forceMount key="menu">
                  <Menubar.Content forceMount asChild align="start" sideOffset={8} collisionPadding={8} loop>
                    <MenuPanel parts={Menubar} items={menu.items} from={variant === "gooey" ? 0 : from} variant={compact ? "default" : variant} color={color} size={size} className={menuClassName} />
                  </Menubar.Content>
                </Menubar.Portal>
              )}
            </AnimatePresence>
          )}
        </Menubar.Menu>
      ))}
    </Menubar.Root>
  );

  if (!compact) return <div style={{ ...tint(color), ...sized(size) }} className="contents">{row}</div>;
  return (
    <div style={{ ...tint(color), ...sized(size) }} className={cn("flex w-fit max-w-full items-center rounded-xl", className)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={unfolded}
        onClick={() => setUnfolded(!unfolded)}
        className={cn("grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring", unfolded ? [litFill, litInk] : "text-muted-foreground hover:text-foreground")}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={String(unfolded)} initial={reduce ? false : { rotate: -90, scale: 0.4, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: reduce ? 0 : 90, scale: reduce ? 1 : 0.4, opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }} className="flex [&_svg]:size-4">
            {unfolded ? <X aria-hidden /> : <Menu aria-hidden />}
          </motion.span>
        </AnimatePresence>
      </button>
      <motion.div inert={!unfolded} initial={false} animate={{ width: unfolded ? "auto" : 0, opacity: unfolded ? 1 : 0 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 30 }} className="min-w-0 overflow-hidden">
        <div className="pl-1">{row}</div>
      </motion.div>
    </div>
  );
}
