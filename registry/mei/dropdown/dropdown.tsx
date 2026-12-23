"use client";

import * as React from "react";
import { animate, AnimatePresence, motion, useIsPresent, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { Bell, Check, ChevronDown, LoaderCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Common = {
  /** Any CSS color for icons and check marks. Follows the theme when left out; `field` is violet. */
  accent?: string;
  /** Corner radius of the panel in px. */
  radius?: number;
  className?: string;
};

export type DropdownOption = {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  /** `split`: text while a promise returned from `onAction` is pending, and once it is done. */
  pendingLabel?: string;
  doneLabel?: string;
  /** `split`: on success the icon flies off to the top right. Made for a rocket. */
  launch?: boolean;
};
type Choice = Common & {
  options: DropdownOption[];
  value?: string;
  /** Starts on the first option when left out. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  /** Accessible name; `field` also shows it above the box. */
  label?: string;
};
type SelectProps = Choice & { variant?: "select" };
type FieldProps = Choice & { variant: "field" };
type GooeyProps = Choice & { variant: "gooey" };
type SplitProps = Choice & {
  variant: "split";
  /** Called when the main part is clicked, with the option it shows. Return a promise to show its progress; if it rejects, the button goes back to how it was. */
  onAction?: (value: string) => unknown;
};

export type DropdownActivity = { /** Needed with `onRemove`, so the right row leaves. */ id?: string; title: string; description?: string; time?: string; icon?: React.ReactNode; /** Makes the row clickable. */ onSelect?: () => void };
type ActivityProps = Common & {
  variant: "activity";
  items: DropdownActivity[];
  /** Lets rows be swiped away either way, and adds a remove button on hover or focus. Drop the item from `items` here. */
  onRemove?: (item: DropdownActivity) => void;
  /** Header text. "5 New Activities" by default. */
  title?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
};

export type DropdownProps = SelectProps | FieldProps | SplitProps | ActivityProps | GooeyProps;
export type DropdownVariant = NonNullable<DropdownProps["variant"]>;

const spring = { type: "spring" as const, stiffness: 420, damping: 32 };
const still = { duration: 0 };
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-ring";
const iconColor = "text-[var(--dd,var(--muted-foreground))]";
const vars = (accent?: string) => (accent ? { "--dd": accent } : {}) as React.CSSProperties;

function Chevron({ open, className }: { open: boolean; className?: string }) {
  return <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform duration-300 motion-reduce:transition-none", open && "rotate-180", className)} />;
}

// a check mark on a 9 by 7 pixel grid, in drawing order
const PIXELS = [[0, 3], [1, 4], [2, 5], [3, 6], [4, 5], [5, 4], [6, 3], [7, 2], [8, 1]];

function PixelCheck() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 9 7" className="w-4 shrink-0 fill-[var(--dd)]" aria-hidden>
      {PIXELS.map(([x, y], i) => (
        <motion.rect key={x} x={x + 0.08} y={y - 0.42} width={0.84} height={0.84} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 + i * 0.03, duration: 0.05 }} />
      ))}
    </svg>
  );
}

const panel = {
  closed: { opacity: 0, scale: 0.94, y: -8 },
  open: { opacity: 1, scale: 1, y: 0, transition: { ...spring, staggerChildren: 0.04 } },
};
const row = { closed: { opacity: 0, y: -8 }, open: { opacity: 1, y: 0, transition: spring } };

/** What an option row shows: icon, texts and the mark on the picked one. */
function OptionText({ option: o, picked, pixels = false }: { option: DropdownOption; picked: boolean; pixels?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <>
      {o.icon && <span aria-hidden className={cn("relative mt-0.5 flex [&_svg]:size-4", iconColor)}>{o.icon}</span>}
      <span className="relative min-w-0 flex-1">
        <span className="block font-medium">{o.label}</span>
        {o.description && <span className="block text-[13px] text-muted-foreground">{o.description}</span>}
      </span>
      {/* the slot is always there, so the panel is as wide before as after a pick */}
      <span className="relative flex w-4 shrink-0 self-center">
        {picked && (pixels ? <PixelCheck /> : (
          <motion.span initial={reduce ? false : { scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...spring, delay: 0.08 }}>
            <Check aria-hidden className="size-4 text-[var(--dd,currentColor)]" />
          </motion.span>
        ))}
      </span>
    </>
  );
}

