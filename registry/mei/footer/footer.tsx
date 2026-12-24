"use client";

import * as React from "react";
import { AnimatePresence, motion, useAnimate, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

export type FooterLink = { label: string; href: string; /** Small pill after the label, e.g. "New". */ badge?: string };
export type FooterColumn = { title: string; links: FooterLink[] };
export type FooterSocial = { label: string; href: string; icon: React.ReactNode };
export type FooterVariant = "columns" | "minimal" | "centered" | "newsletter" | "wordmark";

export type FooterProps = {
  variant?: FooterVariant;
  /** Logo or name. */
  brand?: React.ReactNode;
  /** Short text under the brand. Not shown in `minimal`. */
  description?: React.ReactNode;
  /** Link groups for `columns`, `newsletter` and `wordmark`. */
  columns?: FooterColumn[];
  /** The main links of `minimal` and `centered`; the small print links of the others. */
  links?: FooterLink[];
  socials?: FooterSocial[];
  copyright?: React.ReactNode;
  /** `wordmark`: the word in giant letters. */
  wordmark?: string;
  /** `newsletter`: heading and text beside the email field. */
  newsletterTitle?: string;
  newsletterDescription?: string;
  /** `newsletter`: called with a valid email. Return a promise to show its progress; reject it to show an error. */
  onSubscribe?: (email: string) => unknown;
  /** Any CSS color for badges, the subscribe button and the lit wordmark letters. Follows the theme when left out. */
  accent?: string;
  /** Corner radius in px; 0 for a footer that spans the page. */
  radius?: number;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 420, damping: 32 };
const still = { duration: 0 };
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Fades up once it scrolls into view; `order` staggers neighbours. */
function Reveal({ order = 0, ...props }: { order?: number } & React.ComponentProps<typeof motion.div>) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={reduce ? still : { type: "spring", stiffness: 260, damping: 30, delay: order * 0.06 }}
      {...props}
    />
  );
}

function TextLink({ link, className }: { link: FooterLink; className?: string }) {
  return (
    <a href={link.href} className={cn("group/link inline-flex items-center gap-2 rounded-sm text-muted-foreground transition-colors hover:text-foreground motion-reduce:transition-none", focus, className)}>
      {/* the underline draws in from the left and leaves to the right */}
      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:100%_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-300 group-hover/link:bg-[length:100%_1px] group-hover/link:bg-[position:0_100%] motion-reduce:transition-none">{link.label}</span>
      {link.badge && <span className="rounded-full bg-[color-mix(in_oklab,var(--ft,var(--foreground))_14%,transparent)] px-1.5 py-0.5 text-[10px] leading-none font-semibold text-[var(--ft,var(--foreground))]">{link.badge}</span>}
    </a>
  );
}

