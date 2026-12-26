"use client";

import { Maximize, Minus, Plus, Trash2, Undo2, ZoomIn } from "lucide-react";
import { animate, AnimatePresence, motion, useMotionTemplate, useMotionValue, useTransform } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: cards joined by curves that draw themselves.
 * flow: dots run along the lines.
 * gooey: lines and nodes melt into one shape.
 * step: lines with straight corners.
 * blueprint: a drawing on squared paper, with dashed lines.
 */
export type NodeGraphVariant = "default" | "flow" | "gooey" | "step" | "blueprint";

export type GraphNode = {
  id: string;
  /** Where its top left corner is, in px. */
  x: number;
  y: number;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  /** The names of the points on its left. One without a list; [] for none. */
  inputs?: string[];
  /** The names of the points on its right. One without a list; [] for none. */
  outputs?: string[];
};
/** A line. The ports are places in `outputs` and `inputs`, 0 when left out. */
export type GraphEdge = { from: string; to: string; fromPort?: number; toPort?: number };
export type Graph = { nodes: GraphNode[]; edges: GraphEdge[] };

export type NodeGraphProps = {
  value?: Graph;
  defaultValue?: Graph;
  /** Gets the whole graph after every change, also while a node is dragged. */
  onValueChange?: (graph: Graph) => void;
  /** Off, it can only be looked at and moved around. */
  editable?: boolean;
  /** Makes the node that is added at a place. */
  createNode?: (place: { x: number; y: number }) => GraphNode;
  /** Return false to refuse a line. */
  canConnect?: (edge: GraphEdge, graph: Graph) => boolean;
  /** What the graph is, read by screen readers. */
  label?: string;
  /** How big the nodes, their letters and the buttons are. Where the nodes are stays the same. */
  size?: Size;
  variant?: NodeGraphVariant;
  /** Any CSS color for the lines, the points and what is selected. */
  color?: string;
  /** Merged onto the whole. Set its height here. */
  className?: string;
};

type Port = { node: string; side: "in" | "out"; at: number };
type Picked = { node?: string; edge?: string } | null;
type Point = { x: number; y: number };

const WIDTH = 190;
const ROW = 24;
const spring = { type: "spring" as const, stiffness: 380, damping: 28 };
const still = { duration: 0 };
const keyOf = (edge: GraphEdge) => [edge.from, edge.fromPort ?? 0, edge.to, edge.toPort ?? 0].join("\u0000");
const ports = (node: GraphNode, side: Port["side"]) => (side === "in" ? node.inputs : node.outputs) ?? [""];
const rows = (node: GraphNode) => Math.max(ports(node, "in").length, ports(node, "out").length);
/** What a node measures at a size. */
const measure = (scale: number) => {
  const width = WIDTH * scale;
  const head = (node: GraphNode) => (node.description ? 58 : 44) * scale;
  return {
    width,
    head,
    // with one point on each side they sit beside the title, with more each gets a row of its own
    tall: (node: GraphNode) => head(node) + (rows(node) > 1 ? (rows(node) * ROW + 8) * scale : 0),
    spot: (node: GraphNode, side: Port["side"], at = 0): Point => ({ x: node.x + (side === "out" ? width : 0), y: node.y + (rows(node) > 1 ? head(node) + ROW * scale * (at + 0.5) : head(node) / 2) }),
  };
};