/** The option list that select, field and split share. */
function Options({ open, options, value, onPick, accent, radius, align = "end", pixels = false, className }: {
  open: boolean;
  options: DropdownOption[];
  value: string;
  onPick: (value: string) => void;
  accent?: string;
  radius: number;
  align?: "start" | "end";
  pixels?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const glide = React.useId();
  const [active, setActive] = React.useState<string | null>(null); // the option under the pointer or arrow keys
  const inner = Math.max(0, radius - 6);
  return (
    <AnimatePresence>
      {open && (
        <DropdownMenu.Portal forceMount>
          <DropdownMenu.Content asChild forceMount align={align} sideOffset={8} collisionPadding={8}>
            <motion.div
              variants={reduce ? undefined : panel}
              initial="closed"
              animate="open"
              exit="closed"
              transition={reduce ? still : { duration: 0.14 }}
              style={{ ...vars(accent), borderRadius: radius, transformOrigin: "var(--radix-dropdown-menu-content-transform-origin)" }}
              className={cn("z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto border border-border bg-card p-1.5 text-card-foreground shadow-xl outline-none", className)}
            >
              <DropdownMenu.RadioGroup value={value} onValueChange={onPick}>
                {options.map((o) => {
                  const picked = o.value === value;
                  return (
                    <DropdownMenu.RadioItem key={o.value} asChild value={o.value} onFocus={() => setActive(o.value)} onBlur={() => setActive(null)}>
                      <motion.div variants={reduce ? undefined : row} style={{ borderRadius: inner }} className="relative flex cursor-pointer select-none items-start gap-3 px-3 py-2 text-sm outline-none">
                        {pixels && picked && (
                          // dotted wash and a checkered bar on the picked option
                          <span aria-hidden className="absolute inset-0 overflow-hidden" style={{ borderRadius: Math.min(inner, 6) }}>
                            <span className="absolute inset-0 opacity-25" style={{ backgroundImage: "radial-gradient(var(--dd) 0.6px, transparent 0.8px)", backgroundSize: "4px 4px" }} />
                            <motion.span className="absolute inset-y-0 left-0 w-1 origin-top" style={{ backgroundImage: "conic-gradient(var(--dd) 25%, transparent 0 50%, var(--dd) 0 75%, transparent 0)", backgroundSize: "4px 4px" }} initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.08, duration: 0.25 }} />
                          </span>
                        )}
                        {active === o.value && <motion.span layoutId={glide} aria-hidden className={cn("absolute inset-0 bg-muted", pixels && picked && "opacity-60")} style={{ borderRadius: inner }} transition={reduce ? still : { ...spring, stiffness: 600, damping: 42 }} />}
                        <OptionText option={o} picked={picked} pixels={pixels} />
                      </motion.div>
                    </DropdownMenu.RadioItem>
                  );
                })}
              </DropdownMenu.RadioGroup>
            </motion.div>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      )}
    </AnimatePresence>
  );
}

function useChoice({ options, value, defaultValue, onValueChange }: Choice) {
  const [inner, setInner] = React.useState(defaultValue ?? options[0]?.value ?? "");
  const [open, setOpen] = React.useState(false);
  const current = value ?? inner;
  const pick = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  return { current, selected: options.find((o) => o.value === current), pick, open, setOpen };
}

