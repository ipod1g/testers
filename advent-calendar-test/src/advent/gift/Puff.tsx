import { motion, type MotionValue, useTransform } from "motion/react";
import { rand, randBetween } from "../random";

/** Sparks that shoot up from the lid as `progress` goes from 0 to 1. Sized in em. */
export function Puff({ progress, count = 18 }: { progress: MotionValue<number>; count?: number }) {
  return Array.from({ length: count }, (_, i) => <Spark key={i} seed={i} progress={progress} />);
}

function Spark({ seed, progress }: { seed: number; progress: MotionValue<number> }) {
  const angle = -Math.PI / 2 + (rand(seed + 600) - 0.5) * 2.4;
  const reach = randBetween(seed + 640, 0.25, 0.75);
  const size = randBetween(seed + 680, 0.018, 0.04);
  // Fast out, then a little gravity.
  const x = useTransform(progress, (p) => `${Math.cos(angle) * reach * (1 - (1 - p) ** 3)}em`);
  const y = useTransform(
    progress,
    (p) => `${-0.42 + Math.sin(angle) * reach * (1 - (1 - p) ** 3) + p * p * 0.25}em`,
  );
  const opacity = useTransform(progress, [0, 0.05, 0.5, 1], [0, 1, 0.8, 0]);

  return (
    <motion.span
      className="absolute rounded-full"
      style={{
        x,
        y,
        opacity,
        width: `${size}em`,
        height: `${size}em`,
        background: seed % 3 ? "var(--color-spark)" : "#fff",
      }}
    />
  );
}
