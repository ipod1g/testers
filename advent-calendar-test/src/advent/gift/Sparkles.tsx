import { motion } from "motion/react";
import { rand, randBetween } from "../random";

/** Purple glow under the gift and dust twinkling around it, sized in em. `dot` is the average dust size. */
export function Sparkles({ count = 14, dot = 0.04 }: { count?: number; dot?: number }) {
  return (
    <>
      <div className="absolute top-[0.05em] left-[-1.05em] h-[0.95em] w-[2.1em] rounded-full bg-radial from-ribbon/45 to-transparent to-70%" />
      {Array.from({ length: count }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const size = dot * randBetween(i, 0.6, 1.3);
        return (
          <motion.span
            key={i}
            className="absolute rounded-full bg-white shadow-[0_0_0.06em_0.015em_var(--color-spark)]"
            style={{
              left: `${side * randBetween(i + 20, 0.72, 1.12)}em`,
              top: `${randBetween(i + 40, -0.25, 0.6)}em`,
              width: `${size}em`,
              height: `${size}em`,
            }}
            animate={{ opacity: [0, 0.9, 0], y: ["0.08em", "-0.12em"] }}
            transition={{
              duration: randBetween(i + 60, 2, 4),
              delay: rand(i + 80) * -4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        );
      })}
    </>
  );
}