/** The picked label. Every label is laid out invisibly, so the trigger never changes width. */
function Current({ options, value, className }: { options: DropdownOption[]; value: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={cn("grid overflow-hidden [&>*]:col-start-1 [&>*]:row-start-1", className)}>
      {options.map((o) => <span key={o.value} aria-hidden className="invisible whitespace-nowrap">{o.label}</span>)}
      <AnimatePresence initial={false}>
        {options.filter((o) => o.value === value).map((o) => (
          <motion.span key={o.value} className="whitespace-nowrap" initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }} transition={reduce ? still : spring}>
            {o.label}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

function SelectDropdown(props: SelectProps) {
  const { options, accent, radius = 16, disabled, label, className } = props;
  const { current, selected, pick, open, setOpen } = useChoice(props);
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger disabled={disabled} aria-label={label && `${label}: ${selected?.label ?? ""}`} style={{ borderRadius: Math.max(0, radius - 4) }} className={cn("inline-flex h-10 cursor-pointer items-center gap-2 bg-muted px-4 text-sm font-semibold text-foreground transition-[filter] hover:brightness-95 disabled:pointer-events-none disabled:opacity-50 dark:hover:brightness-125", focus, className)}>
        <Current options={options} value={current} />
        <Chevron open={open} className="text-muted-foreground" />
      </DropdownMenu.Trigger>
      <Options {...{ open, options, accent, radius }} value={current} onPick={pick} className="min-w-40" />
    </DropdownMenu.Root>
  );
}

function FieldDropdown(props: FieldProps) {
  const { options, accent = "#7C5CFF", radius = 10, disabled, label, className } = props;
  const { current, selected, pick, open, setOpen } = useChoice(props);
  const id = React.useId();
  return (
    <div style={vars(accent)} className={cn("grid w-full max-w-60 gap-2", className)}>
      {label && <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>}
      <DropdownMenu.Root open={open} onOpenChange={setOpen}>
        <DropdownMenu.Trigger
          id={id}
          disabled={disabled}
          aria-label={label && `${label}: ${selected?.label ?? ""}`}
          style={{ borderRadius: radius }}
          className="flex h-11 w-full cursor-pointer items-center justify-between gap-3 border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-sm ring-foreground outline-none transition-[box-shadow,border-color] duration-200 focus-visible:border-[var(--dd)] focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 data-[state=open]:border-[var(--dd)] data-[state=open]:ring-[3px] motion-reduce:transition-none"
        >
          <Current options={options} value={current} className="text-left" />
          <Chevron open={open} className="text-muted-foreground" />
        </DropdownMenu.Trigger>
        <Options {...{ open, options, accent, radius }} value={current} onPick={pick} align="start" pixels className="w-[var(--radix-dropdown-menu-trigger-width)]" />
      </DropdownMenu.Root>
    </div>
  );
}

// dips back like a held breath, then shoots off the way a rocket icon points
const liftOff = {
  x: [0, -4, 130],
  y: [0, 4, -130],
  scale: [1, 0.9, 1.2],
  opacity: [1, 1, 0],
  transition: { duration: 0.9, times: [0, 0.25, 1], ease: ["easeOut" as const, "easeIn" as const], opacity: { duration: 0.9, times: [0, 0.8, 1], ease: "linear" as const } },
};

/** Rolls in from below and out at the top, or lifts off. */
function Rolling({ launch, delay = 0, className, ...props }: { launch?: boolean; /** Seconds before it rolls in. */ delay?: number } & React.ComponentProps<typeof motion.span>) {
  const reduce = useReducedMotion();
  const present = useIsPresent(); // what is on its way out must not be read twice
  return (
    <motion.span
      aria-hidden={!present || undefined}
      initial={{ y: "100%", opacity: 0 }}
      animate={{ y: 0, opacity: 1, transition: reduce ? still : { ...spring, delay } }}
      exit={launch && !reduce ? liftOff : { y: "-100%", opacity: 0 }}
      transition={reduce ? still : spring}
      // the button's text color would vanish against the page, so it changes on the way out
      className={cn("flex", launch && !present && "z-20 text-foreground transition-colors delay-[400ms] duration-100", className)}
      {...props}
    />
  );
}

/** An icon shaking on the launch pad, puffing smoke from its tail. */
function Rumble({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  if (reduce) return children;
  return (
    <>
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="absolute bottom-0 left-0 size-1 rounded-full bg-current" initial={{ opacity: 0 }} animate={{ x: [0, -9], y: [0, 9], scale: [0.6, 1.8], opacity: [0.6, 0] }} transition={{ duration: 0.6, delay: i * 0.2, repeat: Infinity, ease: "easeOut" }} />
      ))}
      <motion.span className="flex" animate={{ x: [0, -0.7, 0.7, 0], y: [0, 0.7, -0.7, 0] }} transition={{ duration: 0.18, repeat: Infinity }}>{children}</motion.span>
    </>
  );
}

