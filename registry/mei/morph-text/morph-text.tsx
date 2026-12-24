"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { useRotation } from "@/registry/mei/rotate-words/use-rotation";
import { WordBox } from "@/registry/mei/rotate-words/word-box";

/**
 * letters: letters both words have travel to their new place, the others fade in and out.
 * blur: one word melts out of focus into the next.
 * scramble: the letters shuffle until the next word is found.
 * flip: the letters turn over one after the other.
 */
export type MorphTextVariant = "letters" | "blur" | "scramble" | "flip";

export type MorphTextProps = {
  /** The words or short phrases it goes through. Pass one and change it yourself to morph on your own cue. */
  words: string[];
  variant?: MorphTextVariant;
  /** Milliseconds each one stays. */
  interval?: number;
  /** Seconds a change takes. */
  duration?: number;
  /** Any CSS color. It takes the color of the text around it when left out. */
  color?: string;
  /** Its size and weight come from here, or from the text around it. */
  className?: string;
};

const layer = "w-max [grid-area:1/1]";

/** Letters with a key each: the second "e" of one word becomes the second "e" of the next. */
function keyed(word: string) {
  const seen: Record<string, number> = {};
  return [...word].map((letter) => {
    seen[letter] = (seen[letter] ?? 0) + 1;
    return { letter, key: `${letter}${seen[letter]}` };
  });
}

function Scramble({ word, duration }: { word: string; duration: number }) {
  const [text, setText] = useState(word);
  const last = useRef(word);
  useEffect(() => {
    if (last.current === word) return;
    const from = last.current;
    last.current = word;
    const pool = [...(from + word).replace(/\s/g, "")]; // its own letters, so the width hardly changes
    const start = performance.now();
    const timer = setInterval(() => {
      const done = Math.min(1, (performance.now() - start) / (duration * 1000));
      const length = Math.round(from.length + (word.length - from.length) * done);
      const found = Math.floor(word.length * done);
      setText(word.slice(0, found) + Array.from({ length: Math.max(0, length - found) }, () => pool[Math.floor(Math.random() * pool.length)]).join(""));
      if (done === 1) clearInterval(timer);
    }, 45);
    return () => {
      clearInterval(timer);
      setText(word);
    };
  }, [word, duration]);
  return <span className={layer}>{text}</span>;
}

/** Text that turns from one word into the next. */
export function MorphText({ words, variant = "letters", interval = 2400, duration = 0.6, color, className }: MorphTextProps) {
  const reduce = useReducedMotion();
  const { index, bind } = useRotation(words.length, interval);
  const word = words[index] ?? "";
  const swap = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } };
  const spring = { type: "spring" as const, duration, bounce: 0.2 };

  return (
    <span {...bind} style={{ color }} className={cn("inline-block", className)}>
      {/* the changing is noise to a screen reader, so it gets the list once */}
      <span className="sr-only">{words.join(", ")}</span>
      {variant === "letters" && !reduce ? (
        <span aria-hidden className="relative inline-flex whitespace-pre">
          <AnimatePresence mode="popLayout" initial={false}>
            {keyed(word).map(({ letter, key }) => (
              <motion.span key={key} layout="position" initial={{ opacity: 0, filter: "blur(0.12em)", scale: 0.6 }} animate={{ opacity: 1, filter: "blur(0em)", scale: 1 }} exit={{ opacity: 0, filter: "blur(0.12em)", scale: 0.6 }} transition={{ ...spring, opacity: { duration: duration * 0.5 }, filter: { duration: duration * 0.5 } }} className="inline-block">
                {letter}
              </motion.span>
            ))}
          </AnimatePresence>
        </span>
      ) : (
        <WordBox word={word} still={reduce}>
          {variant === "scramble" && !reduce ? (
            <Scramble word={word} duration={duration} />
          ) : (
            <AnimatePresence initial={false}>
              {variant === "flip" && !reduce ? (
                <motion.span key={word} initial="under" animate="up" exit="over" className={cn(layer, "[perspective:5em]")}>
                  {[...word].map((letter, i) => {
                    const how = { duration: duration * 0.5, ease: "easeOut" as const, delay: i * 0.03 };
                    return <motion.span key={i} variants={{ under: { rotateX: -90, opacity: 0 }, up: { rotateX: 0, opacity: 1, transition: { ...how, delay: duration * 0.4 + i * 0.03 } }, over: { rotateX: 90, opacity: 0, transition: { ...how, ease: "easeIn" } } }} className="inline-block origin-center">{letter}</motion.span>;
                  })}
                </motion.span>
              ) : (
                <motion.span
                  key={word}
                  {...(reduce ? swap : { initial: { opacity: 0, filter: "blur(0.35em)", scale: 0.92 }, animate: { opacity: 1, filter: "blur(0em)", scale: 1 }, exit: { opacity: 0, filter: "blur(0.35em)", scale: 1.06 }, transition: { duration, ease: "easeInOut" as const } })}
                  className={layer}
                >
                  {word}
                </motion.span>
              )}
            </AnimatePresence>
          )}
        </WordBox>
      )}
    </span>
  );
}
