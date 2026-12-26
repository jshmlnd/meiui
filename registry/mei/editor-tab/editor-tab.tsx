"use client";

import type { Editor as MonacoEditor, Monaco, OnMount } from "@monaco-editor/react";
import { X } from "lucide-react";
import { AnimatePresence, Reorder, useAnimate } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { FileIcon } from "@/registry/mei/file-icon/file-icon";
import { Glide } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: flat tabs with a line above the open one.
 * notch: the open tab is one piece with the editor.
 * pill: the open tab floats.
 * gooey: the open tab melts out of the editor.
 */
export type EditorTabVariant = "default" | "notch" | "pill" | "gooey";
export type EditorTabFile = {
  /** Differs for every file. Its ending sets the language and the icon. */
  name: string;
  /** What it starts with. Later changes come through onCodeChange. */
  code: string;
  /** A Monaco language id, where the ending doesn't tell. */
  language?: string;
  icon?: React.ReactNode;
};

export type EditorTabProps = {
  files: EditorTabFile[];
  /** The open file's name. */
  value?: string;
  /** The first file if left out. */
  defaultValue?: string;
  onValueChange?: (name: string) => void;
  onCodeChange?: (name: string, code: string) => void;
  /** Ctrl S or Cmd S. The file then counts as saved. */
  onSave?: (name: string, code: string) => void;
  /** Shows the close buttons. Take the file out of `files` here; `unsaved` tells whether changes would be lost. */
  onClose?: (name: string, unsaved: boolean) => void;
  /** Gets the names in their new order after a tab was dragged, or moved with Alt and an arrow key. */
  onOrderChange?: (names: string[]) => void;
  /** Waits with loading Monaco until the pointer or the keyboard reaches the editor. Until then it is plain text. */
  lazy?: boolean;
  /** Any of Monaco's own options, such as { readOnly: true, minimap: { enabled: true } }. */
  options?: React.ComponentProps<typeof MonacoEditor>["options"];
  /** How big the tabs and the code are. */
  size?: Size;
  variant?: EditorTabVariant;
  /** Any CSS color for the line, the caret and the selection. */
  color?: string;
  /** Merged onto the whole. Set its height here. */
  className?: string;
};
type Loaded = { Editor: typeof MonacoEditor };

const spring = { type: "spring" as const, stiffness: 420, damping: 34 };
const still = { duration: 0 };
const FONT = { sm: 12, md: 13, lg: 15 };
const LINE = 20;
const GUTTER = 48;
const ears = "before:absolute before:right-full before:bottom-0 before:size-2.5 before:bg-[radial-gradient(circle_at_0_0,transparent_calc(var(--spacing)*2.5),var(--card)_calc(var(--spacing)*2.5+0.5px))] after:absolute after:bottom-0 after:left-full after:size-2.5 after:bg-[radial-gradient(circle_at_100%_0,transparent_calc(var(--spacing)*2.5),var(--card)_calc(var(--spacing)*2.5+0.5px))]";

/** Monaco only takes hex colors, so the browser works out what a CSS color comes to. */
function hexOf(box: HTMLElement, color: string) {
  const probe = box.appendChild(document.createElement("span"));
  probe.style.color = color;
  const pen = document.createElement("canvas").getContext("2d")!;
  pen.fillStyle = getComputedStyle(probe).color;
  probe.remove();
  pen.fillRect(0, 0, 1, 1);
  const rgba = [...pen.getImageData(0, 0, 1, 1).data];
  return { hex: `#${rgba.map((part) => part.toString(16).padStart(2, "0")).join("")}`, dark: rgba[0] * 0.3 + rgba[1] * 0.59 + rgba[2] * 0.11 < 128 };
}

function paintMonaco(monaco: Monaco, theme: string, box: HTMLElement) {
  const accent = "var(--tint, var(--foreground))";
  const mix = (color: string, share: number) => hexOf(box, `color-mix(in srgb, ${color} ${share}%, transparent)`).hex;
  const back = hexOf(box, "var(--card)");
  monaco.editor.defineTheme(theme, {
    base: back.dark ? "vs-dark" : "vs",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": back.hex,
      "editorGutter.background": back.hex,
      "editorCursor.foreground": hexOf(box, accent).hex,
      "editor.selectionBackground": mix(accent, 28),
      "editor.inactiveSelectionBackground": mix(accent, 16),
      "editor.lineHighlightBackground": mix("var(--foreground)", 5),
      "editor.lineHighlightBorder": "#00000000",
      "editorLineNumber.foreground": mix("var(--foreground)", 38),
      "editorLineNumber.activeForeground": hexOf(box, "var(--foreground)").hex,
      focusBorder: "#00000000",
    },
  });
}

