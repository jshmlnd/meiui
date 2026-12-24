"use client";

import * as React from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { Check, LoaderCircle, Minus, Pin, Plus, Save, Send, Star, ThumbsDown, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

type Common = {
  size?: "sm" | "md" | "lg";
  /** Corner radius in px. */
  radius?: number;
  /** Any CSS color. Fills solid variants, tints outlined ones, and marks the "on" state of toggles. */
  color?: string;
  disabled?: boolean;
  className?: string;
};
// motion redefines the drag and animation handlers with its own types
type Native = Omit<React.ComponentProps<"button">, keyof Common | "onClick" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "style">;

type PlainVariant = "primary" | "secondary" | "outline" | "ghost";
type PlainProps = Common & Native & { variant?: PlainVariant; href?: undefined; onClick?: React.MouseEventHandler<HTMLButtonElement> };
type LinkProps = Common & Omit<React.ComponentProps<"a">, keyof Common | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "style"> & {
  variant?: PlainVariant;
  /** Makes it a link that looks like a button. */
  href: string;
  disabled?: undefined;
};
type ActionProps = Common & Native & {
  variant: "save" | "delete" | "download" | "send";
  /** Return a promise to show a spinner until it settles. If it rejects, the button goes back to its first state. */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => unknown;
  /** Takes the place of the action's own icon, as for a copy button. */
  icon?: React.ReactNode;
  /** Text once finished. */
  doneLabel?: string;
  /** Milliseconds before it can be used again; 0 stays finished. */
  resetAfter?: number;
};
type ToggleProps = Common & Native & {
  variant: "star" | "pin";
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  /** Text while on. */
  pressedLabel?: string;
};
type AuthProps = Common & { variant: "auth"; onSignIn?: () => void; onSignUp?: () => void; signInLabel?: string; signUpLabel?: string };
type StepperProps = Common & {
  variant: "stepper";
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible name, e.g. "Quantity". */
  label?: string;
};
export type Reaction = "like" | "dislike" | null;
type LikeProps = Common & {
  variant: "like";
  value?: Reaction;
  defaultValue?: Reaction;
  onValueChange?: (value: Reaction) => void;
  /** Like count excluding this user's like. Omit to hide it. */
  likes?: number;
};
export type ButtonMenuItem = { label: string; icon?: React.ReactNode; onSelect?: () => void; destructive?: boolean };
type MoreProps = Common & { variant: "more"; items: ButtonMenuItem[]; /** Accessible name. */ label?: string };

export type ButtonProps = PlainProps | LinkProps | ActionProps | ToggleProps | AuthProps | StepperProps | LikeProps | MoreProps;
export type ButtonVariant = NonNullable<ButtonProps["variant"]>;

const spring = { type: "spring" as const, stiffness: 420, damping: 28 };
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const base = cn("relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center font-semibold whitespace-nowrap transition-[background-color,border-color,color,filter,opacity] motion-reduce:transition-none disabled:pointer-events-none disabled:opacity-50", focus);
const sizes = {
  sm: "h-8 gap-1.5 px-3 text-xs [&_svg]:size-3.5",
  md: "h-10 gap-2 px-4 text-sm [&_svg]:size-4",
  lg: "h-12 gap-2.5 px-6 text-base [&_svg]:size-5",
};
const heights = { sm: "h-8 text-xs [&_svg]:size-3.5", md: "h-10 text-sm [&_svg]:size-4", lg: "h-12 text-base [&_svg]:size-5" };
const squares = { sm: "w-8", md: "w-10", lg: "w-12" };

// --btn is the color prop; without it each skin falls back to the theme
const solid = "bg-[var(--btn,var(--primary))] text-[var(--btn-fg,var(--primary-foreground))] shadow-sm hover:brightness-90 dark:hover:brightness-110";
const outline = "border border-[var(--btn,var(--border))] bg-card text-[var(--btn,var(--foreground))] shadow-sm hover:bg-muted";
const skins = {
  primary: solid,
  secondary: "bg-[var(--btn,var(--secondary))] text-[var(--btn-fg,var(--secondary-foreground))] shadow-sm hover:brightness-95 dark:hover:brightness-125",
  outline,
  ghost: "text-[var(--btn,var(--foreground))] hover:bg-muted",
  save: solid,
  send: solid,
  download: outline,
  delete: "bg-[var(--btn,#DC2626)] text-[var(--btn-fg,#fff)] shadow-sm hover:brightness-90",
};

function look(radius: number, color?: string) {
  return {
    borderRadius: radius, // inline so motion can correct it while the width animates
    // black or white text, whichever reads better on the color
    ...(color && { "--btn": color, "--btn-fg": `oklch(from ${color} clamp(0, (0.68 - l) * 1000, 1) 0 0)` }),
  } as React.CSSProperties;
}

function useValue<T>(value: T | undefined, initial: T, onChange?: (value: T) => void) {
  const [inner, setInner] = React.useState(initial);
  const set = (next: T) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  return [value === undefined ? inner : value, set] as const;
}

function RollItem(props: React.ComponentProps<typeof motion.span>) {
  const present = useIsPresent(); // the text on its way out must not be read twice
  return <motion.span aria-hidden={!present || undefined} className="block" {...props} />;
}

const rollVariants = { enter: (dir: number) => ({ y: `${dir * 100}%`, opacity: 0 }), rest: { y: 0, opacity: 1 }, exit: (dir: number) => ({ y: `${-dir * 100}%`, opacity: 0 }) };

/** Text that rolls to its next value: up when dir is 1, down when it is -1. */
function Roll({ text, dir = 1 }: { text: string; dir?: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-flex justify-center overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <RollItem key={text} custom={dir} variants={rollVariants} initial="enter" animate="rest" exit="exit" transition={reduce ? { duration: 0 } : spring}>
          {text}
        </RollItem>
      </AnimatePresence>
    </span>
  );
}

function RollNumber({ value }: { value: number }) {
  const [last, setLast] = React.useState({ value, dir: 1 });
  if (value !== last.value) setLast({ value, dir: value > last.value ? 1 : -1 });
  return <Roll text={value.toLocaleString("en-US")} dir={last.dir} />;
}

function PlainButton({ variant = "primary", size = "md", radius = 12, color, className, ...props }: PlainProps | LinkProps) {
  const reduce = useReducedMotion();
  const shared = { whileTap: reduce ? undefined : { scale: 0.96 }, style: look(radius, color), className: cn(base, sizes[size], skins[variant], className) };
  return props.href !== undefined ? <motion.a {...shared} {...props} /> : <motion.button type="button" {...shared} {...props} />;
}

const svg = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const move = "transition-transform duration-300 motion-reduce:transition-none";

// The icon hints at the action on hover, then leaves in the direction the action goes.
const actions = {
  save: { label: "Save", done: "Saved", icon: <Save />, exit: { scale: 0.4, opacity: 0 } },
  delete: {
    label: "Delete",
    done: "Deleted",
    icon: (
      <svg {...svg}>
        <path className={cn(move, "origin-bottom-left group-hover:-translate-y-0.5 group-hover:-rotate-12")} d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
        <path d="M19 9v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9M10 12v5M14 12v5" />
      </svg>
    ),
    exit: { scale: 0.4, y: 8, opacity: 0 },
  },
  download: {
    label: "Download",
    done: "Downloaded",
    icon: (
      <svg {...svg}>
        <path className={cn(move, "group-hover:translate-y-0.5")} d="M12 3v12M7 10l5 5 5-5" />
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      </svg>
    ),
    exit: { y: 14, opacity: 0 },
  },
  send: { label: "Send", done: "Sent", icon: <Send className={cn(move, "group-hover:translate-x-0.5 group-hover:-translate-y-0.5")} />, exit: { x: 22, y: -22, opacity: 0 } },
};

function ActionButton({ variant, size = "md", radius = 12, color, className, children, icon, doneLabel, resetAfter = 2000, onClick, ...props }: ActionProps) {
  const reduce = useReducedMotion();
  const [state, setState] = React.useState<"idle" | "busy" | "done">("idle");
  const running = React.useRef(false); // ref, not state: a second click can land before the re-render
  const action = actions[variant];
  const done = doneLabel ?? action.done;

  React.useEffect(() => {
    if (state !== "done" || !resetAfter) return;
    const id = setTimeout(() => {
      running.current = false;
      setState("idle");
    }, resetAfter);
    return () => clearTimeout(id);
  }, [state, resetAfter]);

  const run = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (running.current) return e.preventDefault(); // also stops a second form submit
    running.current = true;
    try {
      const result = onClick?.(e);
      if (result instanceof Promise) {
        setState("busy");
        await result;
      }
      setState("done");
    } catch (error) {
      running.current = false;
      setState("idle");
      throw error; // the caller's error stays visible to its own reporting
    }
  };

  const t = reduce ? { duration: 0 } : spring;
  const text = state === "done" ? done : (children ?? action.label);
  return (
    <>
      <motion.button
        type="button"
        layout
        layoutDependency={state}
        transition={t}
        whileTap={reduce ? undefined : { scale: 0.96 }}
        aria-busy={state === "busy" || undefined}
        aria-disabled={state !== "idle" || undefined}
        onClick={run}
        style={look(radius, color)}
        className={cn(base, "group", sizes[size], skins[variant], state !== "idle" && "cursor-default", className)}
        {...props}
      >
        <motion.span layout="position" layoutDependency={state} transition={t} className="relative flex" aria-hidden>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={state}
              className="flex"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={state === "idle" ? { scale: 0.4, opacity: 0 } : action.exit}
              transition={t}
            >
              {state === "idle" ? (icon ?? action.icon) : state === "busy" ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Check strokeWidth={3} />}
            </motion.span>
          </AnimatePresence>
        </motion.span>
        <motion.span layout="position" layoutDependency={state} transition={t} className="flex">
          {typeof text === "string" ? <Roll text={text} /> : text}
        </motion.span>
      </motion.button>
      <span role="status" className="sr-only">{state === "done" ? done : ""}</span>
    </>
  );
}

