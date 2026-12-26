"use client";

import { ChevronRight, PanelLeft } from "lucide-react";
import { motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, card, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Fold } from "@/registry/mei/fold/fold";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a full bar that folds to its icons.
 * icons: only icons, which say their name beside them.
 * floating: a card with room around it.
 * gooey: a liquid mark that flows to the page you pick.
 * glass: a see-through card.
 */
export type AppSidebarVariant = "default" | "icons" | "floating" | "gooey" | "glass";
export type SidebarItem = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Such as a number of new things. */
  badge?: React.ReactNode;
  /** Makes it a link. */
  href?: string;
  /** Pages below this one. */
  items?: { id: string; label: string; href?: string; badge?: React.ReactNode }[];
};
export type SidebarGroup = {
  /** Without one, the items just stand there. */
  title?: string;
  items: SidebarItem[];
};

export type AppSidebarProps = {
  groups: SidebarGroup[];
  value?: string;
  /** The id of the page that is open. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  collapsed?: boolean;
  /** Whether it is folded to its icons. */
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Stands at the top, such as your logo. It is told whether the bar is folded. */
  header?: React.ReactNode | ((collapsed: boolean) => React.ReactNode);
  /** Stands at the bottom, such as the account. It is told whether the bar is folded. */
  footer?: React.ReactNode | ((collapsed: boolean) => React.ReactNode);
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the bar, its icons and letters are. */
  size?: Size;
  variant?: AppSidebarVariant;
  /** Any CSS color for the open page. */
  color?: string;
  className?: string;
};

