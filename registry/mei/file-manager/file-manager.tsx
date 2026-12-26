"use client";

import { ChevronRight, Columns3, Folder, FolderInput, Home, LayoutGrid, List, MoreHorizontal, Pencil, Search, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { bouncy, boxOf, card, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { AppMenu } from "@/registry/mei/app-menu/app-menu";
import { fieldBox, menuLook, Segments } from "@/registry/mei/fields/fields";
import { formatBytes } from "@/registry/mei/file-dropzone/file-utils";
import { FileIcon } from "@/registry/mei/file-icon/file-icon";
import { follow } from "@/registry/mei/follow/follow";
import type { MenuItem } from "@/registry/mei/menu-panel/menu-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: files on a plain card.
 * cards: every file is a card of its own.
 * compact: less room around everything.
 * gooey: files that bounce into place, with liquid menus.
 * glass: a see-through card.
 */
export type FileManagerVariant = "default" | "cards" | "compact" | "gooey" | "glass";
export type FileManagerView = "grid" | "list" | "columns";
export type ManagedFile = {
  id: string;
  name: string;
  /** Something that holds others. */
  folder?: boolean;
  /** The id of the folder it is in. Without one it is at the top. */
  parent?: string;
  /** In bytes. */
  size?: number;
  /** When it was changed, in your own words. */
  changed?: string;
  /** A small picture of it. */
  src?: string;
};

export type FileManagerProps = {
  /** Every file and folder, however deep. */
  files: ManagedFile[];
  view?: FileManagerView;
  /** How they are shown. Files travel to their new places when it changes. */
  defaultView?: FileManagerView;
  onViewChange?: (view: FileManagerView) => void;
  /** The id of the folder it starts in. */
  defaultFolder?: string;
  /** Another folder was opened. undefined is the top. */
  onFolderChange?: (id?: string) => void;
  /** A file was opened with a double press or Enter. */
  onOpen?: (file: ManagedFile) => void;
  /** Lets people change names. */
  onRename?: (id: string, name: string) => void;
  /** Lets people pull files into folders, or move them with the menu. */
  onMove?: (ids: string[], folder?: string) => void;
  /** Lets people delete. Ask first, if it can't be brought back. */
  onDelete?: (ids: string[]) => void;
  /** What the top is called. */
  label?: string;
  /** How big the files and letters are. */
  size?: Size;
  variant?: FileManagerVariant;
  /** Any CSS color for the picked files. */
  color?: string;
  className?: string;
};

/** The folders above one, from the top down, with itself at the end. Folders inside each other don't trap it. */
export function wayTo(files: ManagedFile[], id?: string) {
  const way: ManagedFile[] = [];
  for (let one = files.find((file) => file.id === id); one && !way.includes(one); one = files.find((file) => file.id === one!.parent)) way.unshift(one);
  return way;
}
/** Whether files can go into a folder: not into themselves, into what is inside them, or where they already are. */
export const canMove = (files: ManagedFile[], ids: string[], folder?: string) => !wayTo(files, folder).some(({ id }) => ids.includes(id)) && ids.some((id) => files.find((file) => file.id === id)?.parent !== folder);

/** Files and folders to open, find, rename and move, as a grid, a list or columns. */
export function FileManager({ files, view, defaultView = "grid", onViewChange, defaultFolder, onFolderChange, onOpen, onRename, onMove, onDelete, label = "Files", variant = "default", size, color, className }: FileManagerProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [ownView, setOwnView] = useState(defaultView);
  const [folder, setFolder] = useState(defaultFolder);
  const [picked, setPicked] = useState<string[]>([]);
  const [last, setLast] = useState<string>();
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [query, setQuery] = useState("");
  const [carried, setCarried] = useState<{ ids: string[]; x: number; y: number; over: string | null } | null>(null);
  const look = view ?? ownView;
  const columns = look === "columns";
  const grid = look === "grid";
  const compact = variant === "compact";
  const move = reduce ? still : variant === "gooey" ? bouncy : { ...spring, stiffness: 320 };
  const way = wayTo(files, folder);
  const sorted = (list: ManagedFile[]) => list.toSorted((a, b) => Number(!!b.folder) - Number(!!a.folder) || a.name.localeCompare(b.name, "en", { numeric: true }));
  const inside = (parent?: string) => sorted(files.filter((file) => file.parent === parent));
  const wanted = query.trim().toLowerCase();
  const shown = wanted ? sorted(files.filter(({ name }) => name.toLowerCase().includes(wanted))) : inside(folder);
  const chosen = picked.filter((one) => files.some((file) => file.id === one));

  const go = (next?: string) => {
    setFolder(next);
    setQuery("");
    setPicked([]);
    onFolderChange?.(next);
  };
  const open = (file: ManagedFile) => (file.folder ? go(file.id) : onOpen?.(file));
  const pick = (file: ManagedFile, e: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }, list: ManagedFile[]) => {
    if (e.shiftKey && last && list.some((one) => one.id === last)) {
      const [a, b] = [list.findIndex((one) => one.id === last), list.indexOf(file)].toSorted((x, y) => x - y);
      return setPicked(list.slice(a, b + 1).map((one) => one.id));
    }
    setLast(file.id);
    setPicked(e.ctrlKey || e.metaKey ? (chosen.includes(file.id) ? chosen.filter((one) => one !== file.id) : [...chosen, file.id]) : [file.id]);
  };
  const rename = (save: boolean) => {
    if (!renaming) return;
    const name = renaming.name.trim();
    if (save && name && name !== files.find((file) => file.id === renaming.id)?.name) onRename?.(renaming.id, name);
    setRenaming(null);
  };
  const send = (ids: string[], to?: string) => {
    if (!canMove(files, ids, to)) return;
    onMove?.(ids, to);
    setPicked([]);
  };
  const carry = (e: React.PointerEvent, file: ManagedFile) => {
    // on a touch screen a pull scrolls, so files move with the menu there
    if (!onMove || e.button || e.pointerType !== "mouse" || renaming) return;
    const ids = chosen.includes(file.id) ? chosen : [file.id];
    let over: string | null = null;
    follow(
      e,
      (_, __, now) => {
        const target = document.elementFromPoint(now.clientX, now.clientY)?.closest<HTMLElement>("[data-into]")?.dataset.into ?? null;
        over = target !== null && canMove(files, ids, target || undefined) ? target : null;
        setCarried({ ids, x: now.clientX, y: now.clientY, over });
      },
      (kept) => {
        setCarried(null);
        if (kept && over !== null) send(ids, over || undefined);
      },
    );
  };
  const menu = (file: ManagedFile): MenuItem[] => {
    const ids = chosen.includes(file.id) ? chosen : [file.id];
    const places = [{ id: undefined, name: label }, ...sorted(files.filter((one) => one.folder))].filter((one) => canMove(files, ids, one.id));
    return [
      { label: "Open", icon: <SquareArrowOutUpRight />, onSelect: () => open(file) },
      ...(onRename ? [{ label: "Rename", icon: <Pencil />, onSelect: () => setTimeout(() => setRenaming({ id: file.id, name: file.name }), 60) }] : []),
      ...(onMove ? [{ label: "Move to", icon: <FolderInput />, disabled: !places.length, items: places.map((one) => ({ label: one.name, icon: <Folder />, onSelect: () => send(ids, one.id) })) }] : []),
      ...(onDelete ? ["separator" as const, { label: ids.length > 1 ? `Delete ${ids.length}` : "Delete", icon: <Trash2 />, danger: true, onSelect: () => onDelete(ids) }] : []),
    ];
  };
  const key = (e: React.KeyboardEvent<HTMLElement>, file: ManagedFile, list: ManagedFile[]) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter") open(file);
    else if (e.key === "F2" && onRename) setRenaming({ id: file.id, name: file.name });
    else if (e.key === "Delete" && onDelete) onDelete(chosen.includes(file.id) ? chosen : [file.id]);
    else if (e.key === "Backspace" && !columns) { if (folder !== undefined) go(way.at(-2)?.id); }
    else if (e.key === " ") pick(file, { ctrlKey: true, metaKey: false, shiftKey: false }, list);
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") setPicked(list.map((one) => one.id));
    else if (e.key.startsWith("Arrow")) {
      // the nearest one in that direction, which is right for rows, grids and columns
      const here = e.currentTarget.getBoundingClientRect();
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
      const all = [...(box.current?.querySelectorAll<HTMLElement>("[data-file]") ?? [])].filter((el) => el !== e.currentTarget).flatMap((el) => {
        const { left, top } = el.getBoundingClientRect();
        const [x, y] = [left - here.left, top - here.top];
        const ahead = x * dx + y * dy;
        return ahead > 4 ? [{ el, far: ahead + Math.abs(x * dy + y * dx) * 4 }] : [];
      });
      const next = all.toSorted((a, b) => a.far - b.far)[0]?.el;
      next?.focus();
      const other = files.find((one) => one.id === next?.dataset.file);
      if (other && !e.ctrlKey && !e.metaKey) pick(other, e, list);
    } else return;
    e.preventDefault();
  };
  const picture = (file: ManagedFile, big: boolean) => (
    <motion.span aria-hidden layoutId={reduce ? undefined : `${id}${file.id}`} transition={move} className={cn("relative grid shrink-0 place-items-center", big ? (compact ? "size-10" : "size-14") : "size-5")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- it can be any address */}
      {file.src ? <img src={file.src} alt="" draggable={false} className={cn("size-full object-cover", big ? "rounded-lg" : "rounded-[3px]")} /> : file.folder ? <Folder strokeWidth={big ? 1.25 : 2} className="size-full fill-(--tint,#38A3F5) text-(--tint,#38A3F5)" /> : <FileIcon name={file.name} className={cn("size-full", big && "stroke-[1.25]")} />}
    </motion.span>
  );
  const name = (file: ManagedFile, className: string) => renaming?.id === file.id ? (
    <input autoFocus aria-label="New name" value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} onFocus={(e) => { const dot = file.folder ? -1 : renaming.name.lastIndexOf("."); e.target.setSelectionRange(0, dot > 0 ? dot : renaming.name.length); }} onBlur={() => rename(true)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") rename(true); if (e.key === "Escape") rename(false); }} onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} className={cn("min-w-0 rounded-md bg-background px-1.5 text-foreground ring-2 ring-(--tint,var(--ring)) outline-none", className)} />
  ) : <span className={cn("truncate", className)}>{file.name}</span>;
  // the one file the Tab key stops at
  const stop = (list: ManagedFile[]) => list.find((one) => chosen.includes(one.id))?.id ?? list[0]?.id;
  const entry = (file: ManagedFile, list: ManagedFile[], as: FileManagerView) => {
    const on = chosen.includes(file.id) || (as === "columns" && way.includes(file));
    const target = carried?.over === file.id;
    return (
      <motion.li
        key={file.id}
        layout={reduce ? false : "position"}
        initial={reduce ? false : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: carried?.ids.includes(file.id) ? 0.4 : 1, scale: target && !reduce ? 1.04 : 1 }}
        exit={{ opacity: 0, scale: reduce ? 1 : 0.9, transition: { duration: reduce ? 0 : 0.1 } }}
        transition={move}
        data-into={file.folder ? file.id : undefined}
        className="group/file relative min-w-0"
      >
        <div
          role="option"
          data-file={file.id}
          aria-selected={on}
          aria-label={[file.name, file.folder ? "folder" : file.size !== undefined && formatBytes(file.size), file.changed].filter(Boolean).join(", ")}
          tabIndex={stop(list) === file.id ? 0 : -1}
          onPointerDown={(e) => carry(e, file)}
          onClick={(e) => {
            pick(file, e, list);
            if (as === "columns" && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
              const to = file.folder ? file.id : file.parent;
              if (to !== folder) { setFolder(to); onFolderChange?.(to); }
            }
          }}
          onDoubleClick={() => (as === "columns" ? !file.folder && onOpen?.(file) : open(file))}
          onKeyDown={(e) => key(e, file, list)}
          className={cn(
            "flex w-full cursor-default rounded-xl transition-colors select-none",
            as === "grid" ? ["flex-col items-center gap-2 text-center", compact ? "p-2" : "p-3"] : ["items-center gap-2.5 px-2.5 pr-9", compact ? "h-8" : "h-10", as === "columns" && "h-8 rounded-lg"],
            variant === "cards" && as !== "columns" && cn(card, "hover:border-foreground/25"),
            on ? cn("bg-[color-mix(in_oklab,var(--tint,var(--foreground))_15%,transparent)]", variant === "cards" && "border-(--tint,var(--foreground))") : "hover:bg-foreground/6",
            target && "bg-[color-mix(in_oklab,var(--tint,#38A3F5)_26%,transparent)] ring-2 ring-(--tint,#38A3F5)",
            focusRing, "focus-visible:ring-inset",
          )}
        >
          {picture(file, as === "grid")}
          {as === "grid" ? <span className="w-full min-w-0">{name(file, "block w-full text-center font-medium")}{!compact && <span className="block truncate text-xs text-muted-foreground">{file.folder ? `${files.filter((one) => one.parent === file.id).length} inside` : file.size !== undefined ? formatBytes(file.size) : " "}</span>}</span> : (
            <>
              {name(file, "flex-1 text-left")}
              {as === "list" && <><span className="w-24 shrink-0 truncate text-xs text-muted-foreground @max-lg:hidden">{file.changed}</span><span className="w-16 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{file.folder ? "" : file.size !== undefined && formatBytes(file.size)}</span></>}
            </>
          )}
        </div>
        {as === "columns" && file.folder ? <ChevronRight aria-hidden className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground group-focus-within/file:hidden group-hover/file:hidden" /> : null}
        <AppMenu aria-label={`Actions for ${file.name}`} tabIndex={-1} look={menuLook(variant)} color={color} size={size} items={menu(file)} className={cn(iconButton, "absolute right-1.5 opacity-0 group-focus-within/file:opacity-100 group-hover/file:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100", as === "grid" ? "top-1.5" : "top-1/2 -translate-y-1/2")}><MoreHorizontal /></AppMenu>
      </motion.li>
    );
  };
  const list = { role: "listbox", "aria-multiselectable": true } as const;

  return (
    <section ref={box} aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("@container flex w-full min-w-0 flex-col overflow-hidden text-sm", boxOf(variant), className)}>
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border p-2">
        <nav aria-label="Path" className="flex min-w-0 flex-1 items-center">
          <button type="button" data-into="" aria-label={label} aria-current={!way.length ? "page" : undefined} onClick={() => go()} className={cn(iconButton, "w-auto min-w-7 px-1.5 font-medium", !way.length && "text-foreground", carried?.over === "" && "ring-2 ring-(--tint,#38A3F5)")}><span className="flex items-center gap-1.5"><Home />{!way.length && label}</span></button>
          <AnimatePresence initial={false} mode="popLayout">
            {way.map((one, i) => (
              <motion.span key={one.id} layout={reduce ? false : "position"} initial={reduce ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : -10 }} transition={move} className="flex min-w-0 items-center">
                <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground/60" />
                <button type="button" data-into={one.id} aria-current={i === way.length - 1 ? "page" : undefined} onClick={() => go(one.id)} className={cn("h-7 min-w-0 cursor-pointer truncate rounded-lg px-1.5 font-medium transition-colors hover:bg-foreground/8", i < way.length - 1 && "text-muted-foreground", carried?.over === one.id && "ring-2 ring-(--tint,#38A3F5)", focusRing)}>{one.name}</button>
              </motion.span>
            ))}
          </AnimatePresence>
        </nav>
        {!columns && <label className={cn(fieldBox, "flex w-36 items-center gap-2 focus-within:ring-2 focus-within:ring-ring @max-md:w-full")}><Search aria-hidden className="size-4 shrink-0 text-muted-foreground" /><input type="search" aria-label="Find files" placeholder="Find" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full min-w-0 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden" /></label>}
        <Segments label="View" value={look} onChange={(next) => { setOwnView(next as FileManagerView); onViewChange?.(next as FileManagerView); }} gooey={variant === "gooey"} options={[{ value: "grid", label: "Grid", icon: <LayoutGrid /> }, { value: "list", label: "List", icon: <List /> }, { value: "columns", label: "Columns", icon: <Columns3 /> }]} />
      </header>
      {columns ? (
        <div className={cn("flex min-h-0 flex-1 overflow-x-auto", thinScroll)}>
          <AnimatePresence initial={false} mode="popLayout">
            {[undefined, ...way.map((one) => one.id)].map((parent, c, all) => {
              const own = inside(parent);
              return (
                <motion.ul key={parent ?? "top"} {...list} aria-label={parent ? files.find((one) => one.id === parent)?.name : label} data-into={parent ?? ""} ref={(el) => { if (el && c && c === all.length - 1) el.parentElement?.scrollTo?.({ left: el.parentElement.scrollWidth, behavior: reduce ? "auto" : "smooth" }); }} initial={reduce ? { opacity: 0 } : { opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={move} className={cn("w-52 shrink-0 overflow-y-auto border-r border-border p-1.5 last:flex-1 last:border-r-0", thinScroll)}>
                  {own.map((file) => entry(file, own, "columns"))}
                  {!own.length && <li className="py-8 text-center text-xs text-muted-foreground">Nothing in here</li>}
                </motion.ul>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <ul {...list} aria-label={way.at(-1)?.name ?? label} onClick={(e) => e.target === e.currentTarget && setPicked([])} className={cn("min-h-0 flex-1 overflow-y-auto p-2", grid ? cn("grid content-start gap-2 [grid-template-columns:repeat(auto-fill,minmax(calc(var(--spacing)*30),1fr))]", compact && "gap-1 [grid-template-columns:repeat(auto-fill,minmax(calc(var(--spacing)*24),1fr))]") : variant === "cards" ? "space-y-1.5" : "space-y-0.5", thinScroll)}>
          <AnimatePresence initial={false} mode="popLayout">{shown.map((file) => entry(file, shown, look))}</AnimatePresence>
          {!shown.length && <li className="col-span-full py-12 text-center text-muted-foreground">{wanted ? "Nothing found" : "Nothing in here"}</li>}
        </ul>
      )}
      <p role="status" className="shrink-0 border-t border-border px-3.5 py-1.5 text-xs text-muted-foreground tabular-nums">{chosen.length ? `${chosen.length} picked` : `${shown.length} ${shown.length === 1 ? "item" : "items"}`}</p>
      {carried && createPortal(
        <motion.span aria-hidden initial={reduce ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={reduce ? still : spring} style={{ ...tint(color), ...sized(size), left: carried.x + 12, top: carried.y + 10 }} className="pointer-events-none fixed z-50 flex h-9 items-center gap-2 rounded-xl border border-border bg-popover px-3 text-sm font-medium text-popover-foreground shadow-2xl shadow-black/40"><FolderInput className="size-4 text-(--tint,#38A3F5)" />{carried.ids.length > 1 ? `${carried.ids.length} files` : files.find((file) => file.id === carried.ids[0])?.name}</motion.span>,
        document.body,
      )}
    </section>
  );
}