/** Stands in while Monaco loads, and takes over where it can't be loaded. What is typed here is kept. */
function PlainEditor({ size, name, code, readOnly, onChange }: { size: Size; name: string; code: string; readOnly?: boolean; onChange: (code: string) => void }) {
  const [text, setText] = useState(code);
  return (
    <div className="absolute inset-0 flex overflow-auto pt-3 font-mono [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin]" style={{ fontSize: FONT[size], lineHeight: `${LINE * scaleOf[size]}px` }}>
      <div aria-hidden className="shrink-0 pr-3 text-right text-muted-foreground/70 select-none" style={{ width: GUTTER * scaleOf[size] }}>
        {text.split("\n").map((_, i) => <div key={i}>{i + 1}</div>)}
      </div>
      <textarea
        aria-label={name}
        value={text}
        readOnly={readOnly}
        wrap="off"
        rows={text.split("\n").length}
        spellCheck={false}
        autoCapitalize="off"
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value);
        }}
        className="block min-w-0 flex-1 resize-none self-start overflow-x-auto overflow-y-hidden bg-transparent whitespace-pre [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin] outline-none"
      />
    </div>
  );
}

/** Tabs of files over Microsoft's Monaco Editor, the one in VS Code. */
export function EditorTab({ files, value, defaultValue, onValueChange, onCodeChange, onSave, onClose, onOrderChange, lazy = false, options, variant = "default", size = "md", color, className }: EditorTabProps) {
  const reduce = useReducedMotion();
  const id = useId().replace(/[^a-z\d]/gi, "");
  const theme = `mei-${id}`;
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const monaco = useRef<Monaco | null>(null);
  const [code, slide] = useAnimate<HTMLDivElement>();
  const [loaded, setLoaded] = useState<Loaded>();
  const [ready, setReady] = useState(false);
  const [font, setFont] = useState("monospace");
  const [wanted, setWanted] = useState(!lazy);
  const [own, setOwn] = useState(defaultValue);
  const [order, setOrder] = useState<string[]>([]);
  const [dragged, setDragged] = useState<string>();
  const [place, setPlace] = useState(0);
  /** What was typed, and what was last saved, by file name. */
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});

  const names = files.map((file) => file.name);
  const sorted = [...order.filter((name) => names.includes(name)), ...names.filter((name) => !order.includes(name))];
  const asked = value ?? own;
  // once the open file is closed, the one that moves into its place opens
  const open = asked && sorted.includes(asked) ? asked : sorted[Math.min(place, sorted.length - 1)];
  const at = sorted.indexOf(open);
  if (at >= 0 && at !== place) setPlace(at);
  const file = files.find((f) => f.name === open);
  const textOf = (f: EditorTabFile) => texts[f.name] ?? f.code;
  const unsaved = files.filter((f) => textOf(f) !== (saved[f.name] ?? f.code)).map((f) => f.name);
  const readOnly = !!options?.readOnly;

  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    import("@monaco-editor/react")
      .then(async (module) => {
        await module.loader.init();
        if (gone || !code.current) return;
        // it measures its letters in a place that doesn't have the page's CSS variables
        setFont(getComputedStyle(code.current).fontFamily);
        setLoaded({ Editor: module.Editor });
      })
      .catch(() => {}); // offline or blocked: the plain editor stays
    return () => {
      gone = true;
    };
  }, [wanted, code]);

  // Monaco keeps a copy of its colors, so it is told when the theme changes
  useEffect(() => {
    if (!ready) return;
    const repaint = () => root.current && monaco.current && paintMonaco(monaco.current, theme, root.current);
    repaint();
    const observer = new MutationObserver(repaint);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => observer.disconnect();
  }, [ready, theme, color]);

  // a file that comes back later starts anew
  const listed = names.join("\n");
  const [known, setKnown] = useState(listed);
  if (known !== listed) {
    const keep = (map: Record<string, string>) => Object.fromEntries(Object.entries(map).filter(([name]) => names.includes(name)));
    setKnown(listed);
    setTexts(keep);
    setSaved(keep);
  }
  // Monaco only throws away the open file by itself
  useEffect(() => {
    const kept = listed.split("\n");
    for (const model of monaco.current?.editor.getModels() ?? []) if (model.uri.path.startsWith(`/${id}/`) && !kept.includes(model.uri.path.slice(id.length + 2))) model.dispose();
  }, [listed, id]);
  useEffect(() => () => monaco.current?.editor.getModels().forEach((model: { uri: { path: string }; dispose: () => void }) => model.uri.path.startsWith(`/${id}/`) && model.dispose()), [id]);

  const show = (name: string) => {
    if (name === open) return;
    const by = Math.sign(sorted.indexOf(name) - at);
    setOwn(name);
    onValueChange?.(name);
    if (!reduce && code.current) slide(code.current, { x: [by * 28, 0], opacity: [0.2, 1] }, { type: "spring", stiffness: 380, damping: 34 });
  };
  const type = (name: string, text: string) => {
    setTexts((now) => ({ ...now, [name]: text }));
    onCodeChange?.(name, text);
  };
  const close = (name: string) => onClose?.(name, unsaved.includes(name));
  const reorder = (next: string[]) => {
    setOrder(next);
    onOrderChange?.(next);
  };
  const keys = (e: React.KeyboardEvent, name: string) => {
    const i = sorted.indexOf(name);
    const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? sorted.length - 1 : -1;
    if (e.key === "Delete" && onClose) close(name);
    else if (to < 0 || !sorted[to] || to === i) return;
    else if (e.altKey) reorder(sorted.with(i, sorted[to]).with(to, name));
    else {
      show(sorted[to]);
      tabs.current?.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus();
    }
    e.preventDefault();
  };
  const mount: OnMount = () => setReady(true);

  const flat = variant === "default";
  const pill = variant === "pill";
  const gooey = variant === "gooey";
  return (
    <div
      ref={root}
      style={{ ...tint(color), ...sized(size) }}
      onPointerEnter={() => setWanted(true)}
      onFocus={() => setWanted(true)}
      onKeyDown={(e) => {
        if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== "s" || !file) return;
        e.preventDefault();
        setSaved((now) => ({ ...now, [file.name]: textOf(file) }));
        onSave?.(file.name, textOf(file));
      }}
      className={cn("flex h-80 w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-muted text-sm text-foreground", className)}
    >
      <Reorder.Group
        ref={tabs}
        as="div"
        axis="x"
        values={sorted}
        onReorder={reorder}
        role="tablist"
        aria-label="Open files"
        className={cn("relative flex shrink-0 overflow-x-auto overflow-y-hidden [scrollbar-width:none]", flat ? "h-9" : "h-11 gap-1 px-5.5 pt-1.5", pill && "px-1.5 pb-1.5")}
      >
        <Glide
          on={dragged ? null : open}
          gooey={gooey && !reduce}
          watch={sorted.join("\n")}
          className={cn(
            "bg-card",
            flat && "border-x border-border before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-(--tint,var(--foreground))",
            variant === "notch" && ["top-1.5 rounded-t-xl", ears],
            pill && "inset-y-1.5 rounded-xl shadow-md shadow-black/20",
            gooey && "top-1.5 -bottom-1 rounded-xl",
          )}
        >
          {gooey && <span className="absolute inset-x-0 -bottom-3 h-3.5 bg-card" />}
        </Glide>
        <AnimatePresence initial={false} mode="popLayout">
          {sorted.map((name) => {
            const f = files.find((other) => other.name === name)!;
            const on = name === open;
            const changed = unsaved.includes(name);
            return (
              <Reorder.Item
                key={name}
                as="div"
                value={name}
                role="presentation"
                data-glide={name}
                initial={reduce ? false : { opacity: 0, y: 14, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.8, transition: { duration: reduce ? 0 : 0.14 } }}
                transition={reduce ? still : spring}
                whileDrag={{ zIndex: 10 }}
                onDragStart={() => {
                  setDragged(name);
                  show(name);
                }}
                onDragEnd={() => setDragged(undefined)}
                onAuxClick={(e) => e.button === 1 && onClose && close(name)}
                className={cn("group/tab relative flex shrink-0 items-center rounded-lg transition-colors", on ? "text-card-foreground" : "text-muted-foreground hover:text-foreground", dragged === name && "bg-card shadow-lg shadow-black/30")}
              >
                <button
                  type="button"
                  role="tab"
                  id={`${id}-${name}`}
                  aria-selected={on}
                  aria-controls={`${id}-code`}
                  aria-label={changed ? `${name}, unsaved` : name}
                  tabIndex={on ? 0 : -1}
                  onClick={() => show(name)}
                  onKeyDown={(e) => keys(e, name)}
                  className={cn("flex h-full cursor-pointer items-center gap-2 rounded-lg pl-3 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_svg]:size-4", onClose ? "pr-1" : "pr-3")}
                >
                  {f.icon ?? <FileIcon name={name} />}
                  {name.split("/").pop()}
                  {!onClose && changed && <span aria-hidden className="size-2 rounded-full bg-current" />}
                </button>
                {onClose && (
                  <button type="button" tabIndex={-1} aria-label={`Close ${name}`} onClick={() => close(name)} className="mr-1.5 grid size-6 cursor-pointer place-items-center rounded-md outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring">
                    {/* the dot of an unsaved file turns into the cross under the pointer */}
                    <span aria-hidden className={cn("col-start-1 row-start-1 size-2 rounded-full bg-current transition-transform duration-200 group-hover/tab:scale-0 motion-reduce:transition-none", !changed && "scale-0")} />
                    <X aria-hidden className={cn("col-start-1 row-start-1 size-3.5 transition duration-200 group-hover/tab:scale-100 group-hover/tab:rotate-0 group-hover/tab:opacity-100 motion-reduce:transition-none", changed ? "scale-0 -rotate-90" : on ? "opacity-70" : "opacity-0 pointer-coarse:opacity-70")} />
                  </button>
                )}
              </Reorder.Item>
            );
          })}
        </AnimatePresence>
      </Reorder.Group>
      <div
        id={`${id}-code`}
        role="tabpanel"
        aria-labelledby={file && `${id}-${file.name}`}
        className={cn("relative min-h-0 flex-1 overflow-hidden bg-card", variant === "notch" && "rounded-t-xl", pill && "mx-1.5 mb-1.5 rounded-xl")}
      >
        {file ? (
          <div ref={code} className="absolute inset-0 font-mono">
            {loaded && (
              <loaded.Editor
                path={`file:///${id}/${file.name}`}
                defaultValue={textOf(file)}
                language={file.language}
                theme={theme}
                loading={null}
                beforeMount={(instance) => {
                  monaco.current = instance;
                  if (root.current) paintMonaco(instance, theme, root.current);
                  // a file on its own can't find its imports, so only its spelling is checked
                  const { typescript } = instance.languages as { typescript?: Record<"typescriptDefaults" | "javascriptDefaults", { setDiagnosticsOptions: (options: object) => void }> };
                  typescript?.typescriptDefaults?.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false });
                }}
                onMount={mount}
                onChange={(text) => type(file.name, text ?? "")}
                options={{
                  fontSize: FONT[size], lineHeight: LINE * scaleOf[size], fontFamily: font,
                  minimap: { enabled: false }, folding: false, glyphMargin: false, lineNumbersMinChars: 3, lineDecorationsWidth: 14 * scaleOf[size],
                  padding: { top: 12 * scaleOf[size], bottom: 12 * scaleOf[size] }, scrollBeyondLastLine: false, overviewRulerLanes: 0, renderLineHighlight: "all",
                  smoothScrolling: !reduce, cursorBlinking: reduce ? "solid" : "smooth", cursorSmoothCaretAnimation: reduce ? "off" : "on",
                  fixedOverflowWidgets: true, scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 }, ariaLabel: file.name,
                  ...options,
                }}
              />
            )}
            {!ready && <PlainEditor key={file.name} size={size} name={file.name} code={textOf(file)} readOnly={readOnly} onChange={(text) => type(file.name, text)} />}
          </div>
        ) : (
          <p className="grid h-full place-items-center text-muted-foreground">No file is open</p>
        )}
      </div>
    </div>
  );
}
