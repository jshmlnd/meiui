"use client";

import { ArrowUp, Columns3, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AnimatedCheckbox } from "@/registry/mei/animated-checkbox/animated-checkbox";
import { boxOf, card, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { AppMenu } from "@/registry/mei/app-menu/app-menu";
import { fieldBox, menuLook } from "@/registry/mei/fields/fields";
import { follow } from "@/registry/mei/follow/follow";
import { Glide } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a line between rows.
 * striped: every other row is shaded.
 * cards: every row is a card of its own.
 * gooey: a liquid mark flows to the row you are in.
 * glass: a see-through card.
 */
export type DataGridVariant = "default" | "striped" | "cards" | "gooey" | "glass";
export type DataGridColumn<Row> = {
  /** The field of the row it shows and sorts by. */
  key: keyof Row & string;
  label: string;
  align?: "left" | "right";
  /** How wide it starts, in px. Without one it shares the room that is left. */
  width?: number;
  /** Its cells can be typed in. Needs onEdit. */
  editable?: boolean;
  /** Draws a cell your own way. */
  render?: (row: Row) => React.ReactNode;
};
export type DataGridSort = { key: string; down: boolean };

export type DataGridProps<Row> = {
  columns: DataGridColumn<Row>[];
  rows: Row[];
  /** The field that tells rows apart. */
  rowKey: keyof Row & string;
  sort?: DataGridSort | null;
  /** How it is sorted. A press on a heading sorts up, then down, then not at all. */
  defaultSort?: DataGridSort | null;
  onSortChange?: (sort: DataGridSort | null) => void;
  /** Adds a checkbox to every row. */
  selectable?: boolean;
  /** Gets the keys of the rows that are picked. */
  onSelectionChange?: (keys: string[]) => void;
  /** A cell was changed: put the value into your rows. A number stays a number. */
  onEdit?: (key: string, column: string, value: string | number) => void;
  /** Shows a field that finds rows, and a menu that hides columns. */
  toolbar?: boolean;
  /** Shown when no row is left. */
  empty?: React.ReactNode;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the rows and letters are. */
  size?: Size;
  variant?: DataGridVariant;
  /** Any CSS color for the checkboxes, the cell you are in and the picked rows. */
  color?: string;
  className?: string;
};

const compare = (a: unknown, b: unknown) => (typeof a === "number" && typeof b === "number" ? a - b : a instanceof Date && b instanceof Date ? +a - +b : String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true }));
/** The rows in order. Rows that are equal keep the order they had. */
export const sortRows = <Row extends object>(rows: Row[], sort?: DataGridSort | null) => (sort ? rows.toSorted((a, b) => compare(a[sort.key as keyof Row], b[sort.key as keyof Row]) * (sort.down ? -1 : 1)) : rows);
const LEAST = 64;