function LinkRow({ links, className }: { links: FooterLink[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-2", className)}>
      {links.map((link) => <li key={link.label}><TextLink link={link} /></li>)}
    </ul>
  );
}

function Socials({ socials, className }: { socials: FooterSocial[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-2", className)}>
      {socials.map((s) => (
        <li key={s.label}>
          <a href={s.href} aria-label={s.label} className={cn("group/social flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground motion-reduce:transition-none [&_svg]:size-4", focus)}>
            {/* on hover the icon rolls out at the top as its copy comes in below */}
            <span aria-hidden className="h-4 overflow-hidden">
              <span className="flex flex-col transition-transform duration-300 ease-out group-hover/social:-translate-y-1/2 motion-reduce:transition-none">
                <span className="flex">{s.icon}</span>
                <span className="flex">{s.icon}</span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const messages = { idle: "", busy: "", done: "Thanks, you're on the list.", invalid: "Enter a valid email.", failed: "That didn't work. Try again." };

function Newsletter({ title = "Stay in the loop", description = "New components and updates, about once a month.", radius, onSubscribe }: { title?: string; description?: string; radius: number; onSubscribe?: FooterProps["onSubscribe"] }) {
  const reduce = useReducedMotion();
  const id = React.useId();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [state, setState] = React.useState<keyof typeof messages>("idle");
  const running = React.useRef(false); // ref, not state: a second submit can land before the re-render
  const bad = state === "invalid" || state === "failed";

  React.useEffect(() => {
    if (state !== "done") return;
    const timer = setTimeout(() => setState("idle"), 3000);
    return () => clearTimeout(timer);
  }, [state]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (running.current) return;
    const form = e.currentTarget;
    const refuse = (why: "invalid" | "failed") => {
      setState(why);
      if (!reduce) animate(scope.current, { x: [0, -6, 6, -4, 4, 0] }, { duration: 0.35 });
    };
    const input = form.elements.namedItem("email") as HTMLInputElement;
    if (!input.checkValidity()) return refuse("invalid");
    running.current = true;
    setState("busy");
    try {
      await onSubscribe?.(input.value.trim());
      setState("done");
      form.reset();
    } catch {
      refuse("failed");
    } finally {
      running.current = false;
    }
  };

  const Icon = state === "busy" ? LoaderCircle : state === "done" ? Check : ArrowRight;
  const inner = Math.max(0, Math.min(radius, 16) - 4);
  return (
    <div className="grid grid-cols-1 items-center gap-5 border-b border-border pb-6 @lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] @lg:gap-8">
      <Reveal>
        <p className="text-lg font-semibold tracking-tight text-balance">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground text-pretty">{description}</p>
      </Reveal>
      <Reveal order={1}>
        <form noValidate onSubmit={submit}>
          <label htmlFor={id} className="sr-only">Email</label>
          <div ref={scope} style={{ borderRadius: Math.min(radius, 16) }} className={cn("flex h-12 items-center border bg-background p-1 transition-colors focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none", bad ? "border-destructive" : "border-border")}>
            <input id={id} name="email" type="email" required autoComplete="email" placeholder="you@example.com" aria-invalid={state === "invalid" || undefined} aria-describedby={`${id}-message`} onChange={() => bad && setState("idle")} className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground" />
            <button type="submit" aria-disabled={state === "busy" || undefined} style={{ borderRadius: inner }} className={cn("group/sub flex h-full shrink-0 cursor-pointer items-center gap-2 bg-[var(--ft,var(--primary))] px-4 text-sm font-semibold text-[var(--ft-fg,var(--primary-foreground))] transition-[filter] hover:brightness-90 motion-reduce:transition-none", focus)}>
              {/* only the arrow in very narrow footers, to leave room for the address */}
              <span className="sr-only @xs:not-sr-only">Subscribe</span>
              <span aria-hidden className="relative flex size-4 overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={state === "busy" || state === "done" ? state : "idle"} className="flex" initial={{ x: "-100%", opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: "100%", opacity: 0 }} transition={reduce ? still : spring}>
                    <Icon className={cn("size-4", state === "busy" && "animate-spin motion-reduce:animate-none")} />
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>
          </div>
          {/* always there, so the message never moves the page and screen readers hear it change */}
          <p id={`${id}-message`} role="status" className={cn("mt-1.5 min-h-4 px-1 text-xs", bad ? "text-destructive" : "text-muted-foreground")}>{messages[state]}</p>
        </form>
      </Reveal>
    </div>
  );
}

function Letter({ char, order, pointer }: { char: string; order: number; pointer: MotionValue<number> }) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLSpanElement>(null);
  // 1 under the pointer, 0 from about one and a half letters away
  const near = useSpring(useTransform(pointer, (x) => {
    const box = ref.current?.getBoundingClientRect();
    return box ? Math.max(0, 1 - Math.abs(x - box.x - box.width / 2) / (box.height * 0.9)) : 0;
  }), { stiffness: 260, damping: 26 });
  const y = useTransform(near, (n) => (reduce ? "0em" : `${n * -0.08}em`));
  const opacity = useTransform(near, [0, 1], [0.14, 1]);
  return (
    <motion.span ref={ref} className="block" initial={reduce ? false : { y: "60%", opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} transition={reduce ? still : { type: "spring", stiffness: 200, damping: 24, delay: 0.15 + order * 0.05 }}>
      <motion.span className="block whitespace-pre text-[var(--ft,var(--foreground))]" style={{ y, opacity }}>{char}</motion.span>
    </motion.span>
  );
}

/** The name in letters as wide as the footer; they light up and rise near the pointer. */
function Wordmark({ text }: { text: string }) {
  const row = React.useRef<HTMLDivElement>(null);
  const pointer = useMotionValue(-1e4);
  const [width, setWidth] = React.useState(text.length * 0.6); // of the word, in em; a guess until measured
  React.useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => {
      if (!live || !row.current) return;
      const letters = Array.from(row.current.children) as HTMLElement[];
      const total = letters.reduce((sum, el) => sum + el.offsetWidth, 0) / parseFloat(getComputedStyle(row.current).fontSize);
      if (total) setWidth(total);
    });
    return () => { live = false; };
  }, [text]);
  return (
    <div aria-hidden className="@container mt-8" onPointerMove={(e) => e.pointerType === "mouse" && pointer.set(e.clientX)} onPointerLeave={() => pointer.set(-1e4)}>
      <div ref={row} style={{ fontSize: `${97 / width}cqw` }} className="-mb-[0.08em] flex justify-between pt-[0.1em] leading-[0.85] font-bold select-none [mask-image:linear-gradient(black_45%,transparent)]">
        {Array.from(text, (char, i) => <Letter key={i} char={char} order={i} pointer={pointer} />)}
      </div>
    </div>
  );
}

/** A page footer in five layouts, from a single row to link columns over a giant wordmark. */
export function Footer({ variant = "columns", brand, description, columns = [], links = [], socials = [], copyright, wordmark, newsletterTitle, newsletterDescription, onSubscribe, accent, radius = 24, className }: FooterProps) {
  const root = {
    style: {
      borderRadius: radius,
      // black or white text, whichever reads better on the color
      ...(accent && { "--ft": accent, "--ft-fg": `oklch(from ${accent} clamp(0, (0.68 - l) * 1000, 1) 0 0)` }),
    } as React.CSSProperties,
    className: cn("@container w-full overflow-hidden border border-border bg-card text-sm text-card-foreground shadow-sm", className),
  };
  const name = brand && <div className="flex items-center text-base font-semibold">{brand}</div>;

  if (variant === "minimal")
    return (
      <footer {...root}>
        <div className="flex flex-col items-center gap-5 px-6 py-5 @xl:flex-row @xl:justify-between">
          <Reveal className="flex shrink-0 flex-col items-center gap-1 @xl:items-start">
            {name}
            {copyright && <p className="text-xs text-muted-foreground">{copyright}</p>}
          </Reveal>
          {links.length > 0 && <Reveal order={1}><nav aria-label="Footer"><LinkRow links={links} className="justify-center" /></nav></Reveal>}
          {socials.length > 0 && <Reveal order={2} className="shrink-0"><Socials socials={socials} /></Reveal>}
        </div>
      </footer>
    );

  if (variant === "centered")
    return (
      <footer {...root}>
        <div className="flex flex-col items-center gap-6 px-6 py-10 text-center">
          {(name || description) && (
            <Reveal className="grid max-w-sm justify-items-center gap-2">
              {name}
              {description && <p className="text-muted-foreground text-balance">{description}</p>}
            </Reveal>
          )}
          {links.length > 0 && <Reveal order={1}><nav aria-label="Footer"><LinkRow links={links} className="justify-center" /></nav></Reveal>}
          {socials.length > 0 && <Reveal order={2}><Socials socials={socials} className="justify-center" /></Reveal>}
          {copyright && <Reveal order={3} className="text-xs text-muted-foreground">{copyright}</Reveal>}
        </div>
      </footer>
    );

  const word = variant === "wordmark" ? (wordmark ?? (typeof brand === "string" ? brand : "")) : "";
  return (
    <footer {...root}>
      <div className={cn("px-6 pt-8 @lg:px-8", !word && "pb-6")}>
        {variant === "newsletter" && <Newsletter title={newsletterTitle} description={newsletterDescription} radius={radius} onSubscribe={onSubscribe} />}
        <div className={cn("grid grid-cols-1 gap-8 @lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @lg:gap-8", variant === "newsletter" && "pt-8")}>
          <Reveal className="flex flex-col items-start gap-3">
            {name}
            {description && <p className="max-w-xs text-muted-foreground text-pretty">{description}</p>}
            {socials.length > 0 && <Socials socials={socials} className="mt-1" />}
          </Reveal>
          {columns.length > 0 && (
            <nav aria-label="Footer" className="grid grid-cols-[repeat(auto-fit,minmax(6.25rem,1fr))] gap-x-4 gap-y-8">
              {columns.map((column, i) => (
                <Reveal key={column.title} order={i + 1}>
                  <p className="font-semibold">{column.title}</p>
                  <ul aria-label={column.title} className="mt-3 grid gap-2">
                    {column.links.map((link) => <li key={link.label}><TextLink link={link} /></li>)}
                  </ul>
                </Reveal>
              ))}
            </nav>
          )}
        </div>
        {(copyright || links.length > 0) && (
          <Reveal order={columns.length + 1} className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border pt-5 text-xs text-muted-foreground">
            {copyright && <p>{copyright}</p>}
            {links.length > 0 && <LinkRow links={links} />}
          </Reveal>
        )}
        {word && <Wordmark key={word} text={word} />}
      </div>
    </footer>
  );
}
