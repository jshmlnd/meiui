"use client";

import { ListFilter, Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, card, focusRing, glass, iconButton, spring, still } from "@/registry/mei/app-look/app-look";
import { fieldBox, menuLook, Pick, Segments, type Choice } from "@/registry/mei/fields/fields";
import { Goo } from "@/registry/mei/goo/goo";
import { MenuPanel } from "@/registry/mei/menu-panel/menu-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a row for every rule.
 * chips: rules as chips beside each other.
 * sentence: rules that read like a sentence.
 * gooey: rules that hang together like drops.
 * glass: a see-through card.
 */
export type FilterBuilderVariant = "default" | "chips" | "sentence" | "gooey" | "glass";
export type FilterField = {
  /** Where the value is in a row, such as status. */
  name: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "boolean";
  icon?: React.ReactNode;
  /** What can be picked, for the type select. */
  options?: Choice[];
};
export type FilterRule = { id: string; field: string; op: string; value: string };
export type Filter = { match: "all" | "any"; rules: FilterRule[] };

export type FilterBuilderProps = {
  /** What people can filter by. */
  fields: FilterField[];
  value?: Filter;
  defaultValue?: Filter;
  onValueChange?: (filter: Filter) => void;
  /** Such as "12 tasks", shown at the end. */
  result?: React.ReactNode;
  /** The most rules there can be. */
  max?: number;
  addLabel?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the rules and letters are. */
  size?: Size;
  variant?: FilterBuilderVariant;
  /** Any CSS color for the match switch and the words that connect the rules. */
  color?: string;
  className?: string;
};

const set = [{ value: "set", label: "is set" }, { value: "unset", label: "is empty" }];
const ops: Record<FilterField["type"], Choice[]> = {
  text: [{ value: "contains", label: "contains" }, { value: "lacks", label: "does not contain" }, { value: "is", label: "is" }, { value: "not", label: "is not" }, ...set],
  number: [{ value: "is", label: "is" }, { value: "above", label: "is above" }, { value: "below", label: "is below" }, ...set],
  date: [{ value: "is", label: "is" }, { value: "above", label: "is after" }, { value: "below", label: "is before" }, ...set],
  select: [{ value: "is", label: "is" }, { value: "not", label: "is not" }, ...set],
  boolean: [{ value: "is", label: "is" }],
};
const yes = [{ value: "true", label: "yes" }, { value: "false", label: "no" }];
const bare = (op: string) => op === "set" || op === "unset";

/** The rows a filter lets through. Rules that are not filled in yet don't count. */
export function applyFilter<T extends Record<string, unknown>>(rows: T[], { match, rules }: Filter): T[] {
  const full = rules.filter(({ op, value }) => bare(op) || value.trim());
  if (!full.length) return rows;
  const passes = (row: T) => ({ field, op, value }: FilterRule) => {
    const raw = row[field];
    const empty = raw === undefined || raw === null || raw === "";
    if (bare(op)) return empty === (op === "unset");
    const has = (raw instanceof Date ? raw.toISOString().slice(0, 10) : String(raw ?? "")).toLowerCase();
    const wants = value.trim().toLowerCase();
    if (op === "is") return typeof raw === "number" ? raw === Number(wants) : has === wants;
    if (op === "not") return has !== wants;
    if (op === "contains") return has.includes(wants);
    if (op === "lacks") return !has.includes(wants);
    if (empty) return false;
    // dates such as 2026-12-26 sort like text
    const more = typeof raw === "number" ? raw - Number(wants) : has.localeCompare(wants);
    return op === "above" ? more > 0 : more < 0;
  };
  return rows.filter((row) => (match === "all" ? full.every(passes(row)) : full.some(passes(row))));
}

