"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { useRotation } from "@/registry/mei/rotate-words/use-rotation";
import { WordBox } from "@/registry/mei/rotate-words/word-box";
import { tint } from "@/registry/mei/tint/tint";

/**
 * roll: the whole word slides on and the next follows it.
 * letters: the letters slide one after the other.
 * wheel: the words sit on a wheel that turns.
 * box: the word slides inside a filled box that springs to its width.
 * side: the words push each other out sideways.
 */
export type SlidingTextVariant = "roll" | "letters" | "wheel" | "box" | "side";

export type SlidingTextProps = {
  /** The words or short phrases it goes through. Pass one and change it yourself to slide on your own cue. */
  words: string[];
  variant?: SlidingTextVariant;
  /** Which way they travel. `side` goes left for up and right for down. */
  direction?: "up" | "down";
  /** Milliseconds each one stays. */
  interval?: number;
  /** Any CSS color for the words, or for the box of `box`. */
  color?: string;
  /** Its size and weight come from here, or from the text around it. */
  className?: string;
};

const layer = "w-max [grid-area:1/1]";

/** Both words side by side on one strip, so they stay apart however long they are. */
function Push({ word, way, spring }: { word: string; way: number; spring: object }) {
  const [pair, setPair] = useState({ word, last: "" });
  if (pair.word !== word) setPair({ word, last: pair.word });
  const [first, second] = way > 0 ? [pair.last, word] : [word, pair.last];
  const home = way > 0 ? "-100%" : "0%"; // where the new word is in view
  return (
    <motion.span key={word} initial={pair.last ? { x: way > 0 ? "0%" : "-100%" } : false} animate={{ x: home }} transition={spring} className={cn(layer, "relative justify-self-start")}>
      <span className="pr-[0.5em]">{first}</span>
      <span className="absolute left-full">{second}</span>
    </motion.span>
  );
}

/** A place in a line of text where one word slides away and the next takes over. */
export function SlidingText({ words, variant = "roll", direction = "up", interval = 2200, color, className }: SlidingTextProps) {
  const reduce = useReducedMotion();
  const { index, step, bind } = useRotation(words.length, interval);
  const word = words[index] ?? "";
  const way = direction === "up" ? 1 : -1;
  const box = variant === "box";
  const spring = { type: "spring" as const, stiffness: 260, damping: box ? 21 : 28 };
  // `from` 1 is where the next word waits, -1 is where the last one goes
  const spot = (from: number) => {
    if (reduce) return { opacity: 0 };
    if (variant === "wheel") return { rotateX: from * way * -88, opacity: 0 };
    return { y: `${from * way * 130}%` };
  };
  const there = reduce ? { opacity: 1 } : variant === "wheel" ? { rotateX: 0, opacity: 1 } : { y: "0%" };
  const how = reduce ? { duration: 0 } : spring;

  return (
    <span {...bind} style={box ? tint(color) : { color }} className={cn("inline-block", className)}>
      <span className="sr-only">{words.join(", ")}</span>
      <WordBox
        word={word}
        still={reduce}
        className={cn(
          variant === "wheel" ? "[perspective:5em]" : "overflow-x-clip [clip-path:inset(-0.14em_-0.06em)]", // clip-path alone would still let the page scroll to the hidden word
          box && "box-content rounded-[0.24em] bg-primary px-[0.28em] py-[0.13em] text-primary-foreground [clip-path:inset(0_round_0.24em)]",
        )}
      >
        {variant === "side" && !reduce ? (
          <Push word={word} way={way} spring={spring} />
        ) : (
          <AnimatePresence initial={false}>
            {variant === "letters" && !reduce ? (
              <motion.span key={`${step}${word}`} initial="before" animate="now" exit="after" className={layer}>
                {[...word].map((letter, i) => (
                  <motion.span key={i} variants={{ before: spot(1), now: there, after: spot(-1) }} transition={{ ...spring, stiffness: 320, delay: i * 0.028 }} className="inline-block">
                    {letter}
                  </motion.span>
                ))}
              </motion.span>
            ) : (
              <motion.span key={`${step}${word}`} initial={spot(1)} animate={there} exit={spot(-1)} transition={how} style={variant === "wheel" ? { transformOrigin: "50% 50% -0.62em" } : undefined} className={cn(layer, "block")}>
                {word}
              </motion.span>
            )}
          </AnimatePresence>
        )}
      </WordBox>
    </span>
  );
}