/** The pages of an app. It folds to its icons to leave more room. */
export function AppSidebar({ groups, value, defaultValue, onValueChange, collapsed, defaultCollapsed = false, onCollapsedChange, header, footer, label = "Main", variant = "default", size, color, className }: AppSidebarProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const items = groups.flatMap((group) => group.items);
  const [own, setOwn] = useState(defaultValue ?? items[0]?.id);
  const [folded, setFolded] = useState(defaultCollapsed);
  const now = value ?? own;
  const parent = items.find((item) => item.items?.some((page) => page.id === now));
  const [opened, setOpened] = useState<string[]>(parent ? [parent.id] : []);
  const icons = variant === "icons";
  const small = icons || (collapsed ?? folded);
  const gooey = variant === "gooey" && !reduce;
  const move = reduce ? still : { ...spring, stiffness: 300 };
  const slot = (part: AppSidebarProps["header"]) => (typeof part === "function" ? part(small) : part);

  const fold = (next: boolean) => {
    setFolded(next);
    onCollapsedChange?.(next);
  };
  const go = (page: string) => {
    setOwn(page);
    onValueChange?.(page);
  };
  // folded, the page above stands in for the one below it
  const lit = small && parent ? parent.id : parent && !opened.includes(parent.id) ? parent.id : now;
  const row = (item: { id: string; label: string; href?: string; badge?: React.ReactNode; icon?: React.ReactNode; items?: unknown[] }, below = false) => {
    const on = lit === item.id;
    const open = opened.includes(item.id);
    const folds = !!item.items?.length;
    const press = () => {
      if (!folds) return go(item.id);
      if (small && !icons) {
        fold(false);
        return setOpened([...new Set([...opened, item.id])]);
      }
      if (icons) return go((item.items as { id: string }[])[0].id);
      setOpened(open ? opened.filter((one) => one !== item.id) : [...opened, item.id]);
    };
    const inside = (
      <>
        {item.icon && <span aria-hidden className="grid size-5 shrink-0 place-items-center [&_svg]:size-4.5">{item.icon}</span>}
        <span className={cn("min-w-0 flex-1 truncate text-left transition-opacity duration-150", small && "opacity-0")}>{item.label}</span>
        {item.badge != null && <span className={cn("shrink-0 rounded-full text-xs font-medium tabular-nums", small ? "absolute top-1 right-1 size-2 overflow-hidden bg-(--tint,#DC2626) text-transparent" : ["px-1.5 leading-5", on ? "bg-current/15" : "bg-foreground/8"])}>{item.badge}</span>}
        {folds && !small && <motion.span aria-hidden initial={false} animate={{ rotate: open ? 90 : 0 }} transition={move} className="flex shrink-0"><ChevronRight className="size-3.5" /></motion.span>}
      </>
    );
    const look = cn("relative flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-lg px-2.5 font-medium transition-colors", below ? "h-8 pl-3" : "h-9", on ? [litInk, litFill, "in-data-glided:bg-transparent"] : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground", gooey && "rounded-full", focusRing, "focus-visible:ring-inset");
    const shared = { "aria-current": on && !folds ? ("page" as const) : undefined, "aria-label": small ? item.label : undefined, className: look };
    return (
      <span data-glide={item.id} className="group/tip relative block">
        {item.href && !folds ? <a href={item.href} onClick={press} {...shared}>{inside}</a> : <button type="button" aria-expanded={folds && !small ? open : undefined} aria-controls={folds && open && !small ? `${id}${item.id}` : undefined} onClick={press} {...shared}>{inside}</button>}
        {small && <span aria-hidden className="pointer-events-none absolute top-1/2 left-full z-50 ml-2 -translate-x-2 -translate-y-1/2 scale-90 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-background opacity-0 shadow-lg transition duration-200 group-hover/tip:translate-x-0 group-hover/tip:scale-100 group-hover/tip:opacity-100 group-has-focus-visible/tip:translate-x-0 group-has-focus-visible/tip:scale-100 group-has-focus-visible/tip:opacity-100 motion-reduce:transition-none">{item.label}</span>}
      </span>
    );
  };

  return (
    <motion.nav
      aria-label={label}
      initial={false}
      animate={{ width: small ? "calc(var(--spacing) * 14)" : "calc(var(--spacing) * 60)" }}
      transition={move}
      style={{ ...tint(color), ...sized(size) }}
      // folded, nothing may be cut off, or the names beside the icons could not show
      className={cn("relative z-10 flex h-full shrink-0 flex-col text-sm", variant === "floating" ? cn(boxOf(variant), "m-2 h-[calc(100%-1rem)] shadow-xl shadow-black/10") : variant === "glass" ? cn(glass, "m-2 h-[calc(100%-1rem)] rounded-2xl") : cn(card, "border-y-0 border-l-0"), className)}
    >
      {(header || !icons) && (
        <div className={cn("flex h-14 shrink-0 items-center gap-2 px-2.5", small && "justify-center")}>
          {!(small && !icons) && <div className="min-w-0 flex-1 overflow-hidden">{slot(header)}</div>}
          {!icons && <button type="button" aria-label={small ? "Show the names" : "Fold to icons"} aria-expanded={!small} onClick={() => fold(!small)} className={cn(iconButton, "size-8")}><PanelLeft /></button>}
        </div>
      )}
      <div className={cn("min-h-0 flex-1 px-2.5 pb-2", !small && ["overflow-x-hidden overflow-y-auto", thinScroll])}>
        <div className="relative">
          <Glide on={lit} axis="y" gooey={gooey} watch={`${small} ${opened.join()}`} className={gooey ? "rounded-full" : "rounded-lg"} />
          {groups.map((group, i) => (
            <div key={group.title ?? i} role="group" aria-label={group.title} className={cn(i > 0 && "mt-4")}>
              {group.title && <p aria-hidden className={cn("relative flex h-6 items-center px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground", small && "justify-center px-0")}>{small ? <span className="h-px w-5 bg-border" /> : group.title}</p>}
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    {row(item)}
                    {item.items && !icons && <Fold id={`${id}${item.id}`} open={!small && opened.includes(item.id)}><ul className="mt-0.5 ml-5 space-y-0.5 border-l border-border pl-1.5">{item.items.map((page) => <li key={page.id}>{row(page, true)}</li>)}</ul></Fold>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      {footer && <div className="shrink-0 overflow-hidden border-t border-border p-2.5">{slot(footer)}</div>}
    </motion.nav>
  );
}
