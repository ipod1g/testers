import { motion } from "motion/react";
import { rand, randBetween } from "./random";

/** A short flurry that falls through a door as it opens. */
export function Flurry({ seed }: { seed: number }) {
  return Array.from({ length: 16 }, (_, i) => {
    const s = seed * 50 + i;
    const size = randBetween(s, 1.5, 3.5);
    return (
      <motion.span
        key={i}
        className="pointer-events-none absolute rounded-full bg-white"
        style={{ left: `${rand(s + 0.3) * 100}%`, width: size, height: size }}
        initial={{ top: `${randBetween(s + 0.6, -20, 40)}%`, opacity: 0 }}
        animate={{ top: "110%", opacity: [0, 0.9, 0.7, 0] }}
        transition={{ duration: randBetween(s + 0.9, 1.1, 2.2), delay: 0.25, ease: "easeIn" }}
      />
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
        const size = randBetween(i + 500, 1.5, 4);
        return (
          <motion.span
            key={i}
            className="absolute rounded-full bg-white blur-[0.5px]"
            style={{ left: `${rand(i + 520) * 100}%`, width: size, height: size }}
            animate={{ top: ["104%", "-4%"], opacity: [0, 0.75, 0.3, 0.75, 0] }}
            transition={{
              duration: randBetween(i + 540, 14, 26),
              delay: rand(i + 560) * -26,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        );
      })}
    </div>
  );
}
