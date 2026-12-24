"use client";

import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { AnimatedCheckbox } from "@/registry/mei/animated-checkbox/animated-checkbox";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

/**
 * default: a card with a line between rows.
 * striped: every other row is shaded.
 * grid: lines around every cell.
 * cards: every row is a card of its own.
 * glide: one highlight that glides from row to row with the mouse.
 */
export type TableVariant = "default" | "striped" | "grid" | "cards" | "glide";

export type TableColumn<Row> = {
  /** The field of the row it shows, and sorts by. */
  key: keyof Row & string;
  label: string;
  align?: "left" | "right";
  /** Makes its heading a button that sorts the rows. */
  sortable?: boolean;
  /** Draws the cell. Without it, the field is shown as it is. */
  render?: (row: Row) => React.ReactNode;
};
export type TableSort = { key: string; down: boolean };

export type TableProps<Row> = {
  columns: TableColumn<Row>[];
  rows: Row[];
  /** The field that tells rows apart. */
  rowKey: keyof Row & string;
  /** What the table is about, read by screen readers. */
  label: string;
  variant?: TableVariant;
  defaultSort?: TableSort;
  /** Adds a checkbox to every row, and one for all of them. */
  selectable?: boolean;
  /** Gets the keys of the rows that are picked. */
  onSelectionChange?: (keys: string[]) => void;
  /** Less room around the text. */
  compact?: boolean;
  /** Shown when there are no rows. */
  empty?: React.ReactNode;
  /** Any CSS color for the checkboxes, picked rows and the sorted heading. */
  color?: string;
  className?: string;
};

const compare = (a: unknown, b: unknown) => (typeof a === "number" && typeof b === "number" ? a - b : a instanceof Date && b instanceof Date ? +a - +b : String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true }));

