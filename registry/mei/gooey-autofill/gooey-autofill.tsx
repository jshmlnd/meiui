"use client";

import * as React from "react";
import { animate, AnimatePresence, motion, motionValue, useMotionValue, usePresence, useReducedMotion, useTransform, useVelocity, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { paint } from "@/registry/mei/tint/tint";

export type GooeyAutofillSuggestion = {
  /** Goes into the field. */
  value: string;
  /** Second line. Typing searches it too. */
  description?: string;
  icon?: React.ReactNode;
};

export type GooeyAutofillProps = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "id" | "autoComplete" | "children"> & {
  label: string;
  /** Where the label goes: above the field, or `floating`: inside it, springing up out of the way on focus. */
  variant?: "above" | "floating";
  suggestions: GooeyAutofillSuggestion[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called when a suggestion is picked, for example to fill the other fields. */
  onPick?: (suggestion: GooeyAutofillSuggestion) => void;
  /** Any CSS color for the field and its drops. The text on them turns black or white to suit. */
  color?: string;
};

/**
 * What keeps the browser's own popup away.
 * Browsers ignore autocomplete="off" for addresses, but read a word they don't know as "not a field I can fill".
 * The visible input also has no name or id, because typing history is saved and looked up under those.
 * The data attributes are the opt-outs of 1Password, LastPass, Bitwarden, Dashlane and Proton Pass.
 */
const quiet = {
  autoComplete: "gooey-autofill",
  "data-1p-ignore": "",
  "data-lpignore": "true",
  "data-bwignore": "",
  "data-form-type": "other",
  "data-protonpass-ignore": "true",
};

const FIELD = 56; // px, matches h-14
const ROW = 52; // px, matches h-13
const GAP = 12; // between drops at rest; closer and the goo joins them
const INSIDE = 2; // where a drop hides, behind the field
const MAX = 5; // suggestions at once
const top = (i: number) => FIELD + GAP + i * (ROW + GAP);
const drip = (i: number) => ({ type: "spring" as const, stiffness: 260, damping: 21, delay: i * 0.045 });
const still = { duration: 0 };

/** A drop of goo that falls out of the field, stretched by its speed, and is pulled back in when it leaves. */
function Drop({ index, y }: { index: number; y: MotionValue<number> }) {
  const reduce = useReducedMotion();
  const [present, remove] = usePresence();
  React.useEffect(() => {
    const to = present ? top(index) : INSIDE;
    const done = () => {
      if (!present) remove();
    };
    let run: ReturnType<typeof animate> | undefined;
    // a frame later: when Strict Mode mounts twice, Motion resets y, which would cancel this
    const frame = requestAnimationFrame(() => {
      if (reduce) {
        y.jump(to);
        done();
      } else run = animate(y, to, { ...(present ? drip(index) : { type: "spring", stiffness: 420, damping: 36 }), onComplete: done });
    });
    return () => {
      cancelAnimationFrame(frame);
      run?.stop();
    };
  }, [present, remove, index, reduce, y]);
  const speed = useVelocity(y);
  const scaleY = useTransform(speed, (v) => 1 + Math.min(0.5, Math.abs(v) / 4000));
  const scaleX = useTransform(scaleY, (s) => 1 - (s - 1) * 0.5);
  return <motion.div className="absolute inset-x-0 top-0 h-13 rounded-2xl bg-card" style={{ y, scaleX, scaleY }} />;
}

/** The text on a drop, in its own layer because the goo filter would blur it. It rides on the drop's `y`. */
function Option({ id, index, y, active, suggestion, onHover, onPick }: { id: string; index: number; y: MotionValue<number>; active: boolean; suggestion: GooeyAutofillSuggestion; onHover: () => void; onPick: () => void }) {
  const reduce = useReducedMotion();
  // clear until it is nearly in place, so it never crosses the field or another option
  const opacity = useTransform(y, [top(index) - ROW, top(index) - 8], [0, 1]);
  return (
    <motion.li
      role="option"
      id={id}
      aria-selected={active}
      onPointerMove={onHover}
      onPointerDown={(e) => e.preventDefault()} // keeps focus in the field
      onClick={onPick}
      className="absolute inset-x-0 top-0 flex h-13 cursor-pointer items-center gap-3 rounded-2xl px-4 select-none"
      style={{ y, opacity }}
    >
      <motion.span aria-hidden className="absolute inset-1 rounded-xl bg-muted" initial={false} animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.94 }} transition={reduce ? still : { type: "spring", stiffness: 500, damping: 30 }} />
      {suggestion.icon && <span aria-hidden className="relative flex shrink-0 text-muted-foreground [&_svg]:size-4">{suggestion.icon}</span>}
      <span className="relative min-w-0">
        <span className="block truncate text-sm font-medium text-foreground">{suggestion.value}</span>
        {suggestion.description && <span className="block truncate text-xs text-muted-foreground">{suggestion.description}</span>}
      </span>
    </motion.li>
  );
}

