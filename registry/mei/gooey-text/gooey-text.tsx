"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { useRotation } from "@/registry/mei/rotate-words/use-rotation";
import { WordBox } from "@/registry/mei/rotate-words/word-box";

/**
 * melt: one word melts like wax into the next.
 * pool: the letters run together into a drop, which spills out as the next word.
 * drip: melts, with drops that hang from the letters and fall.
 * swell: a wave runs through the letters, which swell until they stick together.
 */
export type GooeyTextVariant = "melt" | "pool" | "drip" | "swell";

export type GooeyTextProps = {
  /** The words it goes through. Pass one and change it yourself to melt on your own cue. */
  words: string[];
  variant?: GooeyTextVariant;
  /** Milliseconds each one stays. */
  interval?: number;
  /** Seconds a change takes. */
  duration?: number;
  /** Any CSS color. It takes the color of the text around it when left out. */
  color?: string;
  /** Its size and weight come from here. Made for large, bold text. */
  className?: string;
};

const layer = "w-max [grid-area:1/1]";
const drops = [{ left: 14, wait: 0 }, { left: 38, wait: 1.3 }, { left: 61, wait: 0.6 }, { left: 86, wait: 2 }];

/** Large text that behaves like a liquid. */
export function GooeyText({ words, variant = "melt", interval = 2600, duration = 1, color, className }: GooeyTextProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const { index, bind } = useRotation(words.length, interval);
  const [size, setSize] = useState(64); // of the text, in px: the filter can't follow it by itself
  const word = words[index] ?? "";
  const { ref } = bind;
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() => setSize(parseFloat(getComputedStyle(el).fontSize) || 64));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  const melt = { initial: { opacity: 0, filter: "blur(0.32em)" }, animate: { opacity: 1, filter: "blur(0em)" }, exit: { opacity: 0, filter: "blur(0.32em)" }, transition: { duration, ease: "easeInOut" as const } };

  return (
    <span {...bind} style={{ color }} className={cn("inline-block", className)}>
      <span className="sr-only">{words.join(", ")}</span>
      <WordBox word={word} still={reduce}>
        {reduce ? (
          <span className={layer}>{word}</span>
        ) : (
          <>
            <Goo id={id} blur={size * 0.03} />
            <span className="grid justify-items-center [grid-area:1/1]" style={{ filter: `url(#${id})` }}>
              <AnimatePresence initial={false}>
                {variant === "pool" ? (
                  <motion.span key={word} initial="drop" animate="word" exit="drop" className={layer}>
                    {[...word].map((letter, i, all) => {
                      const home = (all.length - 1) / 2 - i;
                      return (
                        <motion.span
                          key={i}
                          variants={{ drop: { x: `${home * 0.5}em`, scale: 0.55, opacity: 0, filter: "blur(0.14em)" }, word: { x: "0em", scale: 1, opacity: 1, filter: "blur(0em)" } }}
                          transition={{ duration: duration * 0.7, ease: [0.5, 0, 0.2, 1], delay: Math.abs(home) * 0.02 }}
                          className="inline-block"
                        >
                          {letter}
                        </motion.span>
                      );
                    })}
                  </motion.span>
                ) : (
                  <motion.span key={word} {...melt} className={layer}>
                    {variant === "swell"
                      ? [...word].map((letter, i) => (
                          <motion.span key={i} animate={{ scale: [1, 1.32, 1], y: ["0em", "-0.06em", "0em"] }} transition={{ duration: 0.9, ease: "easeInOut", delay: 0.2 + i * 0.09, repeat: Infinity, repeatDelay: Math.max(0.6, word.length * 0.09) }} className="inline-block">
                            {letter}
                          </motion.span>
                        ))
                      : word}
                  </motion.span>
                )}
              </AnimatePresence>
              {variant === "drip" &&
                drops.map(({ left, wait }) => (
                  <motion.span
                    key={left}
                    style={{ left: `${left}%` }}
                    className="absolute top-[62%] w-[0.17em] rounded-full bg-current"
                    initial={{ height: "0.17em", y: "0em", scale: 0 }}
                    // it swells, hangs by a thread, and lets go
                    animate={{ height: ["0.17em", "0.26em", "0.42em", "0.22em", "0.17em"], y: ["0em", "0.1em", "0.18em", "0.62em", "0.95em"], scale: [0, 1, 1, 0.9, 0] }}
                    transition={{ duration: 2.6, times: [0, 0.35, 0.62, 0.8, 1], ease: "easeIn", repeat: Infinity, repeatDelay: 0.5, delay: wait }}
                  />
                ))}
            </span>
            {/* a sharp copy on top once it has settled: the filter leaves edges a little rough */}
            {variant !== "swell" && (
              <AnimatePresence initial={false}>
                <motion.span key={word} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.2, delay: duration * 0.85 } }} exit={{ opacity: 0, transition: { duration: 0.05 } }} className={layer}>
                  {word}
                </motion.span>
              </AnimatePresence>
            )}
          </>
        )}
      </WordBox>
    </span>
  );
}