function SplitDropdown(props: SplitProps) {
  const { options, accent, radius = 12, disabled, label = "More actions", onAction, className } = props;
  const { current, selected, pick, open, setOpen } = useChoice(props);
  const reduce = useReducedMotion();
  const [status, setStatus] = React.useState<"idle" | "busy" | "done">("idle");
  const running = React.useRef(false); // ref, not state: a second click can land before the re-render
  const lead = selected?.launch ? 1 : 0; // seconds the rocket gets to itself before the check mark shows

  React.useEffect(() => {
    if (status !== "done") return;
    const id = setTimeout(() => {
      running.current = false;
      setStatus("idle");
    }, 2200 + lead * 1000);
    return () => clearTimeout(id);
  }, [status, lead]);

  const run = async () => {
    if (running.current) return;
    const result = onAction?.(current);
    if (!(result instanceof Promise)) return;
    running.current = true;
    setStatus("busy");
    try {
      await result;
      setStatus("done");
    } catch (error) {
      running.current = false;
      setStatus("idle");
      throw error; // the caller's error stays visible to its own reporting
    }
  };

  const text = (status === "busy" ? selected?.pendingLabel : status === "done" ? selected?.doneLabel : undefined) ?? selected?.label ?? "";
  // a rocket stays put while busy, any other icon makes way for a spinner
  const [iconKey, icon] =
    status === "done" ? ["done", <Check key="done" strokeWidth={3} />]
    : status === "busy" && !selected?.launch ? ["busy", <LoaderCircle key="busy" className="animate-spin motion-reduce:animate-none" />]
    : [current, status === "busy" ? <Rumble key="icon">{selected?.icon}</Rumble> : selected?.icon];
  const glide = { layout: "position" as const, layoutDependency: text, transition: reduce ? still : spring };
  const part = cn("flex cursor-pointer items-center justify-center bg-primary text-primary-foreground transition-[filter] hover:brightness-90 focus-visible:z-10 disabled:pointer-events-none", focus);
  return (
    <div role="group" className={cn("inline-flex h-10 gap-px text-sm font-medium shadow-sm", disabled && "opacity-50", className)}>
      <button type="button" disabled={disabled} aria-busy={status === "busy" || undefined} aria-disabled={status !== "idle" || undefined} onClick={run} style={{ borderRadius: `${radius}px 0 0 ${radius}px` }} className={cn(part, "relative z-10 px-5", status !== "idle" && "cursor-default hover:brightness-100")}>
        <span className="grid justify-items-center whitespace-nowrap [&>*]:col-start-1 [&>*]:row-start-1 [&_svg]:size-4">
          {/* every text is laid out invisibly, so the button never changes width */}
          {options.flatMap((o) => [o.label, o.pendingLabel, o.doneLabel].map((t, i) => t && (
            <span key={o.value + i} aria-hidden className="invisible flex items-center gap-2">{o.icon && <span className="w-4" />}{t}</span>
          )))}
          <span className="flex items-center gap-2">
            {icon && (
              <motion.span {...glide} aria-hidden className="relative flex">
                <AnimatePresence mode="popLayout" initial={false}>
                  <Rolling key={iconKey} launch={status === "busy" && selected?.launch} delay={status === "done" ? lead : 0}>{icon}</Rolling>
                </AnimatePresence>
              </motion.span>
            )}
            <motion.span {...glide} className="relative flex overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <Rolling key={text}>{text}</Rolling>
              </AnimatePresence>
            </motion.span>
          </span>
        </span>
      </button>
      <DropdownMenu.Root open={open} onOpenChange={setOpen}>
        <DropdownMenu.Trigger disabled={disabled || status !== "idle"} aria-label={label} style={{ borderRadius: `0 ${radius}px ${radius}px 0` }} className={cn(part, "w-10")}>
          <Chevron open={open} className={cn("transition-[rotate,opacity]", status !== "idle" && "opacity-40")} />
        </DropdownMenu.Trigger>
        <Options {...{ open, options, accent, radius }} value={current} onPick={pick} className="min-w-64" />
      </DropdownMenu.Root>
      <span role="status" className="sr-only">{status === "idle" ? "" : text}</span>
    </div>
  );
}

const SWIPE_DISTANCE = 100;
const SWIPE_VELOCITY = 500;

