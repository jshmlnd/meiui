"use client";

import { ArrowDown, Check, Copy, LoaderCircle, Play, SlidersHorizontal } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, bouncy, boxOf, button, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { colorize, InkLine } from "@/registry/mei/code-ink/code-ink";
import { menuLook, NumberField, Pick } from "@/registry/mei/fields/fields";
import { FilterBuilder, type Filter, type FilterRule } from "@/registry/mei/filter-builder/filter-builder";
import { Fold } from "@/registry/mei/fold/fold";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: the choices, with the SQL below.
 * split: the choices and the SQL side by side.
 * code: the SQL, with choices that fold out.
 * gooey: rules that melt together.
 * glass: a see-through card.
 */
export type QueryBuilderVariant = "default" | "split" | "code" | "gooey" | "glass";
export type QueryColumn = { name: string; type: "text" | "number" | "date" | "boolean" };
export type QueryTable = { name: string; columns: QueryColumn[] };
export type Query = {
  /** The name of the table. */
  table: string;
  /** The names of the columns to show. None means all. */
  columns: string[];
  /** Which rows, as in the Filter Builder. */
  filter: Filter;
  sort?: { column: string; down: boolean };
  /** The most rows. */
  limit?: number;
};

export type QueryBuilderProps = {
  /** What can be asked for. */
  tables: QueryTable[];
  value?: Query;
  /** What it starts with. */
  defaultValue?: Query;
  /** The question was changed: the new one, and its SQL. */
  onValueChange?: (query: Query, sql: string) => void;
  /** Shows a button that runs it. Return a promise to keep it busy; an error thrown in it is shown. */
  onRun?: (sql: string, query: Query) => unknown;
  /** Shown at the bottom, such as the rows that came back. */
  children?: React.ReactNode;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the fields and letters are. */
  size?: Size;
  variant?: QueryBuilderVariant;
  /** Any CSS color for the picked columns and the button. */
  color?: string;
  className?: string;
};

const quoteName = (name: string) => (/^[a-z_][a-z\d_]*$/.test(name) ? name : `"${name.replaceAll('"', '""')}"`);
const quoteText = (text: string) => `'${text.replaceAll("'", "''")}'`;
const bare = (op: string) => op === "set" || op === "unset";

function condition({ field, op, value }: FilterRule, type: QueryColumn["type"]) {
  const name = quoteName(field);
  const text = value.trim();
  if (op === "set") return `${name} IS NOT NULL`;
  if (op === "unset") return `${name} IS NULL`;
  if (op === "contains" || op === "lacks") {
    const safe = text.toLowerCase().replace(/[\\%_]/g, "\\$&");
    return `LOWER(${name}) ${op === "lacks" ? "NOT LIKE" : "LIKE"} ${quoteText(`%${safe}%`)}${safe === text.toLowerCase() ? "" : " ESCAPE '\\'"}`;
  }
  const amount = type === "number" && Number.isFinite(Number(text)) ? String(Number(text)) : type === "boolean" ? (text === "true" ? "TRUE" : "FALSE") : quoteText(text);
  return `${name} ${{ not: "<>", above: ">", below: "<" }[op] ?? "="} ${amount}`;
}
/** The question as SQL that Postgres, SQLite and MySQL in ANSI mode read. Names and values are quoted, but run it with a user that can only read: people decide what it asks. */
export function toSql({ table, columns, filter, sort, limit }: Query, tables: QueryTable[]) {
  const known = tables.find(({ name }) => name === table)?.columns ?? [];
  const typeOf = (name: string) => known.find((column) => column.name === name)?.type;
  // what the table doesn't have is left out, whoever wrote the question
  const picked = columns.filter(typeOf);
  const rules = filter.rules.filter(({ field, op, value }) => typeOf(field) && (bare(op) || value.trim()));
  return [
    `SELECT ${picked.length ? picked.map(quoteName).join(", ") : "*"}`,
    `FROM ${quoteName(table)}`,
    rules.length > 0 && `WHERE ${rules.map((rule) => condition(rule, typeOf(rule.field)!)).join(`\n  ${filter.match === "all" ? "AND" : "OR"} `)}`,
    sort && typeOf(sort.column) && `ORDER BY ${quoteName(sort.column)}${sort.down ? " DESC" : ""}`,
    limit !== undefined && Number.isFinite(limit) && `LIMIT ${Math.max(0, Math.floor(limit))}`,
  ].filter(Boolean).join("\n") + ";";
}

