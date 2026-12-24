"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote, Redo2, Strikethrough, Type, Underline, Undo2, X } from "lucide-react";
import { Toolbar } from "radix-ui";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { field } from "@/registry/mei/tint/tint";

/**
 * toolbar: all tools in a bar above the text.
 * bubble: tools spring out over the selected text.
 * dock: a round button that unfolds into the tools while you write.
 * slash: type / on an empty line to pick a block; selected text gets the bubble.
 */
export type RichTextEditorVariant = "toolbar" | "bubble" | "dock" | "slash";

export type RichTextEditorProps = {
  variant?: RichTextEditorVariant;
  /** HTML to start with. Cleaned first, so it can't run anything. */
  defaultValue?: string;
  /** Gets cleaned HTML on every change, or an empty string when there is nothing in it. */
  onValueChange?: (html: string) => void;
  placeholder?: string;
  /** What is being written, read by screen readers. */
  label?: string;
  /** Any CSS color for active tools, quotes and the edge while writing. */
  color?: string;
  /** Merged onto the editor. */
  className?: string;
};

const kept = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "DEL", "A", "H1", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "CODE"]);
const dropped = new Set(["SCRIPT", "STYLE", "TITLE", "TEXTAREA", "SELECT", "IFRAME", "OBJECT", "TEMPLATE", "NOSCRIPT"]);

