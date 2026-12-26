"use client";

import { motion } from "motion/react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, focusRing, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";
import { calculator, columnName, refOf, shiftFormula, type Cells, type CellValue } from "./formula";

export { calculator, type Cells } from "./formula";

/**
 * default: lines around every cell.
 * minimal: only lines between rows.
 * dark: dark in every theme.
 * gooey: the selection flows from cell to cell.
 * glass: a see-through card.
 */
export type SpreadsheetVariant = "default" | "minimal" | "dark" | "gooey" | "glass";

export type SpreadsheetProps = {
  value?: Cells;
  /** What is typed into the cells, such as { A1: "Rent", B1: "=SUM(B2:B4)" }. */
  defaultValue?: Cells;
  /** Something was typed, pasted or deleted. */
  onValueChange?: (cells: Cells) => void;
  /** How many columns there are, up to 702. */
  columns?: number;
  /** How many rows there are. */
  rows?: number;
  /** Writes a number in a cell, such as (value, cell) => `$${value}`. */
  format?: (value: number, cell: string) => string;
  /** Shows the line on top where the formula of a cell can be read and changed. */
  formulaBar?: boolean;
  /** Can only be read and copied. */
  readOnly?: boolean;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the cells and letters are. */
  size?: Size;
  variant?: SpreadsheetVariant;
  /** Any CSS color for the selection. */
  color?: string;
  className?: string;
};

const dark = { "--card": "#16181D", "--card-foreground": "#E8EAED", "--foreground": "#E8EAED", "--background": "#0E1014", "--muted-foreground": "#9AA0AA", "--border": "rgb(255 255 255 / .13)" } as React.CSSProperties;
const plain = (value: number) => new Intl.NumberFormat("en", { maximumFractionDigits: 4 }).format(value);
type Spot = { column: number; row: number };