/** Rules such as "Status is Open" that people put together themselves. */
export function FilterBuilder({ fields, value, defaultValue = { match: "all", rules: [] }, onValueChange, result, max = 10, addLabel = "Add filter", label = "Filters", variant = "default", size, color, className }: FilterBuilderProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const [adding, setAdding] = useState(false);
  const { match, rules } = value ?? own;
  const chips = variant === "chips";
  const gooey = variant === "gooey";
  const sentence = variant === "sentence";
  const flow = chips || gooey || sentence;
  const move = reduce ? still : gooey ? bouncy : spring;
  const look = { look: menuLook(variant), color, size };
  const change = (next: Partial<Filter>) => {
    const filter = { match, rules, ...next };
    setOwn(filter);
    onValueChange?.(filter);
  };
  const edit = (rule: FilterRule, next: Partial<FilterRule>) => change({ rules: rules.map((one) => (one.id === rule.id ? { ...one, ...next } : one)) });
  const fresh = (field: FilterField): Omit<FilterRule, "id"> => ({ field: field.name, op: ops[field.type][0].value, value: field.type === "boolean" ? "true" : "" });
  const inline = flow ? "h-7 w-auto rounded-full bg-transparent px-2 hover:bg-foreground/9" : "";

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("w-full min-w-0 text-sm", !flow && ["rounded-2xl p-3", variant === "glass" ? glass : card], className)}>
      {gooey && !reduce && <Goo id={id} blur={4} />}
      {!flow && (
        <header className="mb-2.5 flex min-h-8 items-center gap-2.5">
          <ListFilter aria-hidden className="size-4 text-muted-foreground" />
          <span className="font-medium">{label}</span>
          {rules.length > 1 && <motion.span initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={move} className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">Match <Segments label="Match" value={match} onChange={(next) => change({ match: next as Filter["match"] })} options={[{ value: "all", label: "all" }, { value: "any", label: "any" }]} /></motion.span>}
        </header>
      )}
      <ul className={cn(flow ? "flex flex-wrap items-center gap-2" : "space-y-2 empty:hidden", gooey && "gap-x-1", sentence && "gap-1 text-base leading-8")}>
        {sentence && <li className="pr-1 text-muted-foreground">Show what matches</li>}
        <AnimatePresence initial={false} mode="popLayout">
          {rules.map((rule, i) => {
            const field = fields.find(({ name }) => name === rule.field) ?? fields[0];
            if (!field) return null;
            const word = `${field.label} value`;
            return (
              <motion.li
                key={rule.id}
                layout={reduce ? false : "position"}
                initial={reduce ? { opacity: 0 } : gooey ? { opacity: 0, x: -40, scale: 0.6 } : flow ? { opacity: 0, scale: 0.7 } : { opacity: 0, y: -12 }}
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.8, transition: { duration: reduce ? 0 : 0.14 } }}
                transition={move}
                className={cn("relative flex min-w-0 items-center", flow ? "max-w-full" : "gap-1.5")}
              >
                {flow && i > 0 && <button type="button" onClick={() => change({ match: match === "all" ? "any" : "all" })} aria-label={`Match ${match}. Press to change`} className={cn("mr-1 cursor-pointer rounded-full px-2 text-xs font-semibold", sentence ? "text-base font-medium text-(--tint,var(--foreground)) underline decoration-dotted underline-offset-4" : "bg-(--tint,var(--foreground)) leading-5 text-(--tint-ink,var(--background))", gooey && "relative z-10 mx-0", focusRing)}>{match === "all" ? "and" : "or"}</button>}
                {!flow && <span className="w-11 shrink-0 text-xs text-muted-foreground max-sm:hidden">{i ? (match === "all" ? "and" : "or") : "Where"}</span>}
                {gooey && <span aria-hidden className="absolute -inset-x-3 -inset-y-1 flex items-center" style={reduce ? undefined : { filter: `url(#${id})` }}>{i > 0 && <span className={cn("absolute left-0 h-3 w-12", blob)} />}<span className={cn("absolute inset-y-1 right-3 rounded-full", i ? "left-12" : "left-3", blob)} /></span>}
                <div role="group" aria-label={`${field.label} ${ops[field.type].find(({ value: op }) => op === rule.op)?.label ?? ""} ${rule.value}`} className={cn("relative flex min-w-0 items-center", flow ? "gap-0.5" : "flex-1 gap-1.5 max-sm:flex-wrap", chips && "h-9 rounded-full border border-border bg-card px-1", gooey && "h-9 px-1", sentence && "border-b border-dashed border-foreground/30")}>
                  <Pick {...look} label="Field" value={field.name} onChange={(name) => edit(rule, fresh(fields.find((one) => one.name === name)!))} options={fields.map(({ name, label: text, icon }) => ({ value: name, label: text, icon }))} className={cn(flow ? inline : "w-36 shrink-0", "font-medium")} />
                  {field.type !== "boolean" && <Pick {...look} label="Rule" value={rule.op} onChange={(op) => edit(rule, { op })} options={ops[field.type]} className={cn(flow ? cn(inline, "text-muted-foreground") : "w-36 shrink-0")} />}
                  {!bare(rule.op) && (field.type === "select" || field.type === "boolean" ? (
                    <Pick {...look} label={word} value={rule.value} onChange={(next) => edit(rule, { value: next })} options={field.type === "boolean" ? yes : (field.options ?? [])} className={flow ? inline : "min-w-28 flex-1"} />
                  ) : (
                    <input type={field.type === "date" ? "date" : "text"} inputMode={field.type === "number" ? "decimal" : undefined} aria-label={word} placeholder="Value" value={rule.value} onChange={(e) => edit(rule, { value: e.target.value })} className={cn(fieldBox, "dark:scheme-dark", flow ? cn("h-7 rounded-full bg-transparent", field.type === "date" ? "w-36" : "w-24") : "min-w-28 flex-1", focusRing)} />
                  ))}
                  <button type="button" aria-label={`Remove the filter ${field.label}`} onClick={() => change({ rules: rules.filter((one) => one.id !== rule.id) })} className={cn(iconButton, flow ? "size-6 rounded-full [&_svg]:size-3.5" : "max-sm:ml-auto")}><X /></button>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {flow && <motion.li layout={reduce ? false : "position"} transition={move}>{add()}</motion.li>}
        {flow && result && <motion.li layout={reduce ? false : "position"} transition={move} role="status" className="text-muted-foreground">{result}</motion.li>}
      </ul>
      {!flow && <footer className={cn("flex items-center justify-between gap-3", rules.length > 0 && "mt-2.5")}>{add()}{result && <span role="status" className="pr-1.5 text-muted-foreground">{result}</span>}</footer>}
    </section>
  );

  function add() {
    return (
      <DropdownMenu.Root open={adding} onOpenChange={setAdding} modal={false}>
        <DropdownMenu.Trigger disabled={rules.length >= max} className={cn("flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-medium text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4", flow && "h-9 rounded-full border border-dashed border-foreground/25 px-3", sentence && "h-7 px-2.5 text-sm", focusRing)}><Plus aria-hidden />{addLabel}</DropdownMenu.Trigger>
        <AnimatePresence>
          {adding && (
            <DropdownMenu.Portal forceMount>
              <DropdownMenu.Content forceMount asChild align="start" sideOffset={6} collisionPadding={8} loop>
                <MenuPanel parts={DropdownMenu} items={fields.map((field) => ({ label: field.label, icon: field.icon, onSelect: () => change({ rules: [...rules, { id: `${Date.now().toString(36)}-${rules.length}`, ...fresh(field) }] }) }))} variant={menuLook(variant)} color={color} size={size} />
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          )}
        </AnimatePresence>
      </DropdownMenu.Root>
    );
  }
}
