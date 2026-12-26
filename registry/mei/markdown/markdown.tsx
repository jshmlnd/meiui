"use client";

import { ChevronRight } from "lucide-react";
import { lexer, type Token, type Tokens } from "marked";
import { AnimatePresence, motion } from "motion/react";
import { createContext, Fragment, useContext, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { CodeRendering } from "@/registry/mei/code-rendering/code-rendering";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: the size of a chat message.
 * article: larger, for reading, with lines that draw themselves under the headings.
 * fold: headings open and close what is below them.
 * cards: every heading starts a card, which springs in.
 * terminal: one size of letters, with the signs left in front of the headings.
 */
export type MarkdownVariant = "default" | "article" | "fold" | "cards" | "terminal";

export type MarkdownProps = {
  /** The Markdown. HTML in it is shown as text, never run. */
  text: string;
  /** More is still coming: new words fade in. */
  streaming?: boolean;
  /** Shows pictures. Off, they are links: for text you did not write, a picture's address can send away what is in it. */
  images?: boolean;
  /** What a # becomes. 2 fits a page that has its own h1. */
  topLevel?: 1 | 2 | 3 | 4;
  /** How big the letters and the room between them are. */
  size?: Size;
  variant?: MarkdownVariant;
  /** Any CSS color for links, list marks, checks and lines. */
  color?: string;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 340, damping: 30 };
const still = { duration: 0 };
const Look = createContext({ streaming: false, images: false, topLevel: 2, variant: "default" as MarkdownVariant, size: undefined as Size | undefined, reduce: false });

const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–", rarr: "→", larr: "←", times: "×", middot: "·", bull: "•" };
const point = (code: number) => (code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "\ufffd");
const plain = (text: string) => text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w+));/gi, (all, dec, hex, name) => (dec ? point(+dec) : hex ? point(parseInt(hex, 16)) : (named[name] ?? all)));

/** Only addresses that open a page or a message: no javascript: or data:. */
const safe = (href: string) => {
  try {
    return ["https:", "http:", "mailto:", "tel:"].includes(new URL(href, "https://a.invalid").protocol) ? href : undefined;
  } catch {
    return undefined;
  }
};

