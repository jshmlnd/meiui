"use client";

import { ChevronRight, Folder, FolderOpen } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { FileIcon } from "@/registry/mei/file-icon/file-icon";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: folders unfold and the mark stretches over to the next row.
 * lines: lines draw themselves from a folder to what is in it.
 * cascade: rows tumble down one after the other.
 * gooey: a liquid mark that leaves a drop behind.
 */
export type FileTreeVariant = "default" | "lines" | "cascade" | "gooey";
export type FileTreeStatus = "added" | "modified" | "deleted";
export type FileTreeNode = {
  /** Differs for every node, such as its path. */
  id: string;
  name: string;
  /** Makes it a folder, also when empty. */
  children?: FileTreeNode[];
  /** Instead of the one for its file type. */
  icon?: React.ReactNode;
  /** Colors the name and shows its letter: A, M or D. */
  status?: FileTreeStatus;
};

export type FileTreeProps = {
  nodes: FileTreeNode[];
  /** What the tree holds, read by screen readers. */
  label?: string;
  /** The selected node's id. */
  value?: string;
  defaultValue?: string;
  /** Gets the node that was clicked, or chosen with Enter. */
  onValueChange?: (id: string, node: FileTreeNode) => void;
  /** Ids of the folders that start open. */
  defaultOpen?: string[];
  /** How big the rows and icons are. */
  size?: Size;
  variant?: FileTreeVariant;
  /** Any CSS color for the selected row. Its text turns black or white to suit. */
  color?: string;
  className?: string;
};
type Row = { node: FileTreeNode; parent?: string; level: number; place: number; of: number };

const ROW = 30;
const STEP = 16;
const spring = { type: "spring" as const, stiffness: 420, damping: 34 };
const still = { duration: 0 };
const statuses = { added: ["A", "text-emerald-600 dark:text-emerald-400"], modified: ["M", "text-amber-600 dark:text-amber-400"], deleted: ["D", "text-destructive line-through"] };