const toggles = {
  star: { label: "Star", on: "Starred", Icon: Star, color: "#FACC15" },
  pin: { label: "Pin", on: "Pinned", Icon: Pin, color: "#F43F5E" },
};

function ToggleButton({ variant, size = "md", radius = 12, color, className, children, pressed, defaultPressed = false, onPressedChange, pressedLabel, ...props }: ToggleProps) {
  const reduce = useReducedMotion();
  const [on, setOn] = useValue(pressed, defaultPressed, onPressedChange);
  const [bursts, setBursts] = React.useState(0);
  const { label, on: onLabel, Icon, color: fallback } = toggles[variant];
  const tint = color ?? fallback;
  const t = reduce ? { duration: 0 } : spring;
  // the pin leans while loose and stands up straight once pinned
  const pose = variant === "pin" ? { rotate: on ? 0 : 45, y: 0 } : { rotate: on ? 72 : 0 };
  const text = on ? (pressedLabel ?? onLabel) : (children ?? label);
  return (
    <motion.button
      type="button"
      layout
      layoutDependency={on}
      transition={t}
      whileTap={reduce ? undefined : { scale: 0.96 }}
      aria-pressed={on}
      onClick={() => {
        if (!on) setBursts((b) => b + 1);
        setOn(!on);
      }}
      style={look(radius)}
      className={cn(base, sizes[size], outline, className)}
      {...props}
    >
      <motion.span layout="position" layoutDependency={on} transition={t} className="relative flex" aria-hidden>
        {!reduce && bursts > 0 && (
          <motion.span key={bursts} className="absolute inset-0 rounded-full border-2" style={{ borderColor: tint }} initial={{ scale: 0.6, opacity: 0.8 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 0.5, ease: "easeOut" }} />
        )}
        <motion.span className="flex" initial={false} animate={pose} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 14 }}>
          <Icon style={on ? { color: tint, fill: tint } : undefined} />
        </motion.span>
      </motion.span>
      <motion.span layout="position" layoutDependency={on} transition={t} className="flex">
        {typeof text === "string" ? <Roll text={text} dir={on ? 1 : -1} /> : text}
      </motion.span>
    </motion.button>
  );
}

