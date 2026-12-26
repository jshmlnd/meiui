"use client";

import { Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Glide } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { paint, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a flat bar with a line below.
 * command: the title is a search box in the middle, which widens under the pointer.
 * islands: its parts float next to each other.
 * glass: a see-through bar.
 */
export type TitleBarVariant = "default" | "command" | "islands" | "glass";

export type TitleBarProps = {
  /** The open file or page. A new one rolls in. */
  title: string;
  /** Shown quietly after the title, such as the project. */
  subtitle?: string;
  /** The app's icon. */
  icon?: React.ReactNode;
  /** Puts a dot before the title. */
  unsaved?: boolean;
  /** Whose window buttons to show. "none" suits a page, or a window that has its own. */
  controls?: "windows" | "mac" | "none";
  onMinimize?: () => void;
  onClose?: () => void;
  /** Controls it yourself. Otherwise the button only changes its picture. */
  maximized?: boolean;
  onMaximizedChange?: (maximized: boolean) => void;
  /** For `command`: pressing the title. */
  onCommand?: () => void;
  /** Shown in the search box, such as "Ctrl P". It is only a hint: listen for the keys yourself. */
  shortcut?: string;
  /** Placed after the icon, such as Menu Buttons. */
  children?: React.ReactNode;
  /** Placed at the end, before the window buttons. */
  actions?: React.ReactNode;
  /** How big the bar and what is in it are. */
  size?: Size;
  variant?: TitleBarVariant;
  /** Any CSS color for the bar. Its text turns black or white to suit. */
  color?: string;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 420, damping: 30 };
const still = { duration: 0 };
// in Electron and Tauri the bar moves the window, and its buttons stay buttons
const solid = "[-webkit-app-region:no-drag]";

/** The square, and the one behind it once the window is maximized. */
function MaximizeIcon({ on }: { on: boolean }) {
  const reduce = useReducedMotion();
  const move = reduce ? still : spring;
  return (
    <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-hidden className="size-3">
      <motion.path d="M4 3.5V2.5a1 1 0 0 1 1-1h4.5a1 1 0 0 1 1 1V7a1 1 0 0 1-1 1h-1" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={move} />
      <motion.rect rx="1" initial={false} animate={on ? { x: 1.5, y: 3.5, width: 7, height: 7 } : { x: 1.5, y: 1.5, width: 9, height: 9 }} transition={move} />
    </svg>
  );
}

function WindowButtons({ mac, maximized, onMinimize, onMaximize, onClose }: { mac: boolean; maximized: boolean; onMinimize?: () => void; onMaximize: () => void; onClose?: () => void }) {
  const [near, setNear] = useState<string | null>(null);
  const buttons = [
    { name: "Minimize", run: onMinimize, icon: <svg viewBox="0 0 12 12" stroke="currentColor" aria-hidden className="size-3"><path d="M1.5 6h9" /></svg>, light: "bg-[#FEBC2E]" },
    { name: maximized ? "Restore" : "Maximize", run: onMaximize, icon: <MaximizeIcon on={maximized} />, light: "bg-[#28C840]" },
    { name: "Close", run: onClose, icon: <X aria-hidden className="size-3.5" />, light: "bg-[#FF5F57]" },
  ];
  if (mac)
    return (
      <div className={cn("group/lights flex shrink-0 items-center gap-2 px-1", solid)}>
        {[buttons[2], buttons[0], buttons[1]].map(({ name, run, icon, light }) => (
          <motion.button key={light} type="button" aria-label={name} onClick={run} whileTap={{ scale: 0.8 }} className={cn("relative grid size-3 cursor-pointer place-items-center rounded-full text-black/60 outline-none after:absolute after:-inset-1.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card", light)}>
            <span className="flex scale-50 opacity-0 transition duration-200 group-focus-within/lights:scale-75 group-focus-within/lights:opacity-100 group-hover/lights:scale-75 group-hover/lights:opacity-100 motion-reduce:transition-none [&_svg]:stroke-[1.75]">{icon}</span>
          </motion.button>
        ))}
      </div>
    );
  return (
    <div onPointerLeave={() => setNear(null)} className={cn("relative flex shrink-0 self-stretch", solid)}>
      <Glide on={near} className={cn("transition-colors duration-150", near === "Close" && "bg-[#E81123]")} />
      {buttons.map(({ name, run, icon, light }) => {
        const key = name === "Close" ? name : light;
        return (
          <button key={light} type="button" data-glide={key} aria-label={name} onClick={run} onPointerEnter={() => setNear(key)} className={cn("relative grid w-9 cursor-pointer place-items-center text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset @xs:w-11", near === key && key === "Close" && "text-white")}>
            {icon}
          </button>
        );
      })}
    </div>
  );
}

/** The bar at the top of an app window. Double-click it to maximize. Under 320px wide only the title and the window buttons stay. */
export function TitleBar({ title, subtitle, icon, unsaved = false, controls = "windows", onMinimize, onClose, maximized, onMaximizedChange, onCommand, shortcut, children, actions, variant = "default", size = "md", color, className }: TitleBarProps) {
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(false);
  const big = maximized ?? own;
  const islands = variant === "islands";
  const toggle = () => {
    setOwn(!big);
    onMaximizedChange?.(!big);
  };
  const buttons = controls !== "none" && <WindowButtons mac={controls === "mac"} maximized={big} onMinimize={onMinimize} onMaximize={toggle} onClose={onClose} />;
  const island = islands && "rounded-2xl border border-border bg-card shadow-lg shadow-black/20";

  const text = (
    <span className="flex min-w-0 items-center gap-2 overflow-hidden">
      <AnimatePresence initial={false}>
        {unsaved && <motion.span key="dot" role="img" aria-label="Unsaved changes" initial={{ scale: 0, width: 0 }} animate={{ scale: 1, width: 8 * scaleOf[size] }} exit={{ scale: 0, width: 0 }} transition={reduce ? still : spring} className="h-2 shrink-0 rounded-full bg-current opacity-70" />}
      </AnimatePresence>
      <span className="relative flex h-5 min-w-0 items-center">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={title} initial={reduce ? false : { y: 16, opacity: 0, filter: "blur(4px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={reduce ? { opacity: 0, transition: still } : { y: -16, opacity: 0, filter: "blur(4px)" }} transition={spring} className="truncate font-medium">
            {title}
          </motion.span>
        </AnimatePresence>
      </span>
      {subtitle && <span className="hidden truncate text-muted-foreground @xl:inline">{subtitle}</span>}
    </span>
  );

  return (
    <header
      style={{ ...paint(color), ...sized(size) }}
      onDoubleClick={(e) => controls !== "none" && !(e.target as HTMLElement).closest("button, input, a, [role=menu]") && toggle()}
      className={cn(
        "@container relative h-11 w-full min-w-0 text-sm text-foreground select-none [-webkit-app-region:drag]",
        !islands && "overflow-hidden",
        (variant === "default" || variant === "command") && "border-b border-border bg-card",
        variant === "glass" && "border-b border-foreground/15 bg-[color-mix(in_oklab,var(--card)_55%,transparent)] backdrop-blur-xl",
        className,
      )}
    >
      <div className={cn("grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-stretch @2xl:grid-cols-[1fr_minmax(0,auto)_1fr]", islands ? "gap-2" : "gap-3")}>
        <div className={cn("col-start-1 items-center gap-2 justify-self-start pl-3", controls === "mac" ? "flex" : "hidden @xs:flex", island, islands && "pr-3 empty:hidden")}>
          {controls === "mac" && buttons}
          {icon && <span aria-hidden className="hidden shrink-0 @xs:flex [&_svg]:size-4">{icon}</span>}
          {children && <div className={cn("hidden items-center @xs:flex", solid)}>{children}</div>}
        </div>
        {variant === "command" ? (
          <motion.button
            type="button"
            onClick={onCommand}
            whileHover={reduce ? undefined : { paddingInline: 28 * scaleOf[size] }}
            whileTap={reduce ? undefined : { scale: 0.98 }}
            transition={spring}
            className={cn("col-start-2 my-1.5 flex max-w-full min-w-0 cursor-pointer items-center gap-2 justify-self-center rounded-lg border border-border bg-background px-4 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring", solid)}
          >
            <Search aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            {text}
            {shortcut && <kbd className="hidden shrink-0 pl-4 font-sans text-xs text-muted-foreground @lg:inline">{shortcut}</kbd>}
          </motion.button>
        ) : (
          <div className={cn("col-start-2 flex max-w-full min-w-0 items-center justify-self-center", island, islands && "px-4")}>{text}</div>
        )}
        <div className={cn("col-start-3 flex items-stretch gap-1 justify-self-end", island, islands && "overflow-hidden")}>
          {actions && <div className={cn("hidden items-center gap-1 px-2 @xs:flex", solid)}>{actions}</div>}
          {controls === "windows" && buttons}
        </div>
      </div>
    </header>
  );
}