const route = (a: Point, b: Point, square: boolean) => {
  if (!square) {
    const pull = Math.max(36, Math.min(160, Math.abs(b.x - a.x) / 2 + Math.max(0, a.x - b.x) / 3));
    return `M${a.x} ${a.y}C${a.x + pull} ${a.y} ${b.x - pull} ${b.y} ${b.x} ${b.y}`;
  }
  const back = b.x < a.x + 40;
  const mid = back ? (a.y + b.y) / 2 : (a.x + b.x) / 2;
  const stops: Point[] = back ? [a, { x: a.x + 20, y: a.y }, { x: a.x + 20, y: mid }, { x: b.x - 20, y: mid }, { x: b.x - 20, y: b.y }, b] : [a, { x: mid, y: a.y }, { x: mid, y: b.y }, b];
  return stops.reduce((path, stop, i) => {
    const last = stops[i - 1], next = stops[i + 1];
    if (!last) return `M${stop.x} ${stop.y}`;
    if (!next) return `${path}L${stop.x} ${stop.y}`;
    // each corner is rounded, by as much as the shorter of its two lines allows
    const cut = (other: Point) => {
      const far = Math.hypot(other.x - stop.x, other.y - stop.y) || 1;
      const by = Math.min(10, far / 2) / far;
      return `${stop.x + (other.x - stop.x) * by} ${stop.y + (other.y - stop.y) * by}`;
    };
    return `${path}L${cut(last)}Q${stop.x} ${stop.y} ${cut(next)}`;
  }, "");
};