/** A small sheet with formulas. Type to fill a cell, = to calculate. It knows + - * / ^ & and SUM, AVERAGE, MIN, MAX, COUNT, ROUND, ABS and IF. */
// shortcut: it draws every cell, so keep it to some thousand and page or split what is larger
export function Spreadsheet({ value, defaultValue = {}, onValueChange, columns = 8, rows = 12, format = plain, formulaBar = true, readOnly = false, label = "Sheet", variant = "default", size = "md", color, className }: SpreadsheetProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const grid = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [from, setFrom] = useState<Spot>({ column: 0, row: 0 });
  const [to, setTo] = useState<Spot>({ column: 0, row: 0 });
  const [typing, setTyping] = useState<{ text: string; bar: boolean } | null>(null);
  const [copied, setCopied] = useState<{ text: string; at: Spot } | null>(null);
  const cells = value ?? own;
  const read = useMemo(() => calculator(cells), [cells]);
  const [width, height, side] = [96 * scaleOf[size], 32 * scaleOf[size], 40 * scaleOf[size]];
  const at = refOf(from.column, from.row);
  const [left, right, top, bottom] = [Math.min(from.column, to.column), Math.max(from.column, to.column), Math.min(from.row, to.row), Math.max(from.row, to.row)];
  const many = left !== right || top !== bottom;
  const inside: string[] = [];
  for (let row = top; row <= bottom; row++) for (let column = left; column <= right; column++) inside.push(refOf(column, row));
  const amounts = inside.map(read).filter((one): one is number => typeof one === "number");
  const move = reduce ? still : { ...spring, stiffness: 520, damping: 36 };
  const gooey = variant === "gooey";
  const clamp = (spot: Spot): Spot => ({ column: Math.min(columns - 1, Math.max(0, spot.column)), row: Math.min(rows - 1, Math.max(0, spot.row)) });

  const write = (next: Record<string, string>) => {
    if (readOnly) return;
    const all = Object.fromEntries(Object.entries({ ...cells, ...next }).filter(([, text]) => text !== ""));
    setOwn(all);
    onValueChange?.(all);
  };
  const go = (spot: Spot, stretch = false) => {
    const next = clamp(spot);
    if (!stretch) setFrom(next);
    setTo(next);
    grid.current?.querySelector(`[data-cell="${refOf(next.column, next.row)}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const begin = (text = cells[at] ?? "", bar = false) => !readOnly && setTyping({ text, bar });
  const keep = (step?: Spot) => {
    if (typing && typing.text !== (cells[at] ?? "")) write({ [at]: typing.text });
    setTyping(null);
    if (!step) return;
    go({ column: from.column + step.column, row: from.row + step.row });
    grid.current?.focus();
  };
  const field = {
    value: typing?.text ?? "",
    onKeyDown: (e: React.KeyboardEvent) => {
      e.stopPropagation();
      if (e.nativeEvent.isComposing) return;
      if (e.key === "Enter") keep({ column: 0, row: e.shiftKey ? -1 : 1 });
      else if (e.key === "Tab") { e.preventDefault(); keep({ column: e.shiftKey ? -1 : 1, row: 0 }); }
      else if (e.key === "Escape") { setTyping(null); grid.current?.focus(); }
    },
  };
  const table = () => Array.from({ length: bottom - top + 1 }, (_, r) => Array.from({ length: right - left + 1 }, (__, c) => cells[refOf(left + c, top + r)] ?? "").join("\t")).join("\n");
  const copy = (e: React.ClipboardEvent, cut: boolean) => {
    if (typing) return;
    e.preventDefault();
    const text = table();
    e.clipboardData.setData("text/plain", text);
    // cut formulas keep pointing at what they pointed at
    setCopied(cut ? null : { text, at: { column: left, row: top } });
    if (cut) write(Object.fromEntries(inside.map((one) => [one, ""])));
  };
  const paste = (e: React.ClipboardEvent) => {
    if (typing || readOnly) return;
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain").replace(/\r/g, "").replace(/\n$/, "");
    const lines = text.split("\n").map((line) => line.split("\t"));
    const same = copied?.text === text ? copied.at : null;
    const next: Cells = {};
    lines.forEach((line, r) => line.forEach((part, c) => {
      if (left + c < columns && top + r < rows) next[refOf(left + c, top + r)] = same ? shiftFormula(part, left - same.column, top - same.row) : part;
    }));
    write(next);
    setFrom({ column: left, row: top });
    setTo(clamp({ column: left + Math.max(...lines.map((line) => line.length)) - 1, row: top + lines.length - 1 }));
  };
  const show = (one: CellValue, cell: string) => (typeof one === "number" ? format(one, cell) : one);
  const mark = "bg-[color-mix(in_oklab,var(--tint,#2563EB)_16%,transparent)]";
  const head = "sticky z-10 flex items-center justify-center bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))] text-xs text-muted-foreground transition-colors select-none";
  const lit = "bg-[color-mix(in_oklab,var(--tint,#2563EB)_20%,var(--card))] font-semibold text-foreground";
  const line = variant === "minimal" ? "border-b border-border/60" : "border-r border-b border-border";
  const box = { x: side + left * width, y: height + top * height, width: (right - left + 1) * width, height: (bottom - top + 1) * height };

  return (
    <div style={{ ...(variant === "dark" && dark), ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col overflow-hidden text-sm", boxOf(variant), className)}>
      {formulaBar && (
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-2.5">
          <span aria-hidden className="w-14 shrink-0 rounded-md bg-foreground/6 text-center font-mono text-xs leading-6">{at}</span>
          <span aria-hidden className="font-serif text-muted-foreground italic">fx</span>
          <input aria-label={`Formula of ${at}`} readOnly={readOnly} {...field} value={typing?.text ?? cells[at] ?? ""} onFocus={() => begin(cells[at] ?? "", true)} onChange={(e) => setTyping({ text: e.target.value, bar: true })} onBlur={() => keep()} className="h-full min-w-0 flex-1 bg-transparent font-mono text-xs outline-none max-sm:text-base" />
        </div>
      )}
      <div
        ref={grid}
        role="grid"
        aria-label={label}
        aria-rowcount={rows + 1}
        aria-colcount={columns + 1}
        aria-readonly={readOnly || undefined}
        aria-multiselectable
        aria-activedescendant={`${id}${at}`}
        tabIndex={0}
        onCopy={(e) => copy(e, false)}
        onCut={(e) => copy(e, true)}
        onPaste={paste}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const control = e.ctrlKey || e.metaKey;
          const spot = e.shiftKey ? to : from;
          const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (step) go({ column: control ? step[0] * columns + spot.column : spot.column + step[0], row: control ? step[1] * rows + spot.row : spot.row + step[1] }, e.shiftKey);
          else if (e.key === "Home") go({ column: 0, row: control ? 0 : spot.row }, e.shiftKey);
          else if (e.key === "End") go({ column: columns - 1, row: control ? rows - 1 : spot.row }, e.shiftKey);
          else if (control && e.key.toLowerCase() === "a") { setFrom({ column: 0, row: 0 }); setTo({ column: columns - 1, row: rows - 1 }); }
          else if (e.key === "Enter" || e.key === "F2") begin();
          else if (e.key === "Delete" || e.key === "Backspace") write(Object.fromEntries(inside.map((one) => [one, ""])));
          else if (e.key.length === 1 && !control && !e.altKey) begin(e.key);
          else return;
          e.preventDefault();
        }}
        className={cn("group/sheet relative min-h-0 flex-1 overflow-auto outline-none", focusRing, "focus-visible:ring-inset", thinScroll)}
      >
        <div style={{ width: side + columns * width, height: (rows + 1) * height }} className="relative">
          <span aria-hidden className="pointer-events-none absolute inset-0" style={gooey && !reduce ? { filter: `url(#${id}goo)` } : undefined}>
            {gooey && !reduce && <Goo id={`${id}goo`} blur={5} />}
            <motion.span initial={false} animate={box} transition={gooey && !reduce ? { type: "spring", stiffness: 420, damping: 26 } : move} className={cn("absolute top-0 left-0", gooey ? "rounded-lg bg-[color-mix(in_oklab,var(--tint,#2563EB)_24%,var(--card))]" : mark)} />
            {gooey && !reduce && <motion.span animate={{ x: box.x + box.width / 2 - 10, y: box.y + box.height / 2 - 10 }} initial={false} transition={{ type: "spring", stiffness: 130, damping: 16 }} className="absolute top-0 left-0 size-5 rounded-full bg-[color-mix(in_oklab,var(--tint,#2563EB)_24%,var(--card))]" />}
          </span>
          <div role="row" className="sticky top-0 z-20 flex" style={{ height }}>
            <span role="columnheader" aria-label="Rows" style={{ width: side }} className={cn(head, "left-0 z-30", line)} />
            {Array.from({ length: columns }, (_, c) => <button key={c} type="button" tabIndex={-1} role="columnheader" onClick={(e) => { setFrom({ column: c, row: 0 }); setTo({ column: c, row: rows - 1 }); (e.currentTarget.closest("[role=grid]") as HTMLElement).focus(); }} style={{ width }} className={cn(head, "static cursor-pointer", line, c >= left && c <= right && lit)}>{columnName(c)}</button>)}
          </div>
          {Array.from({ length: rows }, (_, r) => (
            <div key={r} role="row" className="flex" style={{ height }}>
              <button type="button" tabIndex={-1} role="rowheader" onClick={(e) => { setFrom({ column: 0, row: r }); setTo({ column: columns - 1, row: r }); (e.currentTarget.closest("[role=grid]") as HTMLElement).focus(); }} style={{ width: side }} className={cn(head, "left-0 shrink-0 cursor-pointer", line, r >= top && r <= bottom && lit)}>{r + 1}</button>
              {Array.from({ length: columns }, (__, c) => {
                const cell = refOf(c, r);
                const here = c === from.column && r === from.row;
                const result = read(cell);
                const wrong = typeof result === "string" && result.startsWith("#") && (cells[cell] ?? "").startsWith("=");
                return (
                  <span
                    key={c}
                    id={`${id}${cell}`}
                    role="gridcell"
                    data-cell={cell}
                    aria-selected={c >= left && c <= right && r >= top && r <= bottom}
                    onPointerDown={(e) => {
                      if (e.button || (here && typing)) return;
                      // what was typed belongs to the cell it was typed in, not to this one
                      if (typing) keep();
                      if (e.shiftKey) setTo({ column: c, row: r });
                      else go({ column: c, row: r });
                    }}
                    onPointerEnter={(e) => e.buttons === 1 && e.pointerType === "mouse" && !typing && setTo({ column: c, row: r })}
                    onDoubleClick={() => begin()}
                    style={{ width }}
                    className={cn("relative flex shrink-0 cursor-cell scroll-mt-12 scroll-ml-12 items-center px-2 select-none", line, typeof result === "number" && "justify-end tabular-nums", wrong && "text-red-600 dark:text-red-400")}
                  >
                    {here && typing && !typing.bar ? <input autoFocus aria-label={cell} {...field} onChange={(e) => setTyping({ text: e.target.value, bar: false })} onBlur={() => keep()} className="absolute inset-0 z-10 bg-card px-2 outline-none max-sm:text-base" /> : <span className="truncate">{show(result, cell)}</span>}
                  </span>
                );
              })}
            </div>
          ))}
          <motion.span aria-hidden initial={false} animate={box} transition={move} className={cn("pointer-events-none absolute top-0 left-0 z-10 border-2 border-(--tint,#2563EB)", gooey ? "rounded-lg opacity-0 group-focus/sheet:opacity-100" : "rounded-[3px]")} />
        </div>
      </div>
      <div role="status" className="flex h-8 shrink-0 items-center justify-end gap-4 border-t border-border px-3 text-xs text-muted-foreground tabular-nums">
        <span className="mr-auto">{many ? `${refOf(left, top)}:${refOf(right, bottom)}` : at}</span>
        {many && amounts.length > 0 && <><span>Average {plain(amounts.reduce((a, b) => a + b, 0) / amounts.length)}</span><span>Sum {plain(amounts.reduce((a, b) => a + b, 0))}</span></>}
      </div>
    </div>
  );
}