/** Rows to sort, find, pick and edit, with the arrow keys from cell to cell. */
// shortcut: it draws every row, so show some hundred at a time and page through more
export function DataGrid<Row extends object>({ columns, rows, rowKey, sort, defaultSort = null, onSortChange, selectable, onSelectionChange, onEdit, toolbar = true, empty = "No rows found", label = "Data", variant = "default", size, color, className }: DataGridProps<Row>) {
  const reduce = useReducedMotion();
  const grid = useRef<HTMLDivElement>(null);
  const [ownSort, setOwnSort] = useState(defaultSort);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState<string[]>([]);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [picked, setPicked] = useState<string[]>([]);
  const [at, setAt] = useState({ row: "", column: "" });
  const [editing, setEditing] = useState<{ row: string; column: string; text: string } | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const order = sort === undefined ? ownSort : sort;
  const cards = variant === "cards";
  const keyOf = (row: Row) => String(row[rowKey]);
  const shownColumns = columns.filter(({ key }) => !hidden.includes(key));
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = words.length ? rows.filter((row) => { const text = shownColumns.map(({ key }) => String(row[key] ?? "")).join(" ").toLowerCase(); return words.every((word) => text.includes(word)); }) : rows;
  const shown = sortRows(found, order);
  const keys = shown.map(keyOf);
  const chosen = picked.filter((key) => rows.some((row) => keyOf(row) === key)); // forgets rows that are gone
  const chosenHere = chosen.filter((key) => keys.includes(key));
  // the one cell the Tab key stops at
  const stop = { row: keys.includes(at.row) ? at.row : keys[0], column: shownColumns.some(({ key }) => key === at.column) ? at.column : shownColumns[0]?.key };
  const template = [selectable && "calc(var(--spacing)*11)", ...shownColumns.map(({ key, width }) => (widths[key] ?? width ? `${widths[key] ?? width}px` : "minmax(calc(var(--spacing)*28),1fr)"))].filter(Boolean).join(" ");
  const cell = (row: string, column: string) => grid.current?.querySelector<HTMLElement>(`[data-cell="${CSS.escape(`${row}|${column}`)}"]`);
  const go = (row: string, column: string) => {
    setAt({ row, column });
    cell(row, column)?.focus();
  };
  const pick = (next: string[]) => {
    setPicked(next);
    onSelectionChange?.(next);
  };
  const sortBy = (key: string) => {
    const next = order?.key !== key ? { key, down: false } : order.down ? null : { key, down: true };
    setOwnSort(next);
    onSortChange?.(next);
  };
  const edit = (row: Row, column: DataGridColumn<Row>, text = String(row[column.key] ?? "")) => column.editable && onEdit && setEditing({ row: keyOf(row), column: column.key, text });
  const save = (row: Row, column: DataGridColumn<Row>, back: boolean) => {
    if (!editing) return;
    const before = row[column.key];
    const value = typeof before === "number" ? Number(editing.text.replace(",", ".")) : editing.text;
    if (value !== before && !Number.isNaN(value) && (typeof before !== "number" || editing.text.trim())) onEdit?.(keyOf(row), column.key, value);
    setEditing(null);
    if (back) requestAnimationFrame(() => cell(keyOf(row), column.key)?.focus());
  };
  const line = "grid min-w-full items-stretch";
  const pad = "flex min-w-0 items-center px-3";

  return (
    <div style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col text-sm", !cards && [boxOf(variant), "overflow-hidden"], className)}>
      {toolbar && (
        <div className={cn("flex shrink-0 items-center gap-2", cards ? "pb-2" : "border-b border-border p-2")}>
          <label className={cn(fieldBox, "flex max-w-64 items-center gap-2 focus-within:ring-2 focus-within:ring-ring")}><Search aria-hidden className="size-4 shrink-0 text-muted-foreground" /><input type="search" aria-label="Find rows" placeholder="Find" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full min-w-0 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden" /></label>
          <span role="status" className="ml-auto whitespace-nowrap text-muted-foreground tabular-nums">{chosen.length > 0 ? `${chosen.length} picked` : `${shown.length} ${shown.length === 1 ? "row" : "rows"}`}</span>
          <AppMenu aria-label="Columns" title="Columns" look={menuLook(variant)} color={color} size={size} className={iconButton} items={columns.map(({ key, label: text }) => ({ label: text, checked: !hidden.includes(key), disabled: !hidden.includes(key) && shownColumns.length === 1, onSelect: () => setHidden(hidden.includes(key) ? hidden.filter((one) => one !== key) : [...hidden, key]) }))}><Columns3 /></AppMenu>
        </div>
      )}
      <div className={cn("min-h-0 flex-1 overflow-auto", thinScroll)}>
        <div ref={grid} role="grid" aria-label={label} aria-rowcount={shown.length + 1} aria-multiselectable={selectable || undefined} className="relative w-max min-w-full">
          <div role="row" style={{ gridTemplateColumns: template }} className={cn(line, "sticky top-0 z-20 h-10 text-xs font-medium text-muted-foreground", variant === "glass" ? "bg-card/80 backdrop-blur-md" : cards ? "bg-background" : "bg-card", !cards && "border-b border-border")}>
            {selectable && <span role="columnheader" className={cn(pad, "justify-center px-0")}><AnimatedCheckbox aria-label="Pick every row" checked={chosenHere.length === 0 ? false : chosenHere.length === keys.length ? true : "indeterminate"} onCheckedChange={(on) => pick(on === true ? [...new Set([...chosen, ...keys])] : chosen.filter((key) => !keys.includes(key)))} /></span>}
            {shownColumns.map(({ key, label: text, align }) => {
              const on = order?.key === key;
              return (
                <span key={key} role="columnheader" aria-sort={on ? (order.down ? "descending" : "ascending") : "none"} data-head={key} className="group/head relative flex min-w-0 items-center">
                  <button type="button" onClick={() => sortBy(key)} className={cn("flex h-full w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-3 transition-colors hover:text-foreground", align === "right" && "flex-row-reverse", on && "text-foreground", focusRing, "focus-visible:ring-inset")}>
                    <span className="truncate">{text}</span>
                    <motion.span aria-hidden initial={false} animate={{ rotate: on && order.down ? 180 : 0, opacity: on ? 1 : 0, scale: on ? 1 : 0.5 }} transition={reduce ? still : spring} className="flex shrink-0"><ArrowUp className="size-3.5" /></motion.span>
                  </button>
                  <span
                    role="separator"
                    aria-orientation="vertical"
                    aria-label={`Width of ${text}`}
                    onPointerDown={(e) => {
                      if (e.button) return;
                      e.preventDefault();
                      const from = e.currentTarget.parentElement!.offsetWidth;
                      const before = widths;
                      follow(e, (dx) => setWidths({ ...before, [key]: Math.max(LEAST, from + dx) }), (kept) => !kept && setWidths(before));
                    }}
                    onDoubleClick={() => setWidths(Object.fromEntries(Object.entries(widths).filter(([one]) => one !== key)))}
                    className="absolute inset-y-0 -right-1.5 z-10 flex w-3 cursor-col-resize touch-none justify-center py-2.5 after:w-0.5 after:rounded-full after:bg-foreground/12 after:transition-colors hover:after:bg-(--tint,var(--foreground))"
                  />
                </span>
              );
            })}
          </div>
          <div role="rowgroup" onPointerLeave={() => setNear(null)} className={cn("relative", cards && "space-y-1.5 pt-1.5")}>
            {variant === "gooey" && <Glide on={near ?? (at.row || null)} axis="y" gooey={!reduce} watch={keys.join()} className="inset-x-1.5 rounded-xl bg-[color-mix(in_oklab,var(--tint,var(--foreground))_18%,var(--card))]" />}
            <AnimatePresence initial={false}>
              {shown.map((row, i) => {
                const key = keys[i];
                const on = chosen.includes(key);
                return (
                  <motion.div
                    key={key}
                    role="row"
                    aria-rowindex={i + 2}
                    aria-selected={selectable ? on : undefined}
                    data-glide={key}
                    layout={reduce ? false : "position"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }}
                    transition={reduce ? still : { ...spring, stiffness: 300, delay: Math.min(i, 12) * 0.012 }}
                    onPointerEnter={() => setNear(key)}
                    style={{ gridTemplateColumns: template }}
                    className={cn(line, "relative min-h-10 transition-colors", cards ? [card, "rounded-xl"] : "border-b border-border/60 last:border-b-0", variant === "striped" && i % 2 === 1 && "bg-foreground/4", variant === "gooey" ? "border-transparent" : !on && "hover:bg-foreground/5", on && "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_12%,transparent)]", on && cards && "border-(--tint,var(--foreground))")}
                  >
                    {selectable && <span role="gridcell" className={cn(pad, "justify-center px-0")}><AnimatedCheckbox aria-label={`Pick ${String(row[shownColumns[0].key] ?? key)}`} checked={on} onCheckedChange={(next) => pick(next === true ? [...chosen, key] : chosen.filter((one) => one !== key))} /></span>}
                    {shownColumns.map((column, c) => {
                      const typing = editing?.row === key && editing.column === column.key;
                      const can = column.editable && !!onEdit;
                      return (
                        <span
                          key={column.key}
                          role="gridcell"
                          data-cell={`${key}|${column.key}`}
                          aria-readonly={!can || undefined}
                          tabIndex={typing ? undefined : stop.row === key && stop.column === column.key ? 0 : -1}
                          onFocus={(e) => e.target === e.currentTarget && setAt({ row: key, column: column.key })}
                          onDoubleClick={() => edit(row, column)}
                          onKeyDown={(e) => {
                            if (e.target !== e.currentTarget || e.altKey) return;
                            const to = { ArrowUp: [i - 1, c], ArrowDown: [i + 1, c], ArrowLeft: [i, c - 1], ArrowRight: [i, c + 1], Home: [i, 0], End: [i, shownColumns.length - 1] }[e.key];
                            if (to) {
                              e.preventDefault();
                              if (keys[to[0]] !== undefined && shownColumns[to[1]]) go(keys[to[0]], shownColumns[to[1]].key);
                            } else if (e.key === " " && selectable) {
                              e.preventDefault();
                              pick(on ? chosen.filter((one) => one !== key) : [...chosen, key]);
                            } else if (e.key === "Enter" || e.key === "F2") {
                              e.preventDefault();
                              edit(row, column);
                            } else if (can && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
                              e.preventDefault();
                              edit(row, column, e.key);
                            }
                          }}
                          className={cn(pad, "relative rounded-md py-2 outline-none focus:ring-2 focus:ring-(--tint,var(--ring)) focus:ring-inset", column.align === "right" && "justify-end text-right tabular-nums", can && "cursor-text")}
                        >
                          {typing ? (
                            <input
                              autoFocus
                              aria-label={column.label}
                              inputMode={typeof row[column.key] === "number" ? "decimal" : undefined}
                              value={editing.text}
                              onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                              onBlur={() => save(row, column, false)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") save(row, column, true);
                                if (e.key !== "Escape") return;
                                e.stopPropagation();
                                setEditing(null);
                                requestAnimationFrame(() => cell(key, column.key)?.focus());
                              }}
                              className={cn("absolute inset-0.5 rounded-md bg-background px-2.5 ring-2 ring-(--tint,var(--ring)) outline-none", column.align === "right" && "text-right")}
                            />
                          ) : (
                            <span className="min-w-0 truncate">{column.render ? column.render(row) : String(row[column.key] ?? "")}</span>
                          )}
                        </span>
                      );
                    })}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
        {!shown.length && <p className="py-10 text-center text-muted-foreground">{empty}</p>}
      </div>
    </div>
  );
}
