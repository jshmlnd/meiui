"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { field, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * chips: a pill swells around the word right where you typed it.
 * gooey: the word tears off from the field as a drop, and melts back in when removed.
 * stack: the tags slide into a pile when you leave, and spread out when you come back.
 * labels: paper labels that swing on their hole, and fall off when removed.
 */
export type TagInputVariant = "chips" | "gooey" | "stack" | "labels";

type Native = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "type" | "size" | "color" | "style" | "max" | "accept">;

export interface TagInputProps extends Native {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (tags: string[]) => void;
  label?: string;
  /** The most tags there can be. */
  max?: number;
  /** Shown instead of the placeholder once there are that many. */
  fullLabel?: string;
  /** Return false to turn a word down. It stays in the field, which shakes. */
  accept?: (tag: string) => boolean;
  removeLabel?: (tag: string) => string;
  variant?: TagInputVariant;
  size?: Size;
  /** Any CSS color for the tags and the focus ring. */
  color?: string;
}

const no = { x: [0, -5, 5, -3, 3, 0] };
const shaking = { duration: 0.34 };
const soft = { type: "spring" as const, stiffness: 240, damping: 19 };
const paper = "polygon(calc(var(--spacing)*2.5) 0, 100% 0, 100% 100%, calc(var(--spacing)*2.5) 100%, 0 68%, 0 32%)";