const group = "inline-flex shrink-0 items-stretch border border-border bg-card font-semibold text-foreground shadow-sm select-none";
const segment = cn("relative flex cursor-pointer items-center justify-center transition-colors motion-reduce:transition-none disabled:pointer-events-none", focus, "focus-visible:z-10 focus-visible:ring-offset-0");

function AuthButton({ size = "md", radius = 12, color, disabled, className, onSignIn, onSignUp, signInLabel = "Sign in", signUpLabel = "Sign up" }: AuthProps) {
  const reduce = useReducedMotion();
  const pill = React.useId();
  const [active, setActive] = React.useState<"in" | "up">("up"); // the pill rests on Sign up and follows the pointer or focus
  return (
    <div role="group" onPointerLeave={() => setActive("up")} style={look(radius, color)} className={cn(group, "p-1", heights[size], disabled && "opacity-50", className)}>
      {([["in", signInLabel, onSignIn], ["up", signUpLabel, onSignUp]] as const).map(([id, label, onClick]) => (
        <button
          key={id}
          type="button"
          disabled={disabled}
          onClick={onClick}
          onPointerEnter={() => setActive(id)}
          onFocus={() => setActive(id)}
          style={{ borderRadius: Math.max(0, radius - 4) }}
          className={cn(segment, "whitespace-nowrap", size === "sm" ? "px-2.5" : size === "lg" ? "px-5" : "px-3.5", active === id ? "text-[var(--btn-fg,var(--primary-foreground))]" : "text-muted-foreground")}
        >
          {active === id && <motion.span layoutId={pill} aria-hidden className="absolute inset-0 bg-[var(--btn,var(--primary))]" style={{ borderRadius: Math.max(0, radius - 4) }} transition={reduce ? { duration: 0 } : spring} />}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

function StepperButton({ size = "md", radius = 12, color, disabled, className, value, defaultValue = 1, onValueChange, min = 0, max = Infinity, step = 1, label = "Quantity" }: StepperProps) {
  const reduce = useReducedMotion();
  const [count, setCount] = useValue(value, defaultValue, onValueChange);
  // toFixed drops float noise such as 0.1 + 0.2
  const change = (by: number) => setCount(Math.min(max, Math.max(min, Number((count + by).toFixed(10)))));
  const button = (name: string, by: number, Icon: typeof Plus, atLimit: boolean) => (
    <motion.button
      type="button"
      aria-label={name}
      disabled={disabled}
      aria-disabled={atLimit || undefined} // not disabled: that would drop keyboard focus on reaching the limit
      onClick={() => !atLimit && change(by)}
      whileTap={reduce || atLimit ? undefined : { scale: 0.85 }}
      style={{ borderRadius: Math.max(0, radius - 1) }}
      className={cn(segment, squares[size], "text-[var(--btn,var(--foreground))]", atLimit ? "cursor-default opacity-35" : "hover:bg-muted")}
    >
      <Icon aria-hidden />
    </motion.button>
  );
  return (
    <div role="group" aria-label={label} style={look(radius, color)} className={cn(group, heights[size], disabled && "opacity-50", className)}>
      {button("Decrease", -step, Minus, count <= min)}
      <output className="flex min-w-[3ch] items-center justify-center tabular-nums">
        <RollNumber value={count} />
      </output>
      {button("Increase", step, Plus, count >= max)}
    </div>
  );
}

function LikeButton({ size = "md", radius = 12, color, disabled, className, value, defaultValue = null, onValueChange, likes }: LikeProps) {
  const reduce = useReducedMotion();
  const [reaction, setReaction] = useValue<Reaction>(value, defaultValue, onValueChange);
  return (
    <div role="group" aria-label="Reaction" style={look(radius, color)} className={cn(group, heights[size], disabled && "opacity-50", className)}>
      {([["like", "Like", ThumbsUp, -18], ["dislike", "Dislike", ThumbsDown, 18]] as const).map(([id, name, Icon, tilt]) => {
        const on = reaction === id;
        return (
          <React.Fragment key={id}>
            {id === "dislike" && <span aria-hidden className="my-2 w-px bg-border" />}
            <button
              type="button"
              aria-label={id === "like" && likes !== undefined ? `Like, ${(likes + (on ? 1 : 0)).toLocaleString("en-US")}` : name}
              aria-pressed={on}
              disabled={disabled}
              onClick={() => setReaction(on ? null : id)}
              style={{ borderRadius: Math.max(0, radius - 1) }}
              className={cn(segment, "gap-2 hover:bg-muted", size === "sm" ? "px-2.5" : size === "lg" ? "px-4" : "px-3")}
            >
              {/* keyed on the state so the thumb kicks once each time it turns on */}
              <motion.span
                key={String(on)}
                className="flex"
                initial={false}
                animate={on && !reduce ? { rotate: [0, tilt, 0], y: [0, tilt / 5, 0], scale: [1, 1.25, 1] } : {}}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <Icon aria-hidden className={on ? "fill-current text-[var(--btn,var(--foreground))]" : "text-muted-foreground"} />
              </motion.span>
              {id === "like" && likes !== undefined && (
                <span aria-hidden className="tabular-nums">
                  <RollNumber value={likes + (on ? 1 : 0)} />
                </span>
              )}
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}

function MoreButton({ size = "md", radius = 12, color, disabled, className, items, label = "More options" }: MoreProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const t = reduce ? { duration: 0 } : spring;
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild disabled={disabled}>
        <motion.button type="button" aria-label={label} initial="rest" whileHover={reduce ? undefined : "hover"} whileTap={reduce ? undefined : { scale: 0.92 }} style={look(radius, color)} className={cn(base, sizes[size], outline, squares[size], "px-0", open && "bg-muted", className)}>
          {/* the row of dots turns upright while the menu is open */}
          <motion.span aria-hidden className="flex gap-[3px]" initial={false} animate={{ rotate: open ? 90 : 0 }} transition={t}>
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="size-1 rounded-full bg-current" variants={{ rest: { y: 0 }, hover: { y: open ? 0 : [0, -4, 0], transition: { duration: 0.4, delay: i * 0.08 } } }} />
            ))}
          </motion.span>
        </motion.button>
      </DropdownMenu.Trigger>
      <AnimatePresence>
        {open && (
          <DropdownMenu.Portal forceMount>
            <DropdownMenu.Content asChild forceMount align="end" sideOffset={8}>
              <motion.div
                className="z-50 min-w-40 rounded-2xl border border-border bg-card p-1.5 text-card-foreground shadow-xl outline-none"
                style={{ transformOrigin: "var(--radix-dropdown-menu-content-transform-origin)" }}
                initial={{ opacity: 0, scale: reduce ? 1 : 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.92 }}
                transition={reduce ? { duration: 0 } : { duration: 0.15 }}
              >
                {items.map((item) => (
                  <DropdownMenu.Item key={item.label} onSelect={item.onSelect} className={cn("flex cursor-default items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium outline-none data-[highlighted]:bg-muted [&_svg]:size-4", item.destructive && "text-destructive")}>
                    {item.icon}
                    {item.label}
                  </DropdownMenu.Item>
                ))}
              </motion.div>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        )}
      </AnimatePresence>
    </DropdownMenu.Root>
  );
}

/** One button for the common jobs; `variant` picks the look and the behavior that goes with it. */
export function Button(props: ButtonProps) {
  switch (props.variant) {
    case "save":
    case "delete":
    case "download":
    case "send":
      return <ActionButton {...props} />;
    case "star":
    case "pin":
      return <ToggleButton {...props} />;
    case "auth":
      return <AuthButton {...props} />;
    case "stepper":
      return <StepperButton {...props} />;
    case "like":
      return <LikeButton {...props} />;
    case "more":
      return <MoreButton {...props} />;
    default:
      return <PlainButton {...props} />;
  }
}