/** Nodes joined by lines, to look at or to edit: drag, join, rename, add and delete. */
export function NodeGraph({ value, defaultValue = { nodes: [], edges: [] }, onValueChange, editable = true, createNode, canConnect, label = "Node graph", variant = "default", size = "md", color, className }: NodeGraphProps) {
  const scale = scaleOf[size];
  const { width: broad, head, tall, spot } = measure(scale);
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const graph = value ?? own;
  const { nodes, edges } = graph;
  const [past, setPast] = useState<Graph[]>([]);
  const [picked, setPicked] = useState<Picked>(null);
  const [naming, setNaming] = useState<string>();
  const [link, setLink] = useState<Port & { to: Point }>();
  // what the pointer is doing; moved tells a click from a drag
  const act = useRef<{ kind: "pan" | "node" | "link"; x: number; y: number; from: Point; node?: string; moved?: boolean }>(undefined);
  const fingers = useRef(new Map<number, Point>());
  const touched = useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const zoom = useMotionValue(1);
  const cell = useTransform(zoom, (z) => 20 * z);
  const paperAt = useMotionTemplate`${x}px ${y}px`;
  const paperSize = useMotionTemplate`${cell}px ${cell}px`;
  const gooey = variant === "gooey";
  const blue = variant === "blueprint";
  const move = reduce ? still : spring;
  const find = (one: string) => nodes.find((node) => node.id === one);

  const change = (next: Graph, step = true) => {
    if (step) setPast((list) => [...list.slice(-49), graph]);
    setOwn(next);
    onValueChange?.(next);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    change(last, false);
    setPicked(null);
  };
  const remove = () => {
    if (!picked) return;
    change({
      nodes: nodes.filter((node) => node.id !== picked.node),
      edges: edges.filter((edge) => keyOf(edge) !== picked.edge && edge.from !== picked.node && edge.to !== picked.node),
    });
    setPicked(null);
    box.current?.focus();
  };
  const add = (place?: Point) => {
    const { clientWidth, clientHeight } = box.current!;
    const middle = place ?? { x: (clientWidth / 2 - x.get()) / zoom.get(), y: (clientHeight / 2 - y.get()) / zoom.get() };
    const at = { x: Math.round(middle.x - broad / 2), y: Math.round(middle.y - 22 * scale) };
    const node = createNode?.(at) ?? { ...at, id: crypto.randomUUID(), title: "New node" };
    change({ nodes: [...nodes, node], edges });
    setPicked({ node: node.id });
    setNaming(node.id);
  };
  const join = (a: Port, b: Port) => {
    setLink(undefined);
    if (a.side === b.side || a.node === b.node) return;
    const [from, to] = a.side === "out" ? [a, b] : [b, a];
    const edge: GraphEdge = { from: from.node, to: to.node, ...(from.at && { fromPort: from.at }), ...(to.at && { toPort: to.at }) };
    if (edges.some((old) => keyOf(old) === keyOf(edge)) || canConnect?.(edge, graph) === false) return;
    change({ nodes, edges: [...edges, edge] });
  };

  /** Zooms, and keeps the given point of the box where it is. */
  const zoomTo = useCallback((next: number, at?: Point) => {
    touched.current = true;
    const mid = at ?? { x: box.current!.clientWidth / 2, y: box.current!.clientHeight / 2 };
    const z = Math.min(2.5, Math.max(0.25, next));
    const by = z / zoom.get();
    const goal = { x: mid.x - (mid.x - x.get()) * by, y: mid.y - (mid.y - y.get()) * by };
    if (at || reduce) {
      zoom.jump(z);
      x.jump(goal.x);
      y.jump(goal.y);
      return;
    }
    animate(zoom, z, { duration: 0.25 });
    animate(x, goal.x, { duration: 0.25 });
    animate(y, goal.y, { duration: 0.25 });
  }, [reduce, x, y, zoom]);
  const fit = (jump = false) => {
    // not the size on screen, which is smaller inside something scaled down
    const wide = box.current?.clientWidth ?? 0, high = box.current?.clientHeight ?? 0;
    if (!wide || !nodes.length) return;
    const left = Math.min(...nodes.map((node) => node.x)), top = Math.min(...nodes.map((node) => node.y));
    const width = Math.max(...nodes.map((node) => node.x + broad)) - left, height = Math.max(...nodes.map((node) => node.y + tall(node))) - top;
    const z = Math.max(0.25, Math.min(1, (wide - 48) / width, (high - 88 * scale) / height));
    const how = jump || reduce ? still : { type: "spring" as const, stiffness: 220, damping: 28 };
    animate(zoom, z, how);
    animate(x, (wide - width * z) / 2 - left * z, how);
    // the buttons below take some room
    animate(y, (high - 40 * scale - height * z) / 2 - top * z, how);
  };

  const fitNow = useRef(fit);
  useEffect(() => {
    fitNow.current = fit;
  });
  useEffect(() => {
    // it stays in view until someone moves it
    const observer = new ResizeObserver(() => !touched.current && fitNow.current(true));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const el = box.current!;
    // React's own wheel events can't stop the page from zooming
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const view = el.getBoundingClientRect();
      zoomTo(zoom.get() * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.005)), { x: e.clientX - view.left, y: e.clientY - view.top });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [zoom, zoomTo]);

  const place = (e: { clientX: number; clientY: number }): Point => {
    const view = box.current!.getBoundingClientRect();
    return { x: (e.clientX - view.left - x.get()) / zoom.get(), y: (e.clientY - view.top - y.get()) / zoom.get() };
  };
  const portAt = (el: Element | null): Port | undefined => {
    const data = el?.closest<HTMLElement>("[data-port]")?.dataset;
    return data && { node: data.node!, side: data.port as Port["side"], at: Number(data.at) };
  };
  const down = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (e.button || target.closest("[data-tools], input")) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    box.current!.setPointerCapture(e.pointerId);
    const port = editable ? portAt(target) : undefined;
    const base = { x: e.clientX, y: e.clientY };
    if (port) {
      if (link && link.side !== port.side) return join(link, port);
      act.current = { ...base, kind: "link", from: base };
      setLink({ ...port, to: place(e) });
      return;
    }
    setLink(undefined);
    const node = find(target.closest<HTMLElement>("[data-body]")?.dataset.body ?? "");
    const edge = target.closest<SVGElement>("[data-edge]")?.dataset.edge;
    setPicked(node ? { node: node.id } : edge ? { edge } : null);
    act.current = node && editable ? { ...base, kind: "node", from: { x: node.x, y: node.y }, node: node.id } : { ...base, kind: "pan", from: { x: x.get(), y: y.get() } };
  };
  const drag = (e: React.PointerEvent) => {
    if (link) setLink({ ...link, to: place(e) });
    const old = fingers.current.get(e.pointerId);
    const now = act.current;
    if (!old || !now) return;
    const here = { x: e.clientX, y: e.clientY };
    if (fingers.current.size === 2) {
      const [other] = [...fingers.current].filter(([finger]) => finger !== e.pointerId).map(([, point]) => point);
      const view = box.current!.getBoundingClientRect();
      zoomTo((zoom.get() * Math.hypot(here.x - other.x, here.y - other.y)) / (Math.hypot(old.x - other.x, old.y - other.y) || 1), { x: (here.x + other.x) / 2 - view.left, y: (here.y + other.y) / 2 - view.top });
      fingers.current.set(e.pointerId, here);
      return;
    }
    fingers.current.set(e.pointerId, here);
    const by = { x: here.x - now.x, y: here.y - now.y };
    if (!now.moved && Math.hypot(by.x, by.y) < 4) return;
    const first = !now.moved;
    now.moved = true;
    touched.current = true;
    if (now.kind === "pan") {
      x.jump(now.from.x + by.x);
      y.jump(now.from.y + by.y);
    } else if (now.kind === "node") {
      const z = zoom.get();
      change({ nodes: nodes.map((node) => (node.id === now.node ? { ...node, x: Math.round(now.from.x + by.x / z), y: Math.round(now.from.y + by.y / z) } : node)), edges }, first);
    }
  };
  const up = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId);
    const now = act.current;
    if (!fingers.current.size) act.current = undefined;
    if (now?.kind !== "link" || !link) return;
    const port = portAt(document.elementFromPoint(e.clientX, e.clientY));
    if (port && port.side !== link.side) join(link, port);
    // a click on a point keeps the line on the pointer until the next click
    else if (now.moved) setLink(undefined);
  };
  const keys = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    if (e.key === "Escape") {
      setLink(undefined);
      setPicked(null);
    }
    if (!editable) return;
    const undoing = (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z";
    const step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (undoing) undo();
    else if (e.key === "Delete" || e.key === "Backspace") remove();
    else if (step && picked?.node) change({ nodes: nodes.map((node) => (node.id === picked.node ? { ...node, x: node.x + step[0], y: node.y + step[1] } : node)), edges });
    else return;
    e.preventDefault();
  };

  const lines = edges.flatMap((edge) => {
    const from = find(edge.from), to = find(edge.to);
    if (!from || !to) return [];
    const key = keyOf(edge);
    return { key, from, to, path: route(spot(from, "out", edge.fromPort), spot(to, "in", edge.toPort), variant === "step"), lit: picked?.edge === key || (!!picked?.node && (picked.node === edge.from || picked.node === edge.to)) };
  });
  const linkFrom = link && find(link.node);
  const start = linkFrom && spot(linkFrom, link.side, link.at);
  const melt = "color-mix(in oklab, var(--tint, var(--foreground)) 14%, var(--card))";
  const quiet = gooey ? "text-foreground/75" : "text-muted-foreground";
  const tool = "grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-35 [&_svg]:size-4";

  return (
    <motion.div
      ref={box}
      role="group"
      aria-label={label}
      tabIndex={-1}
      onPointerDown={down}
      onPointerMove={drag}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={keys}
      onDoubleClick={(e) => {
        const target = e.target as HTMLElement;
        if (!editable || target.closest("[data-tools], [data-port], [data-edge], input")) return;
        // the click went to the box, which holds the pointer, so ask what is really there
        const body = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-body]")?.dataset.body;
        if (body) setNaming(body);
        else add(place(e));
      }}
      style={{
        ...tint(color),
        ...sized(size),
        backgroundPosition: paperAt,
        backgroundSize: paperSize,
        backgroundImage: blue ? "linear-gradient(color-mix(in oklab, var(--tint, var(--foreground)) 11%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--tint, var(--foreground)) 11%, transparent) 1px, transparent 1px)" : "radial-gradient(color-mix(in oklab, var(--foreground) 17%, transparent) 1px, transparent 1.5px)",
      }}
      className={cn("relative h-96 w-full cursor-grab touch-none overflow-hidden rounded-2xl border border-border bg-background text-sm text-foreground outline-none select-none active:cursor-grabbing", className)}
    >
      <motion.div style={{ x, y, scale: zoom, originX: 0, originY: 0 }} className="absolute top-0 left-0 size-0">
        <svg className="absolute overflow-visible" width="1" height="1" fill="none">
          {gooey && (
            <g aria-hidden style={reduce ? undefined : { filter: `url(#${id})` }} fill={melt} stroke={melt}>
              {lines.map(({ key, path }) => <path key={key} d={path} fill="none" strokeWidth="9" />)}
              {nodes.map((node) => <rect key={node.id} x={node.x} y={node.y} width={broad} height={tall(node)} rx="20" stroke="none" />)}
              {start && link && <circle cx={link.to.x} cy={link.to.y} r="9" stroke="none" />}
            </g>
          )}
          <AnimatePresence initial={!reduce}>
            {lines.map(({ key, from, to, path, lit }) => (
              <motion.g
                key={key}
                data-edge={key}
                role={editable ? "button" : "img"}
                tabIndex={editable ? 0 : undefined}
                aria-label={`Line from ${from.title} to ${to.title}`}
                onFocus={() => setPicked({ edge: key })}
                exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.15 } }}
                className={cn("cursor-pointer outline-none transition-[stroke]", lit ? "stroke-(--tint,var(--foreground))" : "stroke-[color-mix(in_oklab,var(--tint,var(--foreground))_45%,var(--background))]")}
              >
                <path d={path} stroke="transparent" strokeWidth="16" />
                {blue ? <motion.path d={path} strokeWidth={lit ? 2.5 : 1.5} strokeDasharray="6 5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={move} /> : <motion.path d={path} strokeWidth={lit ? 3 : 2} strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: gooey && !lit ? 0 : 1 }} transition={reduce ? still : { duration: 0.6, ease: [0.3, 0, 0.1, 1], opacity: { duration: 0.1 } }} />}
                {variant === "flow" && !reduce && [0, 1].map((i) => <circle key={i} r="3.5" stroke="none" className="fill-(--tint,var(--foreground))"><animateMotion dur="2.4s" begin={`${i * -1.2}s`} repeatCount="indefinite" path={path} /></circle>)}
              </motion.g>
            ))}
          </AnimatePresence>
          {start && link && <path aria-hidden d={link.side === "out" ? route(start, link.to, variant === "step") : route(link.to, start, variant === "step")} strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" className="stroke-(--tint,var(--foreground))" />}
        </svg>
        <AnimatePresence initial={false}>
          {nodes.map((node) => {
            const on = picked?.node === node.id;
            const many = rows(node) > 1;
            return (
              <motion.div
                key={node.id}
                data-body={node.id}
                role="group"
                tabIndex={0}
                aria-label={node.title}
                onFocus={(e) => e.target === e.currentTarget && setPicked({ node: node.id })}
                onKeyDown={(e) => {
                  if (!editable || e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== "F2")) return;
                  e.preventDefault();
                  setNaming(node.id);
                }}
                initial={reduce ? false : { scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: reduce ? 1 : 0.6, opacity: 0, transition: { duration: reduce ? 0 : 0.14 } }}
                transition={move}
                style={{ left: node.x, top: node.y, width: broad, height: tall(node), zIndex: on ? 1 : 0 }}
                className={cn(
                  "absolute rounded-[20px] outline-none transition-shadow",
                  editable && "cursor-move",
                  !gooey && !blue && "border border-border bg-card shadow-lg shadow-black/10",
                  blue && "rounded-md border border-[color-mix(in_oklab,var(--tint,var(--foreground))_60%,transparent)] bg-background/80",
                  on && "ring-2 ring-(--tint,var(--foreground))",
                )}
              >
                <div className="flex items-center gap-2.5 px-4" style={{ height: head(node) }}>
                  {node.icon && <span aria-hidden className="flex shrink-0 text-(--tint,var(--foreground)) [&_svg]:size-4">{node.icon}</span>}
                  <div className="min-w-0 flex-1">
                    {naming === node.id ? (
                      <input
                        autoFocus
                        aria-label="Name"
                        defaultValue={node.title}
                        onFocus={(e) => e.target.select()}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") e.currentTarget.value = node.title;
                          if ((e.key === "Enter" && !e.nativeEvent.isComposing) || e.key === "Escape") e.currentTarget.closest<HTMLElement>("[data-body]")!.focus();
                        }}
                        onBlur={(e) => {
                          const title = e.target.value.trim();
                          setNaming(undefined);
                          if (title && title !== node.title) change({ nodes: nodes.map((one) => (one.id === node.id ? { ...one, title } : one)), edges });
                        }}
                        className="-mx-1 w-full cursor-text rounded-md bg-foreground/10 px-1 font-medium outline-none select-text max-sm:text-base"
                      />
                    ) : <div className="truncate font-medium">{node.title}</div>}
                    {node.description && <div className={cn("truncate text-xs", quiet)}>{node.description}</div>}
                  </div>
                </div>
                {(["in", "out"] as const).map((side) =>
                  ports(node, side).map((name, at) => {
                    const { y: top } = spot(node, side, at);
                    const held = link?.node === node.id && link.side === side && link.at === at;
                    const open = !!link && link.side !== side && link.node !== node.id;
                    return (
                      <div key={side + at} className={cn("pointer-events-none absolute flex h-6 -translate-y-1/2 items-center gap-1", side === "in" ? "-left-[calc(var(--spacing)*3+1px)]" : "-right-[calc(var(--spacing)*3+1px)] flex-row-reverse")} style={{ top: top - node.y }}>
                        <button
                          type="button"
                          disabled={!editable}
                          data-port={side}
                          data-node={node.id}
                          data-at={at}
                          aria-pressed={held}
                          aria-label={`${side === "in" ? "Into" : "Out of"} ${node.title}${name && `, ${name}`}`}
                          // a pointer is handled by the box, this is for the keyboard and screen readers
                          onClick={(e) => {
                            if (e.detail) return;
                            const port = { node: node.id, side, at };
                            if (link && link.side !== side) join(link, port);
                            else setLink(held ? undefined : { ...port, to: spot(node, side, at) });
                          }}
                          className="group/port pointer-events-auto grid size-6 place-items-center rounded-full outline-none enabled:cursor-crosshair focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className={cn("size-2.5 rounded-full border-2 border-[color-mix(in_oklab,var(--tint,var(--foreground))_60%,var(--background))] bg-background transition duration-200 group-enabled/port:group-hover/port:scale-150", (held || open) && "scale-150 border-(--tint,var(--foreground))", held && "bg-(--tint,var(--foreground))")} />
                        </button>
                        {many && name && <span className={cn("text-xs", quiet)}>{name}</span>}
                      </div>
                    );
                  }),
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
      <div data-tools className="absolute bottom-3 left-1/2 flex -translate-x-1/2 cursor-default gap-0.5 rounded-xl border border-border bg-card p-1 shadow-lg shadow-black/10">
        {editable && (
          <>
            <button type="button" aria-label="Add a node" title="Add a node" onClick={() => add()} className={tool}><Plus aria-hidden /></button>
            <button type="button" aria-label="Delete" title="Delete" disabled={!picked} onClick={remove} className={tool}><Trash2 aria-hidden /></button>
            <button type="button" aria-label="Undo" title="Undo" disabled={!past.length} onClick={undo} className={tool}><Undo2 aria-hidden /></button>
            <span aria-hidden className="mx-1 my-1.5 w-px bg-border" />
          </>
        )}
        <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => zoomTo(zoom.get() / 1.3)} className={tool}><Minus aria-hidden /></button>
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => zoomTo(zoom.get() * 1.3)} className={tool}><ZoomIn aria-hidden /></button>
        <button type="button" aria-label="Show everything" title="Show everything" onClick={() => {
          touched.current = false;
          fit();
        }} className={tool}><Maximize aria-hidden /></button>
      </div>
      {gooey && !reduce && <Goo id={id} blur={6} />}
      <span role="status" className="sr-only">{linkFrom && `Joining ${linkFrom.title}. Choose a point on another node, or press Escape.`}</span>
    </motion.div>
  );
}