/** Words you type become tags: Enter or a comma adds one, Backspace takes the last one back. */
export function TagInput({ value, defaultValue = [], onValueChange, label = "Tags", max = Infinity, fullLabel = "That is all of them", accept, removeLabel = (tag) => `Remove ${tag}`, variant = "chips", size = "md", color, className, id: given, name, disabled, placeholder = "Add a tag", onKeyDown, onBlur, onFocus, onChange, ...props }: TagInputProps) {
  const own = useId();
  const id = given ?? own;
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [inner, setInner] = useState(defaultValue);
  const tags = value ?? inner;
  const [text, setText] = useState("");
  const [inside, setInside] = useState(false);
  const [marked, setMarked] = useState(false); // the last tag, about to be deleted
  const [shake, setShake] = useState(""); // a tag that is there already, or " " for the field
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!shake) return;
    const over = setTimeout(() => setShake(""), 360);
    return () => clearTimeout(over);
  }, [shake]);

  const gooey = variant === "gooey";
  const labels = variant === "labels";
  const full = tags.length >= max;
  const piled = variant === "stack" && !inside && tags.length > 2;
  const k = scaleOf[size];

  const change = (next: string[], words: string) => {
    if (value === undefined) setInner(next);
    setMarked(false);
    setSaid(words);
    onValueChange?.(next);
  };
  /** Adds what it can, and gives back what stays in the field. */
  const add = (words: string[]) => {
    const next = [...tags];
    let left = "";
    for (const word of words.map((w) => w.trim().replace(/\s+/g, " ")).filter(Boolean)) {
      const twin = next.find((tag) => tag.toLowerCase() === word.toLowerCase());
      if (twin) setShake(twin);
      else if (next.length >= max || accept?.(word) === false) {
        left ||= word;
        setShake(" ");
      } else next.push(word);
    }
    if (next.length > tags.length) change(next, `${next.slice(tags.length).join(", ")} added`);
    setText(left);
  };
  const remove = (tag: string) => {
    if (disabled) return;
    change(tags.filter((other) => other !== tag), `${tag} removed`);
    input.current?.focus();
  };
  const buttons = () => [...box.current!.querySelectorAll<HTMLButtonElement>("button[data-remove]")];

  const keys = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.nativeEvent.isComposing) return;
    if (e.key === "Enter" || e.key === ",") {
      if (text.trim() || e.key === ",") e.preventDefault(); // an empty field lets Enter send the form
      add([text]);
    } else if (e.key === "Backspace" && !text && tags.length) {
      e.preventDefault();
      if (marked) remove(tags[tags.length - 1]);
      else {
        setMarked(true);
        setSaid(`Press Backspace again to remove ${tags[tags.length - 1]}`);
      }
      return;
    } else if (e.key === "ArrowLeft" && !text && tags.length) {
      e.preventDefault();
      buttons().at(-1)?.focus();
    }
    setMarked(false);
  };
  const walk = (e: React.KeyboardEvent, tag: string, i: number) => {
    if (e.key === "ArrowLeft") buttons()[Math.max(0, i - 1)]?.focus();
    else if (e.key === "ArrowRight") (buttons()[i + 1] ?? input.current)?.focus();
    else if (e.key === "Backspace" || e.key === "Delete") remove(tag);
    else return;
    e.preventDefault();
  };

  const row = cn("relative flex min-h-11 flex-wrap items-center", gooey ? "gap-x-3 gap-y-2" : piled ? "gap-1.5 p-1.5" : "gap-1.5 p-1.5");
  const words = "flex h-8 items-center gap-1 pr-1.5 pl-3 font-medium whitespace-nowrap";
  /** How a tag comes and goes, the same for its shape and its text. */
  const ways = (shape: boolean) => ({
    initial: reduce ? { opacity: 0 } : gooey ? { x: 26 * k, scaleX: 0.7, opacity: shape ? 1 : 0 } : labels ? { rotate: -24, y: -6, opacity: 0 } : { x: -6 * k, opacity: 1 },
    animate: { x: 0, y: 0, scaleX: 1, rotate: 0, opacity: 1 },
    exit: reduce ? { opacity: 0, transition: still } : gooey ? (shape ? { x: 30 * k, scale: 0, transition: { x: { duration: 0.24 }, scale: { duration: 0.18, delay: 0.1 } } } : { opacity: 0, transition: { duration: 0.08 } }) : labels ? { y: 64, rotate: 38, opacity: 0, transition: { duration: 0.34, ease: "easeIn" as const, opacity: { duration: 0.16, delay: 0.18 } } } : { scale: 0.7, opacity: 0, transition: { duration: 0.13 } },
    transition: reduce ? still : { layout: gooey ? soft : { ...spring, damping: 34 }, ...(gooey ? soft : labels ? { type: "spring" as const, stiffness: 210, damping: 7 } : spring), opacity: { duration: 0.1 } },
  });
  const list = (shape: boolean) => (
    <AnimatePresence initial={false} mode="popLayout">
      {tags.map((tag, i) => {
        const hot = marked && i === tags.length - 1;
        const hidden = piled && i > 0;
        const Tag = shape ? motion.span : motion.li;
        return (
          <Tag
            key={tag}
            layout={reduce ? false : gooey || !hidden ? "position" : true}
            {...ways(shape)}
            style={{ zIndex: piled ? tags.length - i : undefined, transformOrigin: labels ? `${7 * k}px 50%` : gooey ? "100% 50%" : "50% 50%", marginLeft: hidden ? -26 * k : 0 }}
            className={cn("group/tag relative max-w-full", hidden && i > 3 && "opacity-0")}
          >
            <motion.span animate={shake === tag && !reduce ? no : { x: 0 }} transition={shaking} className={cn("relative flex max-w-full", shape && cn("rounded-full", color ? "bg-(--tint)" : blob))}>
              {!gooey && (
                <motion.span
                  aria-hidden
                  initial={reduce || labels ? false : { scaleX: 0.86, scaleY: 0.4, opacity: 0 }}
                  animate={{ scaleX: 1, scaleY: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 17, opacity: { duration: 0.08 } }}
                  style={labels ? { clipPath: paper } : undefined}
                  className={cn("absolute inset-0 transition-colors duration-150", labels ? "rounded-md" : "rounded-lg", hot ? "bg-(--tint,var(--foreground))" : "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_calc(var(--deep,12)*1%),var(--card))]", variant === "stack" && "border border-card", color && "[--deep:30]")}
                />
              )}
              {labels && <span aria-hidden className="absolute top-1/2 left-1.5 size-1.5 -translate-y-1/2 rounded-full bg-card ring-1 ring-foreground/20" />}
              <span className={cn(words, "relative min-w-0 max-w-full", labels && "pl-5", shape && "invisible", gooey && color && "text-(--tint-ink)", hot && !gooey && "text-(--tint-ink,var(--background))", hot && gooey && "underline decoration-2 underline-offset-4", hidden && "invisible w-8 overflow-hidden px-0")}>
                <span className="truncate">{tag}</span>
                {shape ? <span className="size-5" /> : (
                  <button type="button" data-remove tabIndex={-1} disabled={disabled} aria-label={removeLabel(tag)} onClick={() => remove(tag)} onKeyDown={(e) => walk(e, tag, i)} className={cn("relative grid size-5 shrink-0 cursor-pointer place-items-center rounded-full opacity-55 transition-opacity after:absolute after:-inset-1.5 hover:opacity-100 focus-visible:opacity-100", focusRing)}><X className="size-3.5" /></button>
                )}
              </span>
            </motion.span>
          </Tag>
        );
      })}
    </AnimatePresence>
  );

  const typing = (
    <input
      {...props}
      ref={input}
      id={id}
      value={text}
      disabled={disabled}
      readOnly={full}
      autoComplete="off"
      placeholder={full ? fullLabel : placeholder}
      onChange={(e) => {
        onChange?.(e);
        setMarked(false);
        // a pasted list, or a comma from a phone's keyboard, which sends no key
        if (/[,\n\t]/.test(e.target.value)) add(e.target.value.split(/[,\n\t]/));
        else setText(e.target.value);
      }}
      onPaste={(e) => {
        const list = e.clipboardData.getData("text");
        if (!/[,\n\t]/.test(list)) return;
        e.preventDefault(); // the field itself would drop the line breaks
        add((text + list).split(/[,\n\t]/));
      }}
      onKeyDown={keys}
      onFocus={onFocus}
      onBlur={onBlur}
      className="h-8 min-w-0 flex-1 bg-transparent px-1.5 text-base outline-none placeholder:text-muted-foreground sm:text-sm"
    />
  );

  return (
    <div style={{ ...sized(size), ...field(color) }} className={cn("w-full text-sm text-foreground", disabled && "opacity-50", className)}>
      <label htmlFor={id} className="mb-2 block font-medium">{label}</label>
      <motion.div
        ref={box}
        animate={shake === " " && !reduce ? no : { x: 0 }}
        transition={shaking}
        onPointerDown={(e) => {
          if (disabled || (e.target as Element).closest("button, input")) return;
          e.preventDefault();
          input.current?.focus();
        }}
        onFocus={() => setInside(true)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget)) return;
          setInside(false);
          setMarked(false);
          if (text.trim()) add([text]);
        }}
        className={cn("relative isolate cursor-text", !gooey && "rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-200 focus-within:border-foreground/30 focus-within:ring-2 focus-within:ring-ring/40")}
      >
        {gooey && (
          <div aria-hidden style={{ filter: `url(#${own}-goo)` }} className={cn(row, "absolute inset-0 -z-10")}>
            <Goo id={`${own}-goo`} />
            {list(true)}
            <motion.span layout={reduce ? false : true} transition={soft} style={{ borderRadius: 18 }} className={cn("h-9 min-w-32 flex-1", blob)} />
          </div>
        )}
        <div className={row}>
          <ul className="contents">{list(false)}</ul>
          <motion.span layout={reduce ? false : "position"} transition={reduce ? still : gooey ? soft : { ...spring, damping: 34 }} className={cn("flex min-w-32 flex-1 items-center", gooey && "group/field relative h-9 px-2")}>
            {/* its width springs along with the drop below, which the text must not */}
            {gooey && <motion.span aria-hidden layout={!reduce} transition={soft} style={{ borderRadius: 18 }} className="pointer-events-none absolute inset-0 ring-ring/60 group-focus-within/field:ring-2" />}
            {piled && <span aria-hidden className="pr-1 pl-1 text-muted-foreground tabular-nums">+{tags.length - 1}</span>}
            {typing}
          </motion.span>
        </div>
      </motion.div>
      {name && tags.map((tag) => <input key={tag} type="hidden" name={name} value={tag} disabled={disabled} />)}
      <span role="status" className="sr-only">{said}</span>
    </div>
  );
}