/** A table whose rows travel to their new places when it is sorted, and slide in and out as they come and go. */
export function Table<Row extends object>({ columns, rows, rowKey, label, variant = "default", defaultSort, selectable, onSelectionChange, compact, empty = "Nothing here yet.", color, className }: TableProps<Row>) {
  const reduce = useReducedMotion();
  const [sort, setSort] = useState(defaultSort);
  const [picked, setPicked] = useState<string[]>([]);
  const [hover, setHover] = useState<{ top: number; height: number } | null>(null);

  const keyOf = (row: Row) => String(row[rowKey]);
  const keys = rows.map(keyOf);
  const chosen = picked.filter((key) => keys.includes(key)); // forgets rows that are gone
  const sorted = sort ? [...rows].sort((a, b) => compare(a[sort.key as keyof Row], b[sort.key as keyof Row]) * (sort.down ? -1 : 1)) : rows;
  const pick = (next: string[]) => {
    setPicked(next);
    onSelectionChange?.(next);
  };

  const cards = variant === "cards";
  const pad = compact ? "px-4 py-2" : "px-4 py-3.5";
  const line = { default: "border-b border-border", striped: "", grid: "border-r border-b border-border last:border-r-0", cards: "border-y border-border bg-card first:rounded-l-2xl first:border-l last:rounded-r-2xl last:border-r", glide: "" }[variant];
  const width = columns.length + (selectable ? 1 : 0);

  return (
    <div style={tint(color)} className={cn("w-full overflow-x-auto [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] text-sm text-card-foreground", !cards && "rounded-2xl border border-border bg-card", variant === "glide" && "p-1.5", className)}>
      <div className="relative min-w-fit" onPointerLeave={() => setHover(null)}>
        <AnimatePresence>
          {variant === "glide" && hover && (
            <motion.span
              aria-hidden
              className="absolute inset-x-0 top-0 rounded-xl bg-muted"
              initial={{ opacity: 0, y: hover.top, height: hover.height }}
              animate={{ opacity: 1, y: hover.top, height: hover.height }}
              exit={{ opacity: 0 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 34, opacity: { duration: 0.15 } }}
            />
          )}
        </AnimatePresence>
        <table aria-label={label} className={cn("relative w-full border-separate text-left", cards ? "border-spacing-x-0 border-spacing-y-2" : "border-spacing-0")}>
          <thead>
            <tr>
              {selectable && (
                <th scope="col" className={cn("w-px", pad, !cards && line)}>
                  <AnimatedCheckbox aria-label="Select all rows" checked={chosen.length ? (chosen.length === rows.length ? true : "indeterminate") : false} onCheckedChange={(on) => pick(on === true ? keys : [])} className="align-middle" />
                </th>
              )}
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th key={c.key} scope="col" aria-sort={active ? (sort.down ? "descending" : "ascending") : undefined} className={cn("font-medium whitespace-nowrap text-muted-foreground", pad, "py-2.5", !cards && line, c.align === "right" && "text-right")}>
                    {c.sortable ? (
                      <button
                        type="button"
                        onClick={() => setSort({ key: c.key, down: active && !sort.down })}
                        className={cn("group -mx-2 -my-1 inline-flex align-middle cursor-pointer items-center gap-1 rounded-lg px-2 py-1 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none", active && "text-foreground", c.align === "right" && "flex-row-reverse")}
                      >
                        {c.label}
                        <motion.span aria-hidden initial={false} animate={{ rotate: active && sort.down ? 180 : 0, scale: active ? 1 : 0.7 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 22 }} className={cn("flex transition-opacity motion-reduce:transition-none", active ? "text-primary" : "opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60")}>
                          <ArrowUp className="size-3.5" />
                        </motion.span>
                      </button>
                    ) : (
                      c.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className={cn(!cards && variant !== "striped" && variant !== "glide" && "[&>tr:last-child>td]:border-b-0")}>
            <AnimatePresence initial={false} mode="popLayout">
              {sorted.map((row, i) => {
                const key = keyOf(row);
                const on = chosen.includes(key);
                return (
                  <motion.tr
                    key={key}
                    layout={reduce ? false : "position"}
                    data-picked={on || undefined}
                    onPointerEnter={(e) => variant === "glide" && setHover({ top: e.currentTarget.offsetTop, height: e.currentTarget.offsetHeight })}
                    initial={{ opacity: 0, x: reduce ? 0 : -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: reduce ? 0 : 16, transition: { duration: reduce ? 0 : 0.15 } }}
                    // rows set off one after the other, so the eye can follow them
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36, delay: Math.min(i, 10) * 0.018 }}
                    className={cn(
                      "group/row",
                      variant === "striped" && i % 2 === 0 && "bg-muted/50",
                      variant !== "glide" && !cards && "hover:bg-muted/70",
                      on && (variant === "glide" ? "[&>td]:bg-[color-mix(in_oklab,var(--primary)_10%,transparent)] [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl" : "bg-[color-mix(in_oklab,var(--primary)_10%,transparent)] hover:bg-[color-mix(in_oklab,var(--primary)_15%,transparent)]"),
                    )}
                  >
                    {selectable && (
                      <td className={cn("w-px", pad, line, cards && on && "border-primary")}>
                        <AnimatedCheckbox aria-label={`Select ${String(row[columns[0].key])}`} checked={on} onCheckedChange={(next) => pick(next === true ? [...chosen, key] : chosen.filter((k) => k !== key))} className="align-middle" />
                      </td>
                    )}
                    {columns.map((c) => (
                      <td key={c.key} className={cn("transition-colors motion-reduce:transition-none", pad, line, cards && (on ? "border-primary" : "group-hover/row:bg-muted"), c.align === "right" && "text-right tabular-nums")}>
                        {c.render ? c.render(row) : (row[c.key] as React.ReactNode)}
                      </td>
                    ))}
                  </motion.tr>
                );
              })}
            </AnimatePresence>
            {!rows.length && (
              <tr>
                <td colSpan={width} className="px-4 py-10 text-center text-muted-foreground">{empty}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
