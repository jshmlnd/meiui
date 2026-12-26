"use client";

import { ArrowLeftRight } from "lucide-react";
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { menuLook, Pick, Segments } from "@/registry/mei/fields/fields";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a table with its sums.
 * heatmap: the bigger the number, the stronger the color.
 * bars: every number has a bar behind it.
 * bubbles: circles as big as their numbers.
 * glass: a see-through card.
 */
export type PivotTableVariant = "default" | "heatmap" | "bars" | "bubbles" | "glass";
export type PivotField = {
  /** The field of the rows. */
  key: string;
  label: string;
  /** group fields can be the rows and columns, number fields are added up. */
  kind: "group" | "number";
};
export type PivotSum = "sum" | "average" | "count";

export type PivotTableProps = {
  /** The raw rows, such as one for each sale. */
  data: Record<string, unknown>[];
  fields: PivotField[];
  /** The field down the side. The first group field without one. */
  defaultRows?: string;
  /** The field along the top. The second group field without one. */
  defaultColumns?: string;
  /** The field that is added up. The first number field without one. */
  defaultValue?: string;
  defaultSum?: PivotSum;
  /** Writes a number, such as (n) => `$${n}`. */
  format?: (value: number) => string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the cells and letters are. */
  size?: Size;
  variant?: PivotTableVariant;
  /** Any CSS color for the fills. */
  color?: string;
  className?: string;
};

const nameOf = (value: unknown) => (value === undefined || value === null || value === "" ? "None" : String(value));
/** Groups the rows by two fields. `cell()` is undefined where there is nothing to add up; leave out a name to get the sum of a whole row or column. */
export function pivot(data: Record<string, unknown>[], { rows, columns, value, sum }: { rows: string; columns: string; value: string; sum: PivotSum }) {
  const totals = new Map<string, { sum: number; count: number }>();
  const names = { rows: new Set<string>(), columns: new Set<string>() };
  const key = (row?: string, column?: string) => JSON.stringify([row ?? null, column ?? null]);
  for (const one of data) {
    const [row, column] = [nameOf(one[rows]), nameOf(one[columns])];
    names.rows.add(row);
    names.columns.add(column);
    const amount = Number(one[value]);
    if (sum !== "count" && !Number.isFinite(amount)) continue;
    for (const place of [key(row, column), key(row), key(undefined, column), key()]) {
      const before = totals.get(place) ?? { sum: 0, count: 0 };
      totals.set(place, { sum: before.sum + (Number.isFinite(amount) ? amount : 0), count: before.count + 1 });
    }
  }
  return {
    rows: [...names.rows],
    columns: [...names.columns],
    cell(row?: string, column?: string) {
      const found = totals.get(key(row, column));
      return found && (sum === "sum" ? found.sum : sum === "count" ? found.count : found.sum / found.count);
    },
  };
}

/** Runs on to a new number. */
function Amount({ value, format }: { value: number; format: (value: number) => string }) {
  const reduce = useReducedMotion();
  const at = useMotionValue(value);
  const text = useTransform(at, (now) => format(now));
  useEffect(() => {
    const play = animate(at, value, reduce ? still : { duration: 0.6, ease: "easeOut" });
    return () => play.stop();
  }, [at, value, reduce]);
  return <><motion.span aria-hidden>{text}</motion.span><span className="sr-only">{format(value)}</span></>;
}
const plain = (value: number) => new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(value);