/** A link that is safe to click, or null. "example.com" becomes https, an email address becomes mailto. */
function safeUrl(raw: string) {
  const url = raw.trim();
  if (/^[/#]/.test(url)) return url;
  const known = /^(https?|mailto|tel):/i.test(url);
  if (!url || (!known && /^[a-z][a-z\d+.-]*:(?!\d)/i.test(url))) return null; // javascript:, data: and so on
  const full = known ? url : /^[^\s/]+@[^\s/]+$/.test(url) ? `mailto:${url}` : `https://${url}`;
  return URL.canParse(full) ? full : null;
}

/** Keeps the formatting this editor makes and nothing else: no scripts, styles, classes or handlers. */
function clean(html: string) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  for (const el of body.querySelectorAll("*")) {
    if (dropped.has(el.tagName)) el.remove();
    else if (!kept.has(el.tagName)) el.replaceWith(...el.childNodes);
    else {
      const href = el.tagName === "A" && safeUrl(el.getAttribute("href") ?? "");
      for (const { name } of [...el.attributes]) el.removeAttribute(name);
      if (href) el.setAttribute("href", href);
    }
  }
  return body.innerHTML;
}

/** A place in the text that survives the text being rebuilt: which line, and how many letters into it. */
type Spot = { line: number; letters: number };
type Step = { html: string; from: Spot; to: Spot };

const isList = (el?: Element | null) => el?.tagName === "UL" || el?.tagName === "OL";
/** Every paragraph, heading, quote and list item, in order. */
const linesOf = (el: Element) => [...el.children].flatMap((block) => (isList(block) ? [...block.children] : [block]));

function spotOf(el: Element, node: Node, offset: number): Spot {
  const lines = linesOf(el);
  let line = lines.findIndex((l) => l.contains(node));
  if (line < 0) {
    // between two lines: the start of the next one, or the very end
    const next = node.childNodes[offset];
    line = next ? lines.findIndex((l) => next.contains(l)) : -1;
    return line >= 0 ? { line, letters: 0 } : { line: lines.length - 1, letters: lines.at(-1)?.textContent?.length ?? 0 };
  }
  const before = document.createRange();
  before.selectNodeContents(lines[line]);
  before.setEnd(node, offset);
  return { line, letters: before.toString().length };
}

function pointOf(el: Element, { line, letters }: Spot): [Node, number] {
  const home = linesOf(el)[line] ?? el;
  const walker = document.createTreeWalker(home, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const { length } = node.textContent!;
    if (letters <= length) return [node, letters];
    letters -= length;
  }
  return [home, 0];
}

type Tool = { id: string; label: string; icon: React.ReactNode; command?: string; keys?: string };
const inline: Tool[] = [
  { id: "bold", label: "Bold", icon: <Bold />, command: "bold", keys: "B" },
  { id: "italic", label: "Italic", icon: <Italic />, command: "italic", keys: "I" },
  { id: "underline", label: "Underline", icon: <Underline />, command: "underline", keys: "U" },
  { id: "strikeThrough", label: "Strikethrough", icon: <Strikethrough />, command: "strikeThrough" },
];
const blocks: Tool[] = [
  { id: "H2", label: "Heading", icon: <Heading2 /> },
  { id: "H3", label: "Subheading", icon: <Heading3 /> },
  { id: "UL", label: "Bulleted list", icon: <List /> },
  { id: "OL", label: "Numbered list", icon: <ListOrdered /> },
  { id: "BLOCKQUOTE", label: "Quote", icon: <Quote /> },
];
const link: Tool = { id: "A", label: "Link", icon: <Link2 /> };
const history: Tool[] = [
  { id: "undo", label: "Undo", icon: <Undo2 />, keys: "Z" },
  { id: "redo", label: "Redo", icon: <Redo2 /> },
];
const everything = [inline, blocks, [link], history];
const forSelection = [inline, [blocks[0], blocks[4]], [link]];

const still = { duration: 0 };
const spring = { type: "spring" as const, stiffness: 460, damping: 30 };
const hold = (e: React.MouseEvent) => e.preventDefault(); // pressing a tool keeps the text selected
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";
const square = cn("relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground disabled:cursor-default disabled:opacity-35 [&_svg]:size-4", focusRing);

/** The tools, which make way for an address field while a link is being added. */
function Tools({ groups, active, linking, url, onRun, onLink, onCancel, className }: {
  groups: Tool[][];
  active: Set<string>;
  linking: boolean;
  /** The address of the link the cursor is in. */
  url: string;
  onRun: (tool: Tool) => void;
  /** Returns false when the address can't be used. Empty removes the link. */
  onLink: (url: string) => boolean;
  onCancel: () => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [wrong, setWrong] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const swap = { initial: { opacity: 0, y: reduce ? 0 : 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: reduce ? 0 : -10 }, transition: reduce ? still : { duration: 0.16 } };
  const heading = active.has("H1") || active.has("H2") || active.has("H3");
  const submit = () => setWrong(!onLink(field.current!.value));
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {linking ? (
        <motion.div key="link" {...swap} className={cn("flex min-w-56 items-center gap-1", className)}>
          <motion.input
            ref={field}
            autoFocus
            type="text"
            inputMode="url"
            aria-label="Link address"
            aria-invalid={wrong}
            placeholder="example.com"
            defaultValue={url}
            onChange={() => setWrong(false)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== "Escape") return;
              e.preventDefault(); // or Enter would send a form around the editor
              if (e.key === "Enter") submit();
              else onCancel();
            }}
            animate={{ x: wrong && !reduce ? [0, -6, 6, -4, 4, 0] : 0 }}
            transition={{ duration: 0.35 }}
            className={cn("h-9 min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground sm:text-sm", wrong && "text-destructive")}
          />
          <button type="button" aria-label="Save link" onMouseDown={hold} onClick={submit} className={square}><ArrowRight aria-hidden /></button>
          <button type="button" aria-label="Cancel" onMouseDown={hold} onClick={onCancel} className={square}><X aria-hidden /></button>
        </motion.div>
      ) : (
        <motion.div key="tools" {...swap} className={className}>
          <Toolbar.Root aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 [.nowrap_&]:flex-nowrap">
            {groups.map((group, g) => (
              <span key={g} className="contents">
                {g > 0 && <Toolbar.Separator className="mx-1 h-5 w-px bg-border" />}
                {group.map((tool) => {
                  const on = active.has(tool.id) && !(heading && tool.id === "bold");
                  return (
                    <Toolbar.Button
                      key={tool.id}
                      aria-label={tool.label}
                      aria-pressed={group === history ? undefined : on}
                      aria-keyshortcuts={tool.keys && `Control+${tool.keys} Meta+${tool.keys}`}
                      title={tool.label}
                      disabled={heading && tool.id === "bold"} // headings are bold already
                      onMouseDown={hold}
                      onClick={() => onRun(tool)}
                      className={cn(square, on && "text-primary-foreground hover:text-primary-foreground")}
                    >
                      <AnimatePresence initial={false}>
                        {on && <motion.span aria-hidden initial={{ scale: reduce ? 1 : 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: reduce ? 1 : 0.6, opacity: 0 }} transition={reduce ? still : { type: "spring", stiffness: 520, damping: 24, opacity: { duration: 0.1 } }} className="absolute inset-0 rounded-lg bg-primary" />}
                      </AnimatePresence>
                      <motion.span aria-hidden whileTap={reduce ? undefined : { scale: 0.75 }} className="relative flex">{tool.icon}</motion.span>
                    </Toolbar.Button>
                  );
                })}
              </span>
            ))}
          </Toolbar.Root>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

type Place = { x: number; y: number; below: boolean };

// shortcut: marks and links use document.execCommand, which is deprecated though every browser still runs it; move to an editor library such as Tiptap for tables, images or writing together
/** A text field with formatting. Hands you clean HTML. */
export function RichTextEditor({ variant = "toolbar", defaultValue = "", onValueChange, placeholder = variant === "slash" ? "Write, or type / for blocks" : "Write something", label = "Text", color, className }: RichTextEditorProps) {
  const reduce = useReducedMotion();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const range = useRef<Range>(null); // the last selection in the text, for when an address is being typed
  const pressing = useRef(false);
  // its own undo history: blocks are changed directly, which the browser's history knows nothing about
  const past = useRef<Step[]>([]);
  const future = useRef<Step[]>([]);
  const current = useRef<Step>({ html: "", from: { line: 0, letters: 0 }, to: { line: 0, letters: 0 } });
  const typedAt = useRef(0);
  const travel = useRef<(back: boolean) => void>(() => {});
  const [start] = useState(defaultValue);
  const [active, setActive] = useState<Set<string>>(new Set());
  const [empty, setEmpty] = useState(!defaultValue);
  const [focused, setFocused] = useState(false);
  const [linking, setLinking] = useState(false);
  const [url, setUrl] = useState("");
  const [bubble, setBubble] = useState<Place | null>(null);
  const [slash, setSlash] = useState<(Place & { query: string }) | null>(null);
  const [row, setRow] = useState(0);
  const floats = variant === "bubble" || variant === "slash";
  const options = slash ? blocks.filter((b) => b.label.toLowerCase().includes(slash.query)) : [];
  const menu = options.length > 0;

  /** The element of a type around the cursor. */
  const around = (selector: string) => {
    const node = document.getSelection()?.anchorNode;
    const found = (node instanceof Element ? node : node?.parentElement)?.closest(selector);
    return found && found !== editor.current && editor.current!.contains(found) ? found : null;
  };

  /** Reads what the selection is in, so the tools and the bubble can follow it. */
  const sync = useCallback(() => {
    const selection = document.getSelection();
    const el = editor.current;
    if (!el || !selection?.rangeCount || !el.contains(selection.anchorNode) || !el.contains(selection.focusNode)) return;
    const now = selection.getRangeAt(0);
    range.current = now.cloneRange();
    const next = new Set(inline.filter((t) => document.queryCommandState(t.command!)).map((t) => t.id));
    for (let node: Node | null = now.commonAncestorContainer; node && node !== el; node = node.parentNode) next.add(node.nodeName);
    setActive((old) => (old.size === next.size && [...next].every((t) => old.has(t)) ? old : next));
    if (!floats || pressing.current) return;
    if (selection.isCollapsed || !selection.toString().trim()) return setBubble(null);
    const box = now.getBoundingClientRect();
    const home = root.current!.getBoundingClientRect();
    const below = box.top < 64;
    setBubble({ x: box.left + box.width / 2 - home.left, y: (below ? box.bottom + 8 : box.top - 8) - home.top, below });
  }, [floats]);

  useEffect(() => {
    const el = editor.current!;
    if (!el.firstChild) {
      el.innerHTML = clean(start) || "<p><br></p>";
      current.current.html = el.innerHTML;
    }
    document.execCommand?.("defaultParagraphSeparator", false, "p"); // missing in jsdom, where people test
    const release = () => {
      if (!pressing.current) return;
      pressing.current = false;
      setTimeout(sync); // a click empties the selection only after this
    };
    // undo from a menu or by shaking a phone
    const undo = (e: InputEvent) => {
      if (e.inputType !== "historyUndo" && e.inputType !== "historyRedo") return;
      e.preventDefault();
      travel.current(e.inputType === "historyUndo");
    };
    el.addEventListener("beforeinput", undo);
    document.addEventListener("selectionchange", sync);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      el.removeEventListener("beforeinput", undo);
      document.removeEventListener("selectionchange", sync);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [start, sync]);

  const select = (what: Range) => {
    const selection = document.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(what);
  };

  /** Puts the cursor back in the text, where it was. */
  const back = () => {
    const at = range.current;
    editor.current!.focus();
    if (at) select(at);
  };

  const report = () => {
    const el = editor.current!;
    const nothing = !el.textContent?.trim() && !el.querySelector("li, h1, h2, h3, blockquote, pre");
    setEmpty(nothing);
    onValueChange?.(nothing ? "" : clean(el.innerHTML));
  };

  const changed = (inputType?: string) => {
    const el = editor.current!;
    if (!el.firstElementChild || (el.children.length === 1 && el.firstElementChild.tagName === "BR" && !el.textContent)) {
      // everything was deleted, the paragraph too
      if (el.textContent) document.execCommand("formatBlock", false, "p");
      else {
        el.innerHTML = "<p><br></p>";
        document.getSelection()?.collapse(el.firstChild, 0);
      }
    }
    if (el.innerHTML !== current.current.html) {
      const at = document.getSelection()?.rangeCount ? document.getSelection()!.getRangeAt(0) : null;
      const inside = at && el.contains(at.startContainer) && el.contains(at.endContainer);
      const typing = inputType === "insertText";
      // letters typed in one go are undone in one go
      if (!typing || Date.now() - typedAt.current > 800) past.current = [...past.current.slice(-99), current.current];
      typedAt.current = typing ? Date.now() : 0;
      future.current = [];
      current.current = {
        html: el.innerHTML,
        from: inside ? spotOf(el, at.startContainer, at.startOffset) : current.current.from,
        to: inside ? spotOf(el, at.endContainer, at.endOffset) : current.current.to,
      };
      report();
    }

    if (variant !== "slash") return;
    const line = around("p");
    const query = /^\/([a-z ]{0,20})$/i.exec(line?.textContent ?? "")?.[1];
    if (!line || query === undefined) return setSlash(null);
    const box = line.getBoundingClientRect();
    const home = root.current!.getBoundingClientRect();
    const below = window.innerHeight - box.bottom > 250 || box.top < 250;
    setSlash({ query: query.toLowerCase(), x: box.left - home.left, y: (below ? box.bottom + 6 : box.top - 6) - home.top, below });
    setRow(0);
  };

  /** Undo or redo. */
  const time = (back: boolean) => {
    const step = (back ? past : future).current.pop();
    if (!step) return;
    (back ? future : past).current.push(current.current);
    current.current = step;
    typedAt.current = 0;
    const el = editor.current!;
    el.innerHTML = step.html;
    document.getSelection()?.setBaseAndExtent(...pointOf(el, step.from), ...pointOf(el, step.to));
    setSlash(null);
    report();
    sync();
  };
  useEffect(() => {
    travel.current = time;
  });

  /** Turns the selected lines into headings, quotes or list items, or back into text when they all are already. */
  const setBlock = (tag: string) => {
    const el = editor.current!;
    const now = document.getSelection()!.getRangeAt(0);
    const from = spotOf(el, now.startContainer, now.startOffset);
    const to = spotOf(el, now.endContainer, now.endOffset);
    // selecting a whole line often ends right before the first letter of the next one
    const last = to.line > from.line && to.letters === 0 ? to.line - 1 : to.line;
    const lines = linesOf(el).map((line, i) => ({ line, on: i >= from.line && i <= last, kind: isList(line.parentElement) ? line.parentElement!.tagName : line.tagName }));
    const next = lines.every(({ on, kind }) => !on || kind === tag) ? "P" : tag;
    for (const { line, on, kind } of lines) {
      if (!on || kind === next) continue;
      const item = document.createElement(next === "UL" || next === "OL" ? "li" : next);
      item.append(...line.childNodes);
      if (!item.firstChild) item.append(document.createElement("br"));
      const list = isList(line.parentElement) ? line.parentElement! : null;
      if (list) {
        // the items after it go on in a list of their own
        const rest = document.createElement(list.tagName);
        while (line.nextSibling) rest.append(line.nextSibling);
        line.remove();
        if (rest.firstChild) list.after(rest);
        list.after(item);
        if (!list.firstElementChild) list.remove();
      } else line.replaceWith(item);
      if (item.tagName === "LI") {
        const home = document.createElement(next);
        item.replaceWith(home);
        home.append(item);
        // joins the lists around it, so numbers go on counting
        const { previousElementSibling: before, nextElementSibling: after } = home;
        if (after?.tagName === next) {
          home.append(...after.childNodes);
          after.remove();
        }
        if (before?.tagName === next) {
          before.append(...home.childNodes);
          home.remove();
        }
      }
      if (!reduce) item.animate?.([{ opacity: 0, transform: "translateX(-12px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    }
    document.getSelection()!.setBaseAndExtent(...pointOf(el, from), ...pointOf(el, to));
    changed();
  };

  const run = (tool: Tool) => {
    if (tool === link) {
      if (!range.current) back();
      setUrl(around("a")?.getAttribute("href") ?? "");
      setLinking(true);
      return;
    }
    back();
    if (tool.id === "undo" || tool.id === "redo") return time(tool.id === "undo");
    if (tool.command) document.execCommand(tool.command);
    else setBlock(tool.id);
    changed();
    sync();
  };

  const pick = (tool: Tool) => {
    const line = around("p");
    if (line) {
      line.replaceChildren(document.createElement("br"));
      document.getSelection()!.collapse(line, 0);
      sync(); // or run() would bring the old selection back
    }
    setSlash(null);
    run(tool);
  };

  const saveLink = (raw: string) => {
    const href = safeUrl(raw);
    if (raw.trim() && !href) return false;
    setLinking(false);
    back();
    const old = around("a");
    if (old) {
      const whole = document.createRange();
      whole.selectNodeContents(old);
      select(whole);
    }
    if (!href) document.execCommand("unlink");
    else if (document.getSelection()!.isCollapsed) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = raw.trim();
      document.execCommand("insertHTML", false, a.outerHTML);
    } else document.execCommand("createLink", false, href);
    changed();
    sync();
    return true;
  };

  const keys = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (menu && ["ArrowDown", "ArrowUp", "Enter", "Escape"].includes(e.key)) {
      e.preventDefault();
      if (e.key === "Enter") pick(options[row]);
      else if (e.key === "Escape") setSlash(null);
      else setRow((r) => (r + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
      return;
    }
    if (e.key === "Escape") return setBubble(null);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      e.stopPropagation(); // many sites open their search with it
      if (floats && !bubble) return; // there is nowhere to type the address
      run(link);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && ["z", "y"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      time(e.key.toLowerCase() === "z" && !e.shiftKey);
      return;
    }
    const heading = around("h1, h2, h3");
    if (heading && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") e.preventDefault();
    // on an empty heading or quote, Enter and Backspace go back to plain text
    const block = heading ?? around("blockquote");
    if (block && !block.textContent && (e.key === "Enter" || e.key === "Backspace")) {
      e.preventDefault();
      setBlock("P");
      sync();
    }
  };

  const tools = { active, linking, url, onRun: run, onLink: saveLink, onCancel: () => { setLinking(false); back(); } };
  const card = "rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl";
  const dockOpen = focused || linking;
  return (
    <div
      ref={root}
      style={field(color)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        setFocused(false);
        setLinking(false);
        setBubble(null);
        setSlash(null);
      }}
      className={cn("relative w-full rounded-2xl border bg-card text-card-foreground transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none", focused ? "border-ring ring-4 ring-ring/20" : "border-border", className)}
    >
      {variant === "toolbar" && (
        <div className="relative overflow-hidden rounded-t-2xl border-b border-border p-1.5">
          <Tools {...tools} groups={everything} />
        </div>
      )}

      <div className="relative">
        <AnimatePresence initial={false}>
          {empty && (
            <motion.p aria-hidden initial={{ opacity: 0, x: reduce ? 0 : 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : 12 }} transition={reduce ? still : { duration: 0.16 }} className="pointer-events-none absolute inset-x-5 top-4 truncate leading-7 text-muted-foreground">
              {placeholder}
            </motion.p>
          )}
        </AnimatePresence>
        <div
          ref={editor}
          contentEditable
          suppressHydrationWarning
          role="textbox"
          aria-multiline
          aria-label={label}
          aria-placeholder={placeholder}
          aria-controls={menu ? `${id}-menu` : undefined}
          aria-activedescendant={menu ? `${id}-${row}` : undefined}
          onInput={(e) => changed((e.nativeEvent as InputEvent).inputType)}
          onKeyDown={keys}
          onPointerDown={() => {
            pressing.current = true;
            setBubble(null);
          }}
          onPaste={(e) => {
            e.preventDefault();
            const html = clean(e.clipboardData.getData("text/html"));
            if (html) document.execCommand("insertHTML", false, html);
            else document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
          }}
          className={cn(
            "min-h-44 px-5 py-4 leading-7 break-words outline-none",
            variant === "dock" && "pb-20",
            "[&_:is(h1,h2)]:mt-3 [&_:is(h1,h2)]:mb-1 [&_:is(h1,h2)]:text-2xl [&_:is(h1,h2,h3)]:font-semibold [&_:is(h1,h2,h3)]:tracking-tight [&_h3]:mt-2 [&_h3]:text-lg [&>:first-child]:mt-0",
            "[&_:is(ul,ol)]:my-1 [&_:is(ul,ol)]:pl-6 [&_ol]:list-decimal [&_ul]:list-disc [&_li]:pl-1 [&_li]:marker:text-muted-foreground",
            "[&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4",
          )}
        />
      </div>

      {variant === "dock" && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center">
          <motion.div initial={false} animate={{ width: dockOpen ? "auto" : 44 }} transition={reduce ? still : { type: "spring", stiffness: 300, damping: 27 }} className={cn(card, "pointer-events-auto relative h-11 max-w-full overflow-hidden rounded-full")}>
            <motion.div inert={!dockOpen} initial={false} animate={{ opacity: dockOpen ? 1 : 0, scale: dockOpen || reduce ? 1 : 0.8 }} transition={reduce ? still : { duration: 0.2, delay: dockOpen ? 0.08 : 0 }} className="nowrap w-max max-w-full overflow-x-auto px-2 py-[3px] [scrollbar-width:none]">
              <Tools {...tools} groups={everything} />
            </motion.div>
            <motion.button type="button" aria-label="Write" inert={dockOpen} onMouseDown={hold} onClick={back} initial={false} animate={{ opacity: dockOpen ? 0 : 1, rotate: dockOpen && !reduce ? 90 : 0 }} transition={reduce ? still : { duration: 0.2 }} className={cn("absolute top-0 left-0 grid size-[42px] cursor-pointer place-items-center rounded-full", dockOpen && "pointer-events-none", focusRing)}>
              <Type aria-hidden className="size-4" />
            </motion.button>
          </motion.div>
        </div>
      )}

      <AnimatePresence>
        {bubble && !slash && (
          // the outer box moves along with the selection, the inner one pops
          <motion.div key="bubble" initial={{ x: bubble.x, y: bubble.y }} animate={{ x: bubble.x, y: bubble.y }} transition={reduce ? still : spring} className="absolute top-0 left-0 z-30 w-0">
            <motion.div
              initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.8, transition: { duration: reduce ? 0 : 0.12 } }}
              transition={reduce ? still : { type: "spring", stiffness: 480, damping: 25, opacity: { duration: 0.1 } }}
              ref={(el) => {
                // stays inside the editor, however close to its side the selection is
                if (!el) return;
                const room = root.current!.offsetWidth;
                el.style.maxWidth = `${room - 8}px`;
                const half = el.offsetWidth / 2;
                el.style.left = `${Math.max(half + 4, Math.min(room - half - 4, bubble.x)) - bubble.x - half}px`;
              }}
              className={cn(card, "nowrap absolute w-max overflow-x-auto rounded-xl p-1 [scrollbar-width:none]", bubble.below ? "top-0 origin-top" : "bottom-0 origin-bottom")}
            >
              <Tools {...tools} groups={forSelection} />
            </motion.div>
          </motion.div>
        )}
        {menu && slash && (
          <motion.ul
            key="menu"
            id={`${id}-menu`}
            role="listbox"
            aria-label="Blocks"
            initial={{ opacity: 0, scale: reduce ? 1 : 0.85, y: reduce ? 0 : slash.below ? -8 : 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: reduce ? 1 : 0.92, transition: { duration: reduce ? 0 : 0.1 } }}
            transition={reduce ? still : { ...spring, opacity: { duration: 0.1 } }}
            style={{ left: slash.x, ...(slash.below ? { top: slash.y } : { bottom: `calc(100% - ${slash.y}px)` }) }}
            className={cn(card, "absolute z-30 w-56 p-1.5", slash.below ? "origin-top-left" : "origin-bottom-left")}
          >
            {options.map((tool, i) => (
              <motion.li
                key={tool.id}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === row}
                initial={{ opacity: 0, x: reduce ? 0 : -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={reduce ? still : { ...spring, delay: i * 0.03 }}
                onMouseDown={hold}
                onPointerMove={() => setRow(i)}
                onClick={() => pick(tool)}
                className="relative flex h-9 cursor-pointer items-center gap-3 px-2.5 text-sm [&_svg]:size-4"
              >
                {i === row && <motion.span layoutId={`${id}-row`} aria-hidden transition={reduce ? still : { type: "spring", stiffness: 600, damping: 40 }} className="absolute inset-0 rounded-lg bg-muted" />}
                <span aria-hidden className="relative text-muted-foreground">{tool.icon}</span>
                <span className="relative">{tool.label}</span>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
