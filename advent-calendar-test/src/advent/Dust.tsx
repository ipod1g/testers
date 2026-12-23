import { motion } from "motion/react";
import { rand, randBetween } from "./random";

/**
 * Each speck rides in a strip as tall as the door, so moving the strip by a
 * percentage moves the speck by that much of the door. Transforms glide between
 * pixels and stay off the main thread; `top` would step from pixel to pixel.
 */
const STRIP = "pointer-events-none absolute inset-y-0";

/** A short flurry that falls through a door as it opens. */
export function Flurry({ seed }: { seed: number }) {
  return Array.from({ length: 16 }, (_, i) => {
    const s = seed * 50 + i;
    const size = randBetween(s, 1.5, 3.5);
    const from = randBetween(s + 0.6, -20, 40);
    return (
      <motion.span
        key={i}
        className={STRIP}
        style={{ left: `${rand(s + 0.3) * 100}%`, width: size }}
        initial={{ transform: `translateY(${from}%)`, opacity: 0 }}
        animate={{ transform: "translateY(110%)", opacity: [0, 0.9, 0.7, 0] }}
        transition={{ duration: randBetween(s + 0.9, 1.1, 2.2), delay: 0.25, ease: "easeIn" }}
      >
        <span className="block rounded-full bg-white" style={{ height: size }} />
      </motion.span>
    );
  });
}

/** The slow glow and floating dust on the Christmas Eve door. */
export function HeroDust() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden>
      <motion.div
        className="absolute -inset-[15%] bg-radial from-white/13 via-white/5 via-35% to-transparent to-70%"
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      {Array.from({ length: 16 }, (_, i) => {
        const size = randBetween(i + 500, 2.5, 5.5);
        const duration = randBetween(i + 540, 12, 22);
        return (
          <motion.span
            key={i}
            className={STRIP}
            // Golden-ratio steps, so the specks never bunch up.
            style={{ left: `${((i * 0.618) % 1) * 100}%`, width: size }}
            animate={{
              transform: ["translateY(104%)", "translateY(-6%)"],
              opacity: [0, 0.85, 0.35, 0.85, 0],
            }}
            transition={{
              duration,
              delay: (-duration * i) / 16,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            {/* Soft edges from the gradient: a blur filter on every speck is costly. */}
            <span
              className="block rounded-full bg-radial from-white from-25% to-transparent to-70%"
              style={{ height: size }}
            />
          </motion.span>
        );
      })}
    </div>
  );
}