/** Adds up rows by any two of their fields, which can be changed on the spot. */
export function PivotTable({ data, fields, defaultRows, defaultColumns, defaultValue, defaultSum = "sum", format = plain, label = "Summary", variant = "default", size, color, className }: PivotTableProps) {
  const reduce = useReducedMotion();
  const groups = fields.filter(({ kind }) => kind === "group");
  const numbers = fields.filter(({ kind }) => kind === "number");
  const [rows, setRows] = useState(defaultRows ?? groups[0]?.key ?? "");
  const [columns, setColumns] = useState(defaultColumns ?? groups.find(({ key }) => key !== rows)?.key ?? rows);
  const [value, setValue] = useState(defaultValue ?? numbers[0]?.key ?? "");
  const [sum, setSum] = useState<PivotSum>(defaultSum);
  const [near, setNear] = useState<[string, string] | null>(null);
  const table = pivot(data, { rows, columns, value, sum });
  const most = Math.max(0, ...table.rows.flatMap((row) => table.columns.map((column) => Math.abs(table.cell(row, column) ?? 0))));
  const move = reduce ? still : spring;
  const write = sum === "count" ? plain : format;
  const nameFor = (key: string) => fields.find((field) => field.key === key)?.label ?? key;
  const choices = (list: PivotField[]) => list.map((field) => ({ value: field.key, label: field.label }));
  const look = { look: menuLook(variant), color, size };
  const swap = (which: "rows" | "columns", next: string) => {
    // the same field twice says nothing, so the two change places
    if (which === "rows") {
      if (next === columns) setColumns(rows);
      setRows(next);
    } else {
      if (next === rows) setRows(columns);
      setColumns(next);
    }
  };
  const pad = "px-3 py-2";

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size), "--fill": "var(--tint, #0EA5E9)" } as React.CSSProperties} className={cn("flex w-full min-w-0 flex-col overflow-hidden text-sm", boxOf(variant), className)}>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border p-2">
        <Pick {...look} label="Rows" value={rows} onChange={(next) => swap("rows", next)} options={choices(groups)} className="w-32" />
        <button type="button" aria-label="Swap rows and columns" title="Swap rows and columns" onClick={() => swap("rows", columns)} className={iconButton}><motion.span key={rows} initial={reduce ? false : { rotate: -180 }} animate={{ rotate: 0 }} transition={move} className="flex"><ArrowLeftRight /></motion.span></button>
        <Pick {...look} label="Columns" value={columns} onChange={(next) => swap("columns", next)} options={choices(groups)} className="w-32" />
        <span className="ml-auto flex flex-wrap items-center gap-2 max-sm:ml-0">
          {sum !== "count" && numbers.length > 1 && <Pick {...look} label="Number" value={value} onChange={setValue} options={choices(numbers)} className="w-28" />}
          <Segments label="How it is added up" value={sum} onChange={(next) => setSum(next as PivotSum)} options={[{ value: "sum", label: "Sum" }, { value: "average", label: "Average" }, { value: "count", label: "Count" }]} />
        </span>
      </div>
      <div className={cn("relative min-h-0 flex-1 overflow-auto", thinScroll)}>
        <table onPointerLeave={() => setNear(null)} className="w-full border-separate border-spacing-0">
          <caption className="sr-only">{sum === "count" ? "Count" : `${sum === "sum" ? "Sum" : "Average"} of ${nameFor(value)}`} by {nameFor(rows)} and {nameFor(columns)}</caption>
          <thead>
            <tr>
              <th scope="col" className={cn(pad, "text-left text-xs font-medium text-muted-foreground")}>{nameFor(rows)}</th>
              <AnimatePresence initial={false} mode="popLayout">
                {table.columns.map((column) => <motion.th key={`${columns} ${column}`} scope="col" layout={reduce ? false : "position"} initial={reduce ? false : { opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={move} className={cn(pad, "font-medium whitespace-nowrap transition-colors", variant === "heatmap" || variant === "bubbles" ? "text-center" : "text-right", near && near[1] !== column && "text-muted-foreground")}>{column}</motion.th>)}
              </AnimatePresence>
              <th scope="col" className={cn(pad, "text-right font-semibold")}>Total</th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => (
              <motion.tr key={`${rows} ${row}`} layout={reduce ? false : "position"} initial={reduce ? false : { opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ ...move, delay: reduce ? 0 : r * 0.03 }}>
                <th scope="row" className={cn(pad, "border-t border-border/60 text-left font-medium whitespace-nowrap transition-colors", near && near[0] !== row && "text-muted-foreground")}>{row}</th>
                {table.columns.map((column) => {
                  const amount = table.cell(row, column);
                  const share = amount === undefined || !most ? 0 : Math.abs(amount) / most;
                  const fill = 0.1 + share * 0.9;
                  return (
                    <td key={column} onPointerEnter={() => setNear([row, column])} className={cn("relative border-t border-border/60 whitespace-nowrap tabular-nums", variant === "heatmap" ? "border-t-0 p-0.5 text-center" : variant === "bubbles" ? "h-14 min-w-16 p-0 text-center" : cn(pad, "text-right"))}>
                      {variant === "heatmap" && <motion.span aria-hidden initial={reduce ? false : { opacity: 0, scale: 0.6 }} animate={{ opacity: amount === undefined ? 0 : fill, scale: 1 }} transition={{ ...move, delay: reduce ? 0 : (r + table.columns.indexOf(column)) * 0.025 }} className="absolute inset-0.5 rounded-lg bg-(--fill)" />}
                      {variant === "bars" && <motion.span aria-hidden initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: share }} transition={move} className="absolute inset-x-1.5 inset-y-1.5 origin-right rounded-md bg-[color-mix(in_oklab,var(--fill)_32%,transparent)]" />}
                      {variant === "bubbles" && <motion.span aria-hidden initial={reduce ? false : { scale: 0 }} animate={{ scale: amount === undefined ? 0 : 0.25 + Math.sqrt(share) * 0.75 }} transition={reduce ? still : { type: "spring", stiffness: 260, damping: 16 }} className="absolute top-1/2 left-1/2 -mt-6.5 -ml-6.5 size-13 rounded-full bg-[color-mix(in_oklab,var(--fill)_42%,transparent)]" />}
                      <span style={variant === "heatmap" && amount !== undefined ? { color: inkOn(`color-mix(in oklab, var(--fill) ${fill * 100}%, var(--card))`) } : undefined} className={cn("relative", variant === "heatmap" && "block px-3 py-2")}>{amount === undefined ? <span className="text-muted-foreground/50">–</span> : <Amount value={amount} format={write} />}</span>
                    </td>
                  );
                })}
                <td className={cn(pad, "border-t border-border/60 text-right font-semibold whitespace-nowrap tabular-nums")}>{table.cell(row) === undefined ? "–" : <Amount value={table.cell(row)!} format={write} />}</td>
              </motion.tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className={cn(pad, "border-t border-border text-left font-semibold")}>Total</th>
              {table.columns.map((column) => <td key={column} className={cn(pad, "border-t border-border font-semibold whitespace-nowrap tabular-nums", variant === "heatmap" || variant === "bubbles" ? "text-center" : "text-right")}>{table.cell(undefined, column) === undefined ? "–" : <Amount value={table.cell(undefined, column)!} format={write} />}</td>)}
              <td className={cn(pad, "border-t border-border text-right font-semibold whitespace-nowrap tabular-nums")}>{table.cell() === undefined ? "–" : <Amount value={table.cell()!} format={write} />}</td>
            </tr>
          </tfoot>
        </table>
        {!data.length && <p className="py-8 text-center text-muted-foreground">Nothing to add up yet</p>}
      </div>
    </section>
  );
}