function Words({ text }: { text: string }) {
  const { streaming, reduce } = useContext(Look);
  // words that were there from the start don't move, and each one keeps its place as more come
  const [animated] = useState(streaming && !reduce);
  if (!animated) return text;
  return text.split(/(\s+)/).map((word, i) => (/^\s*$/.test(word) ? word : <motion.span key={i} initial={{ opacity: 0, filter: "blur(5px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.35 }}>{word}</motion.span>));
}

function Anchor({ href, children }: { href: string; children: React.ReactNode }) {
  const to = safe(href);
  if (!to) return children;
  return <a href={to} {...(/^(https?:)?\/\//i.test(to) && { target: "_blank", rel: "noopener noreferrer nofollow" })} className="rounded-sm bg-[linear-gradient(currentColor,currentColor)] bg-size-[100%_1px] bg-bottom-left bg-no-repeat font-medium text-(--tint,var(--foreground)) outline-none transition-[background-size] duration-300 hover:bg-size-[0%_1px] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">{children}</a>;
}

function Inline({ tokens = [] }: { tokens?: Token[] }) {
  const { images } = useContext(Look);
  return tokens.map((token, i) => {
    const inner = "tokens" in token && token.tokens ? <Inline tokens={token.tokens} /> : null;
    switch (token.type) {
      case "strong": return <strong key={i} className="font-semibold">{inner}</strong>;
      case "em": return <em key={i}>{inner}</em>;
      case "del": return <del key={i} className="opacity-60">{inner}</del>;
      case "codespan": return <code key={i} className="rounded-md bg-foreground/10 px-1.5 py-0.5 font-mono text-[0.88em] break-words">{token.text}</code>;
      case "br": return <br key={i} />;
      case "link": return <Anchor key={i} href={token.href}>{inner}</Anchor>;
      // eslint-disable-next-line @next/next/no-img-element -- any address can be in the text
      case "image": return images && safe(token.href) ? <img key={i} src={token.href} alt={plain(token.text)} loading="lazy" className="my-1 h-auto max-w-full rounded-xl" /> : <Anchor key={i} href={token.href}>{plain(token.text) || "Picture"}</Anchor>;
      case "checkbox": return null;
      case "html": return /^<br\s*\/?>/i.test(token.raw) ? <br key={i} /> : token.raw.startsWith("<!--") ? null : <Fragment key={i}>{token.raw}</Fragment>;
      default: return inner ? <Fragment key={i}>{inner}</Fragment> : <Words key={i} text={token.type === "escape" ? token.text : plain("text" in token ? token.text : token.raw)} />;
    }
  });
}

function Tick({ on }: { on: boolean }) {
  const { reduce } = useContext(Look);
  return (
    <span role="img" aria-label={on ? "Done" : "Not done"} className={cn("mt-[calc((1lh-1.05em)/2)] grid size-[1.05em] shrink-0 place-items-center rounded-[0.3em] border transition-colors", on ? "border-transparent bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))" : "border-foreground/30")}>
      <svg aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[0.75em]">
        {on && <motion.path d="M2.5 6.2 5 8.7l4.5-5.2" initial={reduce ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 0.3, delay: 0.15 }} />}
      </svg>
    </span>
  );
}

const sizes = { default: ["text-xl", "text-lg", "text-base"], article: ["text-4xl", "text-2xl", "text-xl"], terminal: ["", "", ""] };

function Heading({ token }: { token: Tokens.Heading }) {
  const { topLevel, variant, reduce } = useContext(Look);
  const Tag = `h${Math.min(6, token.depth + topLevel - 1)}` as "h2";
  const size = sizes[variant === "article" || variant === "terminal" ? variant : "default"][token.depth - 1] ?? "text-[1em]";
  return (
    <Tag className={cn("relative font-semibold tracking-tight text-balance not-first:mt-2", size, variant === "article" && token.depth < 3 && "pb-2 not-first:mt-6")}>
      {variant === "terminal" && <span aria-hidden className="text-(--tint,var(--muted-foreground))">{"#".repeat(token.depth)} </span>}
      <Inline tokens={token.tokens} />
      {variant === "article" && token.depth < 3 && <motion.span aria-hidden initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }} className="absolute inset-x-0 bottom-0 h-px origin-left bg-(--tint,var(--border))" />}
    </Tag>
  );
}

function Block({ token }: { token: Token }) {
  const { variant, size } = useContext(Look);
  switch (token.type) {
    case "space": case "def": return null;
    case "heading": return <Heading token={token as Tokens.Heading} />;
    case "paragraph": return <p className="break-words"><Inline tokens={token.tokens} /></p>;
    case "code": {
      const [language, ...name] = (token.lang ?? "").split(/\s+/);
      return <CodeRendering code={token.text} language={language} title={name.find((part: string) => /^[\w./-]+\.\w+$/.test(part))} lineNumbers={false} size={size} className={variant === "terminal" ? "rounded-lg" : "rounded-xl"} />;
    }
    case "blockquote": return <blockquote className="grid gap-3 border-l-2 border-(--tint,var(--border)) pl-4 text-muted-foreground"><Blocks tokens={token.tokens ?? []} /></blockquote>;
    case "hr": return <hr className="border-border" />;
    case "list": {
      const list = token as Tokens.List;
      const Tag = list.ordered ? "ol" : "ul";
      return (
        <Tag start={list.ordered && list.start !== 1 ? Number(list.start) : undefined} className={cn("grid", list.loose ? "gap-3" : "gap-1.5")}>
          {list.items.map((item, i) => (
            <li key={i} className="flex gap-2.5">
              {item.task ? <Tick on={!!item.checked} /> : <span aria-hidden className={cn("shrink-0 text-(--tint,var(--muted-foreground))", list.ordered && "min-w-[1.2em] text-right tabular-nums")}>{list.ordered ? `${Number(list.start || 1) + i}.` : variant === "terminal" ? "-" : "•"}</span>}
              <div className={cn("grid min-w-0 flex-1 gap-1.5", item.task && item.checked && "text-muted-foreground")}><Blocks tokens={item.tokens} /></div>
            </li>
          ))}
        </Tag>
      );
    }
    case "table": {
      const table = token as Tokens.Table;
      const cell = (one: Tokens.TableCell) => ({ textAlign: one.align ?? undefined });
      return (
        <div tabIndex={0} role="region" aria-label="Table" className="overflow-x-auto rounded-xl border border-border outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring">
          <table className="w-full border-collapse text-[0.93em]">
            <thead className="bg-foreground/5"><tr>{table.header.map((one, i) => <th key={i} scope="col" style={cell(one)} className="px-3 py-2 text-left font-semibold"><Inline tokens={one.tokens} /></th>)}</tr></thead>
            <tbody>{table.rows.map((row, r) => <tr key={r} className="border-t border-border transition-colors hover:bg-foreground/4">{row.map((one, i) => <td key={i} style={cell(one)} className="px-3 py-2 align-top"><Inline tokens={one.tokens} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    }
    case "text": return <div className="min-w-0 break-words">{"tokens" in token && token.tokens ? <Inline tokens={token.tokens} /> : <Inline tokens={[token]} />}</div>;
    case "checkbox": return null;
    default: return token.raw.startsWith("<!--") ? null : <p className="break-words whitespace-pre-wrap">{token.raw.trim()}</p>;
  }
}

const Blocks = ({ tokens }: { tokens: Token[] }) => tokens.map((token, i) => <Block key={i} token={token} />);

/** A heading and what is below it, which opens and closes. */
function Fold({ head, rest }: { head: Tokens.Heading; rest: Token[] }) {
  const { reduce } = useContext(Look);
  const [open, setOpen] = useState(true);
  return (
    <section className="grid not-first:mt-2">
      {/* the heading holds the button, so it stays a heading for screen readers */}
      <div className="relative">
        <button type="button" aria-expanded={open} aria-label={`${open ? "Close" : "Open"} ${plain(head.text)}`} onClick={() => setOpen(!open)} className="peer absolute inset-0 z-10 cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        <div className="flex items-center gap-1.5 [&>*]:mt-0!">
          <motion.span aria-hidden initial={false} animate={{ rotate: open ? 90 : 0 }} transition={reduce ? still : { type: "spring", stiffness: 420, damping: 18 }} className="flex text-(--tint,var(--muted-foreground))"><ChevronRight className="size-4" /></motion.span>
          <Heading token={head} />
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && rest.length > 0 && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={reduce ? still : spring} className="overflow-hidden">
            <div className="ml-[calc(var(--spacing)*2-1px)] grid gap-3 border-l border-border pt-2 pl-[calc(var(--spacing)*4-1px)]"><Blocks tokens={rest} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/** Markdown as components. It takes unfinished text too, so an answer can be shown while it comes in. */
export function Markdown({ text, streaming = false, images = false, topLevel = 2, variant = "default", size, color, className }: MarkdownProps) {
  const reduce = useReducedMotion();
  const tokens = useMemo(() => lexer(text).filter((token) => token.type !== "space"), [text]);
  const look = useMemo(() => ({ streaming, images, topLevel, variant, size, reduce }), [streaming, images, topLevel, variant, size, reduce]);
  const split = variant === "fold" || variant === "cards";
  // a part is a large heading with all that comes before the next one
  const parts: { head?: Tokens.Heading; rest: Token[] }[] = [];
  if (split)
    for (const token of tokens) {
      if (token.type === "heading" && token.depth < 4) parts.push({ head: token as Tokens.Heading, rest: [] });
      else if (parts.length) parts.at(-1)!.rest.push(token);
      else parts.push({ rest: [token] });
    }
  return (
    <Look value={look}>
      <div style={{ ...tint(color), ...sized(size) }} className={cn("grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-3 text-sm leading-relaxed text-foreground", variant === "article" && "max-w-prose gap-4 text-[calc(var(--text-sm)+2px)] leading-7", variant === "terminal" && "font-mono text-[calc(var(--text-sm)-1px)]", className)}>
        {!split && <Blocks tokens={tokens} />}
        {split && parts.map(({ head, rest }, i) =>
          variant === "fold" ? (head ? <Fold key={i} head={head} rest={rest} /> : <Blocks key={i} tokens={rest} />) : (
            <motion.section key={i} initial={reduce ? false : { opacity: 0, y: 24, scale: 0.97 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }} transition={{ ...spring, delay: Math.min(i, 4) * 0.07 }} className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl border border-border bg-card p-4">
              {head && <Heading token={head} />}
              <Blocks tokens={rest} />
            </motion.section>
          ),
        )}
        {variant === "terminal" && streaming && <span aria-hidden className="h-4 w-2 animate-pulse bg-(--tint,var(--foreground))" />}
      </div>
    </Look>
  );
}