export function GooeyAutofill({ label, variant = "above", suggestions, value, defaultValue = "", onValueChange, onPick, name, form, disabled, placeholder, color, className, ref, onChange, onFocus, onBlur, onClick, onKeyDown, ...props }: GooeyAutofillProps) {
  const floating = variant === "floating";
  const reduce = useReducedMotion();
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, "");
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current!);
  const [inner, setInner] = React.useState(defaultValue);
  const [typed, setTyped] = React.useState(""); // what the user typed, as opposed to what was filled in
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const gulp = useMotionValue(1); // the wobble when the field swallows a value
  const squeeze = useTransform(gulp, (g) => 1 - (g - 1) * 0.25);
  const current = value ?? inner;

  // a filled-in value doesn't narrow the list, so another suggestion can still be picked
  const query = current === typed ? typed.trim().toLowerCase() : "";
  const matches = suggestions.filter((s) => s.value !== current && `${s.value} ${s.description ?? ""}`.toLowerCase().includes(query)).slice(0, MAX);
  const expanded = open && !disabled && matches.length > 0;
  const keyOf = (s: GooeyAutofillSuggestion) => `${s.value}|${s.description}`;
  const [heights] = React.useState(() => new Map<string, MotionValue<number>>()); // each drop's y, shared with its text
  const heightOf = (key: string) => {
    if (!heights.has(key)) heights.set(key, motionValue(INSIDE));
    return heights.get(key)!;
  };

  const change = (next: string) => {
    setInner(next);
    if (next !== current) onValueChange?.(next);
  };
  const show = () => {
    setOpen(true);
    setActive(-1);
  };
  const pick = (suggestion: GooeyAutofillSuggestion) => {
    setTyped("");
    setOpen(false);
    change(suggestion.value);
    onPick?.(suggestion);
  };

  // runs for any value that wasn't typed, so fields filled from another field's onPick gulp too
  const last = React.useRef(current);
  React.useEffect(() => {
    if (last.current === current) return;
    last.current = current;
    if (reduce || !current || current === typed) return;
    const wobble = animate(gulp, 1, { type: "spring", stiffness: 320, damping: 9, velocity: 4, delay: 0.1 });
    const reveal = animate(input.current!, { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] }, { duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] });
    return () => {
      wobble.stop();
      gulp.jump(1);
      reveal.complete(); // never leaves the text half hidden
    };
  }, [current, typed, reduce, gulp]);

  React.useEffect(() => {
    const owner = input.current?.form;
    const reset = () => {
      setInner(defaultValue);
      setTyped("");
    };
    owner?.addEventListener("reset", reset);
    return () => owner?.removeEventListener("reset", reset);
  }, [defaultValue]);

  return (
    <div className={cn("relative w-full focus-within:z-20", className)}>
      {/* the label wraps the input, which has no id to point at */}
      <label className={cn("block", disabled && "opacity-50")}>
        {!floating && <span className="mb-2 block text-sm font-medium text-foreground">{label}</span>}
        <span className="relative block h-14" style={paint(color)}>
          {/* smudges whatever is under the list, which would show between the drops */}
          <AnimatePresence>
            {expanded && <motion.span aria-hidden className="pointer-events-none absolute -inset-x-1 top-full rounded-2xl backdrop-blur-md" style={{ height: top(matches.length) - FIELD }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduce ? still : { duration: 0.2 }} />}
          </AnimatePresence>
          <span aria-hidden className="pointer-events-none absolute inset-0" style={{ filter: `url(#goo-${id})` }}>
            <svg width="0" height="0" className="absolute">
              <defs>
                {/* tall enough for every drop */}
                <filter id={`goo-${id}`} x="-5%" y="-40%" width="110%" height={`${Math.ceil((top(MAX) / FIELD) * 100) + 80}%`} colorInterpolationFilters="sRGB">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
                  <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="melt" />
                  {/* the shapes on top of their own goo, which would round their corners off */}
                  <feMerge result="goo">
                    <feMergeNode in="melt" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                  <feMorphology in="goo" operator="dilate" radius="1" result="grown" />
                  <feFlood style={{ floodColor: "var(--input)" }} />
                  <feComposite in2="grown" operator="in" result="outline" />
                  <feMerge>
                    <feMergeNode in="outline" />
                    <feMergeNode in="goo" />
                  </feMerge>
                </filter>
              </defs>
            </svg>
            <AnimatePresence>
              {expanded && matches.map((s, i) => <Drop key={keyOf(s)} index={i} y={heightOf(keyOf(s))} />)}
            </AnimatePresence>
            <motion.span className="absolute inset-0 rounded-2xl bg-card" style={{ scaleX: squeeze, scaleY: gulp }} />
          </span>
          <input
            {...props}
            {...quiet}
            ref={input}
            form={form}
            disabled={disabled}
            // never empty when floating: :placeholder-shown is how the label knows the field has no value
            placeholder={floating ? placeholder || " " : placeholder}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls={expanded ? `list-${id}` : undefined}
            aria-activedescendant={expanded && matches[active] ? `option-${id}-${active}` : undefined}
            value={current}
            onChange={(e) => {
              onChange?.(e);
              setTyped(e.target.value);
              change(e.target.value);
              show();
            }}
            onFocus={(e) => {
              onFocus?.(e);
              show();
            }}
            onClick={(e) => {
              onClick?.(e);
              if (!open) show();
            }}
            onBlur={(e) => {
              onBlur?.(e);
              setOpen(false);
            }}
            onKeyDown={(e) => {
              onKeyDown?.(e);
              if (e.defaultPrevented || e.nativeEvent.isComposing) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                if (!matches.length) return;
                e.preventDefault();
                const down = e.key === "ArrowDown";
                if (!expanded) setOpen(true);
                setActive(!expanded || active < 0 ? (down ? 0 : matches.length - 1) : (active + (down ? 1 : -1) + matches.length) % matches.length);
              } else if (e.key === "Enter" && expanded && matches[active]) {
                e.preventDefault(); // picks instead of submitting the form
                pick(matches[active]);
              } else if (e.key === "Escape" && expanded) {
                e.preventDefault();
                setOpen(false);
              }
            }}
            className={cn(
              "peer relative size-full rounded-2xl bg-transparent px-4 text-base text-foreground outline-none disabled:cursor-not-allowed",
              floating ? "pt-5 pb-1 placeholder:text-transparent placeholder:transition-colors focus:placeholder:text-muted-foreground motion-reduce:placeholder:transition-none" : "placeholder:text-muted-foreground",
            )}
          />
          {/* floated by default, so it only rests over the field while that is empty and unfocused */}
          {floating && (
            <span className="pointer-events-none absolute inset-x-4 top-0 origin-left -translate-y-3 scale-75 truncate text-base leading-14 text-muted-foreground transition-[translate,scale,color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-focus:-translate-y-3 peer-focus:scale-75 peer-focus:text-foreground peer-aria-invalid:text-destructive motion-reduce:transition-none">
              {label}
            </span>
          )}
          {/* its own element, because the input is clipped while it fills */}
          <motion.span aria-hidden style={{ scaleX: squeeze, scaleY: gulp }} className="pointer-events-none absolute inset-0 rounded-2xl ring-ring transition-shadow duration-200 peer-focus-visible:ring-2 peer-aria-invalid:ring-2 peer-aria-invalid:ring-destructive motion-reduce:transition-none" />
        </span>
      </label>
      {name && <input type="hidden" name={name} form={form} value={current} disabled={disabled} />}
      {expanded && (
        <ul id={`list-${id}`} role="listbox" aria-label={label} className="absolute inset-x-0 bottom-14 h-0" style={paint(color)}>
          {matches.map((s, i) => (
            <Option key={keyOf(s)} id={`option-${id}-${i}`} index={i} y={heightOf(keyOf(s))} active={i === active} suggestion={s} onHover={() => setActive(i)} onPick={() => pick(s)} />
          ))}
        </ul>
      )}
    </div>
  );
}