function ActivityRow({ item, index, accent, onRemove }: { item: DropdownActivity; index: number } & Pick<ActivityProps, "accent" | "onRemove">) {
  const reduce = useReducedMotion();
  const present = useIsPresent();
  const x = useMotionValue(0);
  const opacity = useTransform(x, [-240, 0, 240], [0, 1, 0]);
  const side = React.useRef(1); // which way the row leaves
  const dragged = React.useRef(false);
  // leaves only once the parent has dropped the item, so a row it keeps springs back instead
  React.useEffect(() => {
    if (!present && !reduce) animate(x, side.current * 480, { duration: 0.3, ease: "easeOut" });
  }, [present, reduce, x]);
  const Row = item.onSelect ? "button" : "div";
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: -14, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={reduce ? still : { ...spring, delay: 0.05 + index * 0.06 }}
      exit={{ height: 0, opacity: 0, transition: reduce ? still : { duration: 0.25, delay: 0.1 } }}
      className={cn("group/row relative", !present && "pointer-events-none overflow-hidden")}
    >
      <motion.div
        drag={onRemove && present ? "x" : false}
        dragSnapToOrigin
        dragMomentum={false}
        style={{ x, opacity }}
        onPointerDownCapture={() => { dragged.current = false; }}
        onDragStart={() => { dragged.current = true; }}
        onDragEnd={(_, { offset, velocity }) => {
          if (Math.abs(offset.x) < SWIPE_DISTANCE && Math.abs(velocity.x) < SWIPE_VELOCITY) return;
          side.current = Math.sign(offset.x);
          onRemove?.(item);
        }}
        // letting go of a swipe is not a click on the row; keyboard clicks have detail 0
        onClickCapture={(e) => { if (dragged.current && e.detail) e.stopPropagation(); }}
        className={cn(onRemove && "cursor-grab active:cursor-grabbing")}
      >
        <Row {...(item.onSelect && { type: "button" as const, onClick: item.onSelect })} className={cn("flex w-full items-start gap-3 rounded-2xl px-3 py-1.5 text-left text-sm sm:py-3", item.onSelect && cn("cursor-pointer transition-colors hover:bg-muted/60 motion-reduce:transition-none", focus))}>
          {item.icon && <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-foreground/15 [&_svg]:size-4", accent ? iconColor : "text-foreground")}>{item.icon}</span>}
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{item.title}</span>
              {item.time && <span className={cn("shrink-0 text-xs text-muted-foreground", onRemove && "transition-opacity group-hover/row:opacity-0 group-has-[[data-remove]:focus-visible]/row:opacity-0 motion-reduce:transition-none")}>{item.time}</span>}
            </span>
            {item.description && <span className="block text-muted-foreground">{item.description}</span>}
          </span>
        </Row>
        {onRemove && (
          // takes the time's place on hover or keyboard focus, for anyone who can't swipe
          <button
            type="button"
            data-remove
            aria-label={`Remove ${item.title}`}
            onClick={(e) => {
              const li = e.currentTarget.closest("li");
              (li?.nextElementSibling ?? li?.previousElementSibling)?.querySelector<HTMLElement>("[data-remove]")?.focus();
              onRemove(item);
            }}
            className={cn("pointer-events-none absolute top-1 right-2 flex size-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity group-hover/row:pointer-events-auto group-hover/row:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 motion-reduce:transition-none sm:top-2", focus)}
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </motion.div>
    </motion.li>
  );
}

function ActivityDropdown({ items, onRemove, title, icon = <Bell />, defaultOpen = false, accent, radius = 24, className }: ActivityProps) {
  const reduce = useReducedMotion();
  const id = React.useId();
  const [open, setOpen] = React.useState(defaultOpen);
  const [toggled, setToggled] = React.useState(false);
  const t = reduce ? still : { type: "spring" as const, stiffness: 300, damping: 32 };
  return (
    <div style={{ ...vars(accent), borderRadius: radius }} className={cn("w-full max-w-md overflow-hidden border border-border bg-card text-card-foreground shadow-xl", className)}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => { setOpen(!open); setToggled(true); }} style={{ borderRadius: radius }} className={cn("flex w-full cursor-pointer items-center gap-4 p-4 text-left", focus, "focus-visible:ring-inset")}>
        <span aria-hidden className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted [&_svg]:size-5", iconColor)}>
          <motion.span className="flex origin-top" initial={false} animate={open && !reduce ? { rotate: [0, -14, 12, -8, 4, 0] } : { rotate: 0 }} transition={{ duration: 0.6 }}>{icon}</motion.span>
        </span>
        <span className="min-w-0 flex-1 font-semibold">{title ?? `${items.length || "No"} New ${items.length === 1 ? "Activity" : "Activities"}`}</span>
        <Chevron open={open} className="mr-1 size-5 text-muted-foreground" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={t} className="overflow-hidden">
            <ul className="px-2 pb-2">
              {/* rows of a card that starts open are simply there; later ones come in one by one */}
              <AnimatePresence initial={toggled}>
                {items.map((item, i) => <ActivityRow key={item.id ?? i} index={i} item={item} accent={accent} onRemove={onRemove} />)}
              </AnimatePresence>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const NECK = 14; // px between the button and its list; closer and the goo joins them for good
// numbers for CSS: --p is how far the list is out, --n how thick the neck is that it hangs from
const ooze = {
  shut: { "--p": 0, "--n": 1 },
  open: { "--p": 1, "--n": 0, transition: { "--p": { type: "spring" as const, stiffness: 230, damping: 17 }, "--n": { duration: 0.3, delay: 0.16, ease: "easeIn" as const } } },
  gone: { "--p": 0, "--n": 1, transition: { "--p": { duration: 0.26, ease: "easeIn" as const }, "--n": { duration: 0.12 } } },
};
// the list's shape on its way out of the button
const blob =
  "absolute inset-x-[calc((1_-_var(--p))_*_30%)] h-[calc(var(--p)_*_100%)] group-data-[side=bottom]/goo:top-[calc((var(--p)_-_1)_*_20px)] group-data-[side=top]/goo:bottom-[calc((var(--p)_-_1)_*_20px)]";
const fade = { shut: { "--p": 1, "--n": 0, opacity: 0 }, open: { "--p": 1, "--n": 0, opacity: 1 }, gone: { "--p": 1, "--n": 0, opacity: 0 } };

function GooeyDropdown(props: GooeyProps) {
  const { options, accent, radius = 20, disabled, label, className } = props;
  const { current, selected, pick, open, setOpen } = useChoice(props);
  const reduce = useReducedMotion();
  const goo = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [spot, setSpot] = React.useState<{ y: number; height: number } | null>(null); // the row under the pointer or arrow keys
  const inner = Math.max(0, radius - 6);

  // the button wobbles once the list, with the choice in it, is back inside
  const swallow = (next: string) => {
    pick(next);
    if (!reduce && next !== current) animate(trigger.current!, { scaleX: [1, 0.95, 1.03, 1], scaleY: [1, 1.14, 0.95, 1] }, { duration: 0.5, delay: 0.24, ease: "easeOut" });
  };

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger ref={trigger} disabled={disabled} aria-label={label && `${label}: ${selected?.label ?? ""}`} style={{ borderRadius: radius }} className={cn("inline-flex h-10 cursor-pointer items-center justify-between gap-2 bg-muted px-4 text-sm font-semibold text-foreground transition-[filter] hover:brightness-95 disabled:pointer-events-none disabled:opacity-50 data-[state=open]:transition-none data-[state=open]:brightness-100 dark:hover:brightness-125 dark:data-[state=open]:brightness-100", focus, className)}>
        <Current options={options} value={current} className="text-left" />
        <Chevron open={open} className="text-muted-foreground" />
      </DropdownMenu.Trigger>
      <AnimatePresence>
        {open && (
          <DropdownMenu.Portal forceMount>
            <DropdownMenu.Content asChild forceMount align="center" collisionPadding={8}>
              <motion.div
                variants={reduce ? fade : ooze}
                initial="shut"
                animate="open"
                exit="gone"
                transition={{ duration: reduce ? 0.12 : undefined }}
                style={vars(accent)}
                className="group/goo relative z-50 min-w-[max(10rem,var(--radix-dropdown-menu-trigger-width))] text-foreground outline-none"
              >
                <svg aria-hidden className="absolute size-0">
                  <filter id={goo} x="-20%" y="-100%" width="140%" height="300%" colorInterpolationFilters="sRGB">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
                    <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="melt" />
                    {/* the shapes on top of their own goo, which would round their corners off */}
                    <feMerge>
                      <feMergeNode in="melt" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </svg>
                {/* on its own, or the cut below would go through it */}
                <span aria-hidden style={{ borderRadius: radius }} className={cn(blob, "shadow-[0_14px_28px_-8px_rgb(0_0_0_/_0.28)]")} />
                {/* holds a copy of the button to melt into; all but its lowest 8px are cut away, which would cover the real one's text */}
                <span
                  aria-hidden
                  style={{ filter: `url(#${goo})` }}
                  className={cn("pointer-events-none absolute inset-0", "group-data-[side=bottom]/goo:[clip-path:inset(-22px_-60px_-60px)] group-data-[side=top]/goo:[clip-path:inset(-60px_-60px_-22px)]")}
                >
                  <span
                    style={{ borderRadius: radius }}
                    className={cn(blob, "bg-muted")}
                  />
                  {/* Radix keeps this at the middle of the button and turns it, so down is always the way there */}
                  <DropdownMenu.Arrow asChild width={16} height={NECK}>
                    <span className="relative block" style={{ width: 16, height: NECK }}>
                      <span className="absolute top-full left-1/2 h-(--radix-dropdown-menu-trigger-height) w-(--radix-dropdown-menu-trigger-width) -translate-x-1/2 bg-muted" style={{ borderRadius: radius }} />
                      <span className="absolute -top-3 -bottom-1 left-1/2 -ml-6 w-12 origin-bottom scale-x-(--n) scale-y-(--p) bg-muted" />
                    </span>
                  </DropdownMenu.Arrow>
                </span>
                <motion.div variants={{ gone: { opacity: 0, transition: { duration: 0.1 } } }} className="relative max-h-[calc(var(--radix-dropdown-menu-content-available-height)_-_14px)] overflow-y-auto p-1.5 [scrollbar-width:none]">
                  <DropdownMenu.RadioGroup value={current} onValueChange={swallow} className="relative">
                    {/* a round, slower drop is dragged along behind the first */}
                    <span aria-hidden className="pointer-events-none absolute inset-0 opacity-10" style={{ filter: `url(#${goo})` }}>
                      <AnimatePresence>
                        {spot && [520, 170].map((stiffness, i) => (
                          <motion.span
                            key={stiffness}
                            initial={{ ...spot, opacity: 0, scale: reduce ? 1 : 0.9 }}
                            animate={{ ...spot, opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: reduce ? 1 : 0.9, transition: { duration: 0.12 } }}
                            transition={reduce ? still : { type: "spring", stiffness, damping: i ? 20 : 34, opacity: { duration: 0.12 } }}
                            style={{ borderRadius: i ? 999 : inner }}
                            className={cn("absolute top-0 bg-foreground", i ? "inset-x-[28%]" : "inset-x-0")}
                          />
                        ))}
                      </AnimatePresence>
                    </span>
                    {options.map((o, i) => (
                      <DropdownMenu.RadioItem key={o.value} asChild value={o.value} onFocus={(e) => setSpot({ y: e.currentTarget.offsetTop, height: e.currentTarget.offsetHeight })} onBlur={() => setSpot(null)}>
                        <motion.div
                          variants={reduce ? undefined : { shut: { opacity: 0, y: -10 }, open: { opacity: 1, y: 0, transition: { ...spring, delay: 0.1 + i * 0.045 } } }}
                          className="relative flex cursor-pointer items-start gap-3 px-3 py-2 text-sm outline-none select-none"
                        >
                          <OptionText option={o} picked={o.value === current} />
                        </motion.div>
                      </DropdownMenu.RadioItem>
                    ))}
                  </DropdownMenu.RadioGroup>
                </motion.div>
              </motion.div>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        )}
      </AnimatePresence>
    </DropdownMenu.Root>
  );
}

/** Five dropdowns in one: a select, a form field, a split button, an activity card and a gooey select. */
export function Dropdown(props: DropdownProps) {
  switch (props.variant) {
    case "field":
      return <FieldDropdown {...props} />;
    case "split":
      return <SplitDropdown {...props} />;
    case "gooey":
      return <GooeyDropdown {...props} />;
    case "activity":
      return <ActivityDropdown {...props} />;
    default:
      return <SelectDropdown {...props} />;
  }
}