/** Files and folders to look through. Arrow keys move and open, and typing jumps to a name. */
export function FileTree({ nodes, label = "Files", value, defaultValue, onValueChange, defaultOpen = [], variant = "default", size = "md", color, className }: FileTreeProps) {
  const scale = scaleOf[size];
  const reduce = useReducedMotion();
  const tree = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [open, setOpen] = useState(() => new Set(defaultOpen));
  const [focus, setFocus] = useState<string>();
  const current = value ?? own;

  const rows: Row[] = [];
  const walk = (list: FileTreeNode[], level: number, parent?: string) =>
    list.forEach((node, i) => {
      rows.push({ node, parent, level, place: i + 1, of: list.length });
      if (node.children && open.has(node.id)) walk(node.children, level + 1, node.id);
    });
  walk(nodes, 1);
  const shown = (id?: string) => rows.some((row) => row.node.id === id);
  // one row takes the Tab key
  const stop = shown(focus) ? focus : shown(current) ? current : rows[0]?.node.id;

  const toggle = (id: string, to = !open.has(id)) => {
    const next = new Set(open);
    if (to) next.add(id);
    else next.delete(id);
    setOpen(next);
  };
  const choose = (node: FileTreeNode) => {
    if (node.children) toggle(node.id);
    setOwn(node.id);
    onValueChange?.(node.id, node);
  };
  const go = (id?: string) => [...tree.current!.querySelectorAll<HTMLElement>("[role=treeitem]")].find((el) => el.dataset.glide === id)?.focus();

  const keys = (e: React.KeyboardEvent) => {
    const at = rows.findIndex((row) => row.node.id === stop);
    if (at < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    const { node, parent } = rows[at];
    const isOpen = open.has(node.id);
    const next = rows[at + 1];
    if (e.key === "ArrowDown") go(next?.node.id);
    else if (e.key === "ArrowUp") go(rows[at - 1]?.node.id);
    else if (e.key === "Home") go(rows[0].node.id);
    else if (e.key === "End") go(rows[rows.length - 1].node.id);
    else if (e.key === "ArrowRight" && node.children) {
      if (!isOpen) toggle(node.id, true);
      else if (next?.parent === node.id) go(next.node.id);
    } else if (e.key === "ArrowLeft") {
      if (node.children && isOpen) toggle(node.id, false);
      else go(parent);
    } else if (e.key === "Enter" || e.key === " ") choose(node);
    else if (e.key.length === 1) {
      const from = [...rows.slice(at + 1), ...rows.slice(0, at)];
      go(from.find((row) => row.node.name.toLowerCase().startsWith(e.key.toLowerCase()))?.node.id);
    } else return;
    e.preventDefault();
  };

  return (
    <div ref={tree} role="tree" aria-label={label} onKeyDown={keys} style={{ ...tint(color), ...sized(size) }} className={cn("relative w-full text-sm", className)}>
      <Glide on={shown(current) ? current : null} axis="y" gooey={variant === "gooey" && !reduce} watch={rows.map((row) => row.node.id).join("\n")} className="rounded-lg" />
      <AnimatePresence initial={false}>
        {rows.map(({ node, parent, level, place, of }) => {
          const folder = !!node.children;
          const isOpen = folder && open.has(node.id);
          const on = node.id === current;
          const [letter, ink] = node.status ? statuses[node.status] : [];
          const cascade = variant === "cascade" && !reduce;
          return (
            <motion.div
              key={node.id}
              role="treeitem"
              data-glide={node.id}
              aria-level={level}
              aria-posinset={place}
              aria-setsize={of}
              aria-selected={on}
              aria-expanded={folder ? isOpen : undefined}
              aria-label={node.status ? `${node.name}, ${node.status}` : node.name}
              tabIndex={node.id === stop ? 0 : -1}
              onFocus={() => setFocus(node.id)}
              onClick={(e) => {
                e.currentTarget.focus();
                choose(node);
              }}
              initial={{ height: 0, opacity: 0, ...(cascade && { rotateX: -80 }) }}
              animate={{ height: ROW * scale, opacity: 1, rotateX: 0 }}
              exit={{ height: 0, opacity: 0, transition: reduce ? still : { duration: 0.16 } }}
              transition={reduce ? still : { ...spring, ...(cascade && { rotateX: { type: "spring", stiffness: 260, damping: 16, delay: place * 0.045 }, opacity: { delay: place * 0.045 } }) }}
              style={{ paddingLeft: (8 + (level - 1) * STEP) * scale, transformOrigin: "50% 0%", transformPerspective: 500 }}
              className={cn("group/row relative flex w-full cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg pr-2.5 whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", on ? [litInk, litFill, "in-data-glided:bg-transparent"] : "text-foreground hover:bg-foreground/5")}
            >
              {variant === "lines" && Array.from({ length: level - 1 }, (_, depth) => {
                const last = depth === level - 2;
                return (
                  <span key={depth} aria-hidden className="absolute inset-y-0 text-muted-foreground/45" style={{ left: (16 + depth * STEP) * scale }}>
                    <motion.span initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...spring, delay: place * 0.03 }} className={cn("absolute top-0 w-px origin-top bg-current", last && place === of ? "h-1/2" : "h-full")} />
                    {last && <motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ ...spring, delay: 0.08 + place * 0.03 }} className="absolute top-1/2 h-px w-2 origin-left bg-current" />}
                  </span>
                );
              })}
              <motion.span aria-hidden initial={false} animate={{ rotate: isOpen ? 90 : 0 }} transition={reduce ? still : spring} className={cn("relative flex w-4 shrink-0 justify-center opacity-60 [&_svg]:size-3.5", !folder && "invisible", variant === "lines" && !folder && parent && "w-1.5")}>
                <ChevronRight />
              </motion.span>
              <span aria-hidden className="relative flex shrink-0 [&_svg]:size-4">
                {node.icon ?? (folder ? (
                  <motion.span key={String(isOpen)} initial={reduce ? false : { scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 16 }} className="flex opacity-80">
                    {isOpen ? <FolderOpen /> : <Folder />}
                  </motion.span>
                ) : <FileIcon name={node.name} className={cn(on && color && "stroke-current")} />)}
              </span>
              <span className={cn("relative truncate", !on && ink)}>{node.name}</span>
              {letter && <span aria-hidden className={cn("relative ml-auto pl-2 text-xs font-semibold no-underline", !on && ink, "no-underline")}>{letter}</span>}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