/** Code that types itself from where it differs. */
function Typed({ text }: { text: string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(text);
  const now = useRef(text);
  useEffect(() => {
    if (now.current === text) return;
    let same = 0;
    while (same < text.length && text[same] === now.current[same]) same++;
    let length = reduce ? text.length : same;
    const step = Math.max(1, Math.ceil((text.length - same) / 40));
    const timer = setInterval(() => {
      length = Math.min(text.length, length + step);
      now.current = text.slice(0, length);
      setShown(now.current);
      if (length === text.length) clearInterval(timer);
    }, 14);
    return () => clearInterval(timer);
  }, [text, reduce]);
  const lines = colorize(shown, "sql");
  return (
    <code aria-hidden className="block font-mono">
      {lines.map((line, i) => <span key={i} className="block min-h-[1lh] whitespace-pre-wrap"><InkLine line={line} />{i === lines.length - 1 && shown !== text && <span className="ml-px inline-block h-[1em] w-0.5 translate-y-0.5 animate-pulse bg-(--tint,var(--foreground))" />}</span>)}
    </code>
  );
}

/** Builds a question to a database from choices, and writes its SQL. */
export function QueryBuilder({ tables, value, defaultValue, onValueChange, onRun, children, label = "Query", variant = "default", size, color, className }: QueryBuilderProps) {
  const reduce = useReducedMotion();
  const [own, setOwn] = useState<Query>(() => defaultValue ?? { table: tables[0]?.name ?? "", columns: [], filter: { match: "all", rules: [] }, limit: 100 });
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | string[]>("idle");
  const query = value ?? own;
  const table = tables.find(({ name }) => name === query.table) ?? tables[0];
  const known = table?.columns ?? [];
  const sql = toSql(query, tables);
  const move = reduce ? still : spring;
  const split = variant === "split";
  const code = variant === "code";
  const look = { look: menuLook(variant), color, size };
  const change = (next: Partial<Query>) => {
    const all = { ...query, ...next };
    setOwn(all);
    setState("idle");
    onValueChange?.(all, toSql(all, tables));
  };
  const run = async () => {
    setState("busy");
    try {
      await onRun?.(sql, query);
      setState("idle");
    } catch (reason) {
      setState([reason instanceof Error && reason.message ? reason.message : "It did not work. Try again."]);
    }
  };

  const heading = "text-xs font-medium text-muted-foreground";
  const choices = (
    <div className="space-y-3.5 p-3">
      <div className="flex flex-wrap items-center gap-2"><span className={cn(heading, "w-14")}>From</span><Pick {...look} label="Table" value={table?.name} onChange={(name) => change({ table: name, columns: [], filter: { ...query.filter, rules: [] }, sort: undefined })} options={tables.map(({ name }) => ({ value: name, label: name }))} className="w-44" /></div>
      <div className="flex gap-2">
        <span className={cn(heading, "w-14 shrink-0 pt-1.5")}>Show</span>
        <div role="group" aria-label="Columns" className="flex flex-wrap gap-1.5">
          {known.map(({ name }) => {
            const on = query.columns.includes(name);
            return (
              <motion.button key={`${table!.name} ${name}`} type="button" aria-pressed={on} layout={reduce ? false : "position"} initial={reduce ? false : { opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} whileTap={reduce ? undefined : { scale: 0.92 }} transition={reduce ? still : bouncy} onClick={() => change({ columns: on ? query.columns.filter((one) => one !== name) : known.map((one) => one.name).filter((one) => one === name || query.columns.includes(one)) })} className={cn("flex h-7 cursor-pointer items-center rounded-full px-2.5 text-xs font-medium transition-colors", on ? accent : "bg-foreground/8 text-muted-foreground hover:text-foreground", focusRing)}>
                <motion.span aria-hidden initial={false} animate={{ width: on ? "auto" : 0, opacity: on ? 1 : 0 }} transition={move} className="overflow-hidden"><Check className="mr-1 size-3" /></motion.span>{name}
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="flex gap-2">
        <span className={cn(heading, "w-14 shrink-0 pt-2 max-sm:hidden")}>Where</span>
        <FilterBuilder key={table?.name} label="Rules" addLabel="Add rule" fields={known.map(({ name, type }) => ({ name, label: name, type }))} value={query.filter} onValueChange={(filter) => change({ filter })} variant={variant === "gooey" ? "gooey" : "chips"} color={color} size={size} className="flex-1" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(heading, "w-14")}>Order</span>
        <Pick {...look} label="Order by" value={query.sort?.column ?? ""} onChange={(column) => change({ sort: column ? { column, down: query.sort?.down ?? false } : undefined })} options={[{ value: "", label: "As it comes" }, ...known.map(({ name }) => ({ value: name, label: name }))]} className="w-36" />
        {query.sort && <button type="button" aria-label={query.sort.down ? "Biggest first" : "Smallest first"} aria-pressed={query.sort.down} title={query.sort.down ? "Biggest first" : "Smallest first"} onClick={() => change({ sort: { ...query.sort!, down: !query.sort!.down } })} className={iconButton}><motion.span initial={false} animate={{ rotate: query.sort.down ? 0 : 180 }} transition={move} className="flex"><ArrowDown /></motion.span></button>}
        <NumberField label="Most rows" mark="Most" value={query.limit ?? 100} min={1} max={10000} step={1} onChange={(limit) => change({ limit })} className="w-28" />
      </div>
    </div>
  );
  const written = (
    <div className={cn("relative min-w-0 bg-foreground/4", split && "flex-1")}>
      <div tabIndex={0} role="region" aria-label="SQL" className={cn("overflow-auto p-3.5 pr-20 text-xs leading-5 outline-none", code ? "min-h-32 text-sm leading-6" : "min-h-24", focusRing, "focus-visible:ring-inset", thinScroll)}><Typed text={sql} /><span className="sr-only">{sql}</span></div>
      <button type="button" aria-label="Copy the SQL" onClick={() => { navigator.clipboard?.writeText(sql).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className={cn(iconButton, "absolute top-2 right-2")}><motion.span key={String(copied)} initial={reduce ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={move} className="flex">{copied ? <Check /> : <Copy />}</motion.span></button>
    </div>
  );
  const failed = Array.isArray(state);
  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("@container w-full min-w-0 overflow-hidden text-sm", boxOf(variant), className)}>
      {code ? (
        <>
          {written}
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn("flex h-10 w-full cursor-pointer items-center gap-2 border-t border-border px-3.5 font-medium transition-colors hover:bg-foreground/5", focusRing, "focus-visible:ring-inset")}><SlidersHorizontal aria-hidden className="size-4 text-muted-foreground" />{open ? "Close the choices" : "Change it"}</button>
          <Fold open={open} className="border-t border-border">{choices}</Fold>
        </>
      ) : <div className={cn(split && "@2xl:flex")}><div className={cn("min-w-0", split && "flex-[1.3] @2xl:border-r @2xl:border-border")}>{choices}</div>{written}</div>}
      {onRun && (
        <footer className="flex items-center justify-end gap-3 border-t border-border p-2.5">
          <span role={failed ? "alert" : undefined} className="min-w-0 flex-1 truncate pl-1 text-destructive">{failed && state[0]}</span>
          <button type="button" disabled={state === "busy"} aria-busy={state === "busy"} onClick={run} className={cn(button, accent)}>
            <AnimatePresence initial={false} mode="popLayout"><motion.span key={String(state === "busy")} aria-hidden initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={move} className="flex">{state === "busy" ? <LoaderCircle className="animate-spin" /> : <Play />}</motion.span></AnimatePresence>Run
          </button>
        </footer>
      )}
      {children && <div className="border-t border-border">{children}</div>}
    </section>
  );
}
