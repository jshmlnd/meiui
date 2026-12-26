"use client";

import { CheckSquare, Code2, Copy, GripVertical, Heading1, Heading2, List, ListOrdered, Minus, Plus, Quote, Trash2, Type } from "lucide-react";
import { AnimatePresence, motion, Reorder, useDragControls } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AnimatedCheckbox } from "@/registry/mei/animated-checkbox/animated-checkbox";
import { boxOf, focusRing, glass, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { AppMenu } from "@/registry/mei/app-menu/app-menu";
import { menuLook } from "@/registry/mei/fields/fields";
import { Glide } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: plain blocks, with their handle on the left.
 * outlined: every block has a border.
 * document: a page of paper with book letters.
 * gooey: a liquid mark flows to the block you are in.
 * glass: a see-through card.
 */
export type BlockEditorVariant = "default" | "outlined" | "document" | "gooey" | "glass";
export type BlockType = "text" | "heading" | "subheading" | "bullet" | "number" | "todo" | "quote" | "code" | "line";
export type Block = {
  id: string;
  type: BlockType;
  text: string;
  /** Only for the type todo. */
  checked?: boolean;
};

export type BlockEditorProps = {
  value?: Block[];
  /** The blocks, from the top down. */
  defaultValue?: Block[];
  /** Anything was typed, moved, added or taken away. */
  onValueChange?: (blocks: Block[]) => void;
  /** Shown in an empty block while you are in it. */
  placeholder?: string;
  /** Can only be read. */
  readOnly?: boolean;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the letters and the room around them are. */
  size?: Size;
  variant?: BlockEditorVariant;
  /** Any CSS color for the menu, the checkboxes and the mark. */
  color?: string;
  className?: string;
};

const types: { type: BlockType; label: string; hint: string; icon: React.ReactNode; words: string }[] = [
  { type: "text", label: "Text", hint: "Just words", icon: <Type />, words: "paragraph plain" },
  { type: "heading", label: "Heading", hint: "Type # and a space", icon: <Heading1 />, words: "title h1 big" },
  { type: "subheading", label: "Subheading", hint: "Type ## and a space", icon: <Heading2 />, words: "h2 small title" },
  { type: "bullet", label: "List", hint: "Type - and a space", icon: <List />, words: "bullet points" },
  { type: "number", label: "Numbered list", hint: "Type 1. and a space", icon: <ListOrdered />, words: "ordered steps" },
  { type: "todo", label: "To-do", hint: "Type [] and a space", icon: <CheckSquare />, words: "task checkbox check" },
  { type: "quote", label: "Quote", hint: "Type > and a space", icon: <Quote />, words: "citation" },
  { type: "code", label: "Code", hint: "Type ``` and a space", icon: <Code2 />, words: "snippet program" },
  { type: "line", label: "Line", hint: "Type --- and a space", icon: <Minus />, words: "divider separator rule" },
];
const shorts: [RegExp, BlockType][] = [[/^# /, "heading"], [/^## /, "subheading"], [/^[-*] /, "bullet"], [/^1\. /, "number"], [/^\[ ?\] /, "todo"], [/^> /, "quote"], [/^``` ?/, "code"], [/^--- ?/, "line"]];
const lists: BlockType[] = ["bullet", "number", "todo"];
const newId = () => Math.random().toString(36).slice(2, 10);
/** The block as it is typed: "# " at its start makes it a heading, and so on. */
export function typed(block: Block, text: string): Block {
  if (block.type !== "text") return { ...block, text };
  const [start, type] = shorts.find(([pattern]) => pattern.test(text)) ?? [];
  return type ? { ...block, type, text: type === "line" ? "" : text.replace(start!, "") } : { ...block, text };
}

const letters: Partial<Record<BlockType, string>> = { heading: "text-2xl font-semibold tracking-tight", subheading: "text-lg font-semibold tracking-tight", code: "font-mono text-sm", quote: "italic" };

type RowProps = {
  block: Block;
  place: number;
  number: number;
  on: boolean;
  menu: { options: typeof types; near: number; id: string } | null;
  props: Pick<Required<BlockEditorProps>, "variant" | "placeholder" | "readOnly"> & Pick<BlockEditorProps, "color" | "size">;
  onText: (text: string) => void;
  onKey: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  onFocus: () => void;
  onBlur: () => void;
  onCheck: (on: boolean) => void;
  onPick: (type: BlockType) => void;
  onNear: (i: number) => void;
  onAct: (act: "add" | "copy" | "remove" | BlockType) => void;
};

/** The menu can open below the edge of the card. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" });

function Row({ block, place, number, on, menu, props: { variant, placeholder, readOnly, color, size }, onText, onKey, onPaste, onFocus, onBlur, onCheck, onPick, onNear, onAct }: RowProps) {
  const reduce = useReducedMotion();
  const drag = useDragControls();
  const move = reduce ? still : spring;
  const list = lists.includes(block.type);
  const field = cn("block w-full resize-none overflow-hidden bg-transparent text-base break-words whitespace-pre-wrap outline-none", letters[block.type], variant === "document" && block.type !== "code" && "font-serif");
  const tool = cn("grid h-7 w-5 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground [&_svg]:size-4", focusRing);
  const empty = !block.text && (on || block.type === "heading" || block.type === "subheading") && (on ? (block.type === "text" ? placeholder : types.find(({ type }) => type === block.type)!.label) : types.find(({ type }) => type === block.type)!.label);
  return (
    <Reorder.Item
      as="div"
      value={block.id}
      data-glide={block.id}
      dragListener={false}
      dragControls={drag}
      layout="position"
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }}
      transition={move}
      whileDrag={{ scale: 1.015, zIndex: 20 }}
      className={cn("group/block relative flex items-start gap-1 rounded-xl py-1 pr-3", readOnly ? "pl-3" : "pl-1", block.type === "heading" && "mt-2 first:mt-0", variant === "outlined" && "mb-1.5 border border-border bg-card py-2")}
    >
      {!readOnly && (
        <span className={cn("flex shrink-0 opacity-0 transition-opacity group-focus-within/block:opacity-100 group-hover/block:opacity-100 has-data-[state=open]:opacity-100 pointer-coarse:opacity-100", block.type === "heading" && "pt-1")}>
          <button type="button" tabIndex={-1} aria-label="Add a block below" onClick={() => onAct("add")} className={cn(tool, "max-sm:hidden")}><Plus /></button>
          <span className="relative flex">
            <AppMenu aria-label={`Block ${place + 1}: move or change it`} title="Pull to move, press to change" look={menuLook(variant)} align="start" color={color} size={size} className={cn(tool, "cursor-grab touch-none active:cursor-grabbing")} items={[...types.filter(({ type }) => type !== "line").map(({ type, label, icon }) => ({ label, icon, checked: block.type === type ? true : undefined, onSelect: () => onAct(type) })), "separator" as const, { label: "Copy", icon: <Copy />, onSelect: () => onAct("copy") }, { label: "Delete", icon: <Trash2 />, danger: true, onSelect: () => onAct("remove") }]}><GripVertical /></AppMenu>
            {/* over the button for the mouse, because a menu opens on the press and a pull has to start there */}
            <span aria-hidden onPointerDown={(e) => { if (e.button) return; e.preventDefault(); drag.start(e); }} onClick={(e) => (e.currentTarget.previousElementSibling as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" />
          </span>
        </span>
      )}
      <div className={cn("relative flex min-w-0 flex-1 gap-2.5", block.type === "quote" && "border-l-3 border-(--tint,var(--foreground)) pl-3", block.type === "code" && "rounded-lg bg-foreground/6 px-3 py-2")}>
        {list && (
          <span className={cn("flex h-6 min-w-5 shrink-0 items-center justify-center text-muted-foreground tabular-nums", variant === "document" && "font-serif")}>
            {block.type === "bullet" ? <span aria-hidden className="size-1.5 rounded-full bg-foreground" /> : block.type === "number" ? `${number}.` : <AnimatedCheckbox aria-label={block.text || "To-do"} disabled={readOnly} checked={!!block.checked} onCheckedChange={(next) => onCheck(next === true)} className="[&_button]:mt-0" />}
          </span>
        )}
        {block.type === "line" ? (
          // empty, but it still takes the focus and the keys
          <button type="button" data-block={block.id} aria-label="Line" onFocus={onFocus} onKeyDown={(e) => onKey(e as unknown as React.KeyboardEvent<HTMLTextAreaElement>)} className={cn("flex h-6 w-full items-center rounded-md", focusRing)}><motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={move} className="h-px w-full origin-left bg-foreground/25" /></button>
        ) : (
          <div className="relative min-w-0 flex-1">
            {/* the same words, which hold the room the field fills */}
            <span aria-hidden className={cn(field, "invisible")}>{block.text}{"​"}</span>
            {empty && <span aria-hidden className={cn(field, "pointer-events-none absolute inset-0 truncate text-muted-foreground/60")}>{empty}</span>}
            <textarea
              data-block={block.id}
              rows={1}
              readOnly={readOnly}
              aria-label={`${types.find(({ type }) => type === block.type)!.label}, block ${place + 1}`}
              {...(menu && { role: "combobox", "aria-expanded": true, "aria-controls": menu.id, "aria-activedescendant": `${menu.id}-${menu.near}` })}
              value={block.text}
              onChange={(e) => onText(e.target.value)}
              onKeyDown={onKey}
              onPaste={onPaste}
              onFocus={onFocus}
              onBlur={onBlur}
              spellCheck={block.type !== "code"}
              className={cn(field, "absolute inset-0 h-full transition-colors duration-300", block.type === "todo" && block.checked && "text-muted-foreground")}
            />
            {/* the same words once more without ink, so the line runs along them and through every row */}
            {block.type === "todo" && <span aria-hidden className={cn(field, "pointer-events-none absolute inset-0 text-transparent")}><motion.span initial={false} animate={{ backgroundSize: block.checked ? "100% 1px" : "0% 1px" }} transition={move} style={{ backgroundImage: "linear-gradient(var(--muted-foreground), var(--muted-foreground))", backgroundPosition: "0 55%", backgroundRepeat: "no-repeat" }}>{block.text}</motion.span></span>}
            <AnimatePresence>
              {menu && (
                <motion.div key="menu" ref={intoView} role="listbox" id={menu.id} aria-label="Kinds of blocks" initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.96, transition: { duration: reduce ? 0 : 0.1 } }} transition={move} className={cn("absolute top-full left-0 z-30 mt-1.5 max-h-64 w-64 max-w-full origin-top-left overflow-y-auto rounded-2xl p-1.5 text-sm", variant === "glass" ? cn(glass, "bg-popover/85") : "border border-border bg-popover text-popover-foreground shadow-2xl shadow-black/40", thinScroll)}>
                  <div className="relative">
                    <Glide on={String(menu.near)} axis="y" gooey={variant === "gooey" && !reduce} watch={menu.options.map(({ type }) => type).join()} className="rounded-lg" />
                    {menu.options.map(({ type, label, hint, icon }, i) => (
                      <div key={type} role="option" id={`${menu.id}-${i}`} aria-selected={i === menu.near} data-glide={i} ref={(el) => { if (el && i === menu.near) el.scrollIntoView({ block: "nearest" }); }} onPointerEnter={() => onNear(i)} onPointerDown={(e) => { e.preventDefault(); onPick(type); }} className={cn("relative flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 [&_svg]:size-4", i === menu.near && "text-(--tint-ink,var(--foreground))")}>
                        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-current/8">{icon}</span>
                        <span className="min-w-0"><span className="block font-medium">{label}</span><span className="block truncate text-xs opacity-65">{hint}</span></span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </Reorder.Item>
  );
}

/** Writes in blocks. Type / for a menu of kinds, and pull a block by its handle to move it. */
export function BlockEditor({ value, defaultValue, onValueChange, placeholder = "Write, or type / for more", readOnly = false, label = "Editor", variant = "default", size, color, className }: BlockEditorProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const goal = useRef<{ id: string; at: number } | null>(null);
  const [own, setOwn] = useState<Block[]>(() => defaultValue ?? [{ id: "first", type: "text", text: "" }]);
  const [on, setOn] = useState<string | null>(null);
  const [near, setNear] = useState(0);
  const [closed, setClosed] = useState(false);
  const blocks = value ?? own;
  const change = (next: Block[], focus?: { id: string; at: number }) => {
    // there is always a block to write in
    const all = next.length ? next : [{ id: newId(), type: "text" as const, text: "" }];
    goal.current = focus ?? (next.length ? null : { id: all[0].id, at: 0 });
    setOwn(all);
    onValueChange?.(all);
  };
  useEffect(() => {
    const to = goal.current;
    if (!to) return;
    goal.current = null;
    const field = box.current?.querySelector<HTMLTextAreaElement>(`[data-block="${CSS.escape(to.id)}"]`);
    field?.focus();
    field?.setSelectionRange?.(to.at, to.at);
  });

  const current = blocks.find((block) => block.id === on);
  const wanted = current && !readOnly && !closed && current.type !== "code" ? current.text.match(/^\/([\w ]{0,20})$/)?.[1].trim().toLowerCase() : undefined;
  const options = wanted === undefined ? [] : types.filter(({ label: name, words, type }) => ` ${name} ${words} ${type}`.toLowerCase().includes(` ${wanted}`));
  const picked = Math.min(near, options.length - 1);

  const pick = (block: Block, type: BlockType) => {
    const i = blocks.indexOf(block);
    const next = { ...block, type, text: "" };
    if (type !== "line") return change(blocks.with(i, next), { id: block.id, at: 0 });
    const after = { id: newId(), type: "text" as const, text: "" };
    change([...blocks.slice(0, i), next, after, ...blocks.slice(i + 1)], { id: after.id, at: 0 });
  };
  const text = (block: Block, words: string) => {
    setNear(0);
    if (!words.startsWith("/")) setClosed(false);
    const next = typed(block, words);
    if (next.type === "line" && block.type !== "line") return pick(block, "line");
    change(blocks.with(blocks.indexOf(block), next), next.type === block.type ? undefined : { id: block.id, at: 0 });
  };
  const key = (e: React.KeyboardEvent<HTMLTextAreaElement>, block: Block) => {
    const i = blocks.indexOf(block);
    const field = e.currentTarget;
    const [from, to] = [field.selectionStart ?? 0, field.selectionEnd ?? 0];
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (e.nativeEvent.isComposing) return;
    if (options.length) {
      if (step) {
        e.preventDefault();
        return setNear((picked + step + options.length) % options.length);
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        return pick(block, options[picked].type);
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        return setClosed(true);
      }
    }
    if (readOnly) return;
    if (step && e.altKey) {
      if (!blocks[i + step]) return;
      e.preventDefault();
      return change(blocks.with(i, blocks[i + step]).with(i + step, block), { id: block.id, at: from });
    }
    // out of the block only from its first or last line
    if (step && !e.shiftKey && blocks[i + step] && !(step < 0 ? block.text.slice(0, from) : block.text.slice(to)).includes("\n") && (step < 0 ? from === 0 : to === block.text.length)) {
      e.preventDefault();
      goal.current = { id: blocks[i + step].id, at: step < 0 ? blocks[i + step].text.length : 0 };
      return setOn(blocks[i + step].id);
    }
    if (e.key === "Enter" && !e.shiftKey && (block.type !== "code" || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      // Enter in an empty point of a list ends the list
      if (lists.includes(block.type) && !block.text) return change(blocks.with(i, { ...block, type: "text", checked: undefined }), { id: block.id, at: 0 });
      const split = block.type !== "code" && block.type !== "line";
      const after: Block = { id: newId(), type: lists.includes(block.type) ? block.type : "text", text: split ? block.text.slice(to) : "" };
      return change([...blocks.slice(0, i), split ? { ...block, text: block.text.slice(0, from) } : block, after, ...blocks.slice(i + 1)], { id: after.id, at: 0 });
    }
    if ((e.key === "Backspace" && from === 0 && to === 0) || (block.type === "line" && (e.key === "Backspace" || e.key === "Delete"))) {
      e.preventDefault();
      if (block.type !== "text" && block.type !== "line") return change(blocks.with(i, { ...block, type: "text", checked: undefined }), { id: block.id, at: 0 });
      const before = blocks[i - 1];
      const rest = blocks.toSpliced(i, 1);
      if (block.type === "line") return change(rest, { id: (before ?? rest[0])?.id ?? "", at: before?.text.length ?? 0 });
      if (!before) return;
      if (before.type === "line") return change(blocks.toSpliced(i - 1, 1), { id: block.id, at: 0 });
      change(rest.with(i - 1, { ...before, text: before.text + block.text }), { id: before.id, at: before.text.length });
    }
  };
  const paste = (e: React.ClipboardEvent<HTMLTextAreaElement>, block: Block) => {
    const lines = e.clipboardData.getData("text/plain").replace(/\r/g, "").split("\n").filter((line) => line.trim());
    if (block.type === "code" || readOnly || lines.length < 2) return;
    e.preventDefault();
    const { selectionStart, selectionEnd } = e.currentTarget;
    const i = blocks.indexOf(block);
    const [first, ...rest] = lines;
    const more = rest.map((line): Block => typed({ id: newId(), type: "text", text: "" }, line));
    const last = more.at(-1)!;
    const at = last.text.length;
    more[more.length - 1] = { ...last, text: last.text + block.text.slice(selectionEnd) };
    change([...blocks.slice(0, i), typed(block, block.text.slice(0, selectionStart) + first), ...more, ...blocks.slice(i + 1)], { id: last.id, at });
  };
  const act = (block: Block, what: "add" | "copy" | "remove" | BlockType) => {
    const i = blocks.indexOf(block);
    if (what === "remove") return change(blocks.toSpliced(i, 1));
    if (what === "add" || what === "copy") {
      const fresh: Block = what === "copy" ? { ...block, id: newId() } : { id: newId(), type: "text", text: "" };
      return change(blocks.toSpliced(i + 1, 0, fresh), { id: fresh.id, at: fresh.text.length });
    }
    change(blocks.with(i, { ...block, type: what }), { id: block.id, at: block.text.length });
  };

  return (
    <div ref={box} role="group" aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("w-full min-w-0 overflow-y-auto", variant === "outlined" ? "" : variant === "document" ? "rounded-sm border border-border bg-card px-[6%] py-[7%] text-card-foreground shadow-xl shadow-black/20" : cn(boxOf(variant), "p-3"), thinScroll, className)}>
      <Reorder.Group as="div" axis="y" values={blocks.map((block) => block.id)} onReorder={(ids: string[]) => change(ids.map((one) => blocks.find((block) => block.id === one)!))} className="relative">
        {variant === "gooey" && <Glide on={on} axis="y" gooey={!reduce} watch={blocks.map((block) => block.id).join()} className="rounded-xl bg-[color-mix(in_oklab,var(--tint,var(--foreground))_13%,var(--card))]" />}
        <AnimatePresence initial={false}>
          {blocks.map((block, i) => {
            let number = 1;
            for (let k = i - 1; block.type === "number" && blocks[k]?.type === "number"; k--) number++;
            return (
              <Row
                key={block.id}
                block={block}
                place={i}
                number={number}
                on={on === block.id}
                menu={on === block.id && options.length ? { options, near: picked, id: `${id}menu` } : null}
                props={{ variant, placeholder, readOnly, color, size }}
                onText={(words) => text(block, words)}
                onKey={(e) => key(e, block)}
                onPaste={(e) => paste(e, block)}
                onFocus={() => { setOn(block.id); setClosed(false); }}
                onBlur={() => setOn((now) => (now === block.id ? null : now))}
                onCheck={(checked) => change(blocks.with(i, { ...block, checked }))}
                onPick={(type) => pick(block, type)}
                onNear={setNear}
                onAct={(what) => act(block, what)}
              />
            );
          })}
        </AnimatePresence>
      </Reorder.Group>
    </div>
  );
}
