import { AnimatePresence, motion } from "motion/react";
import { Gift } from "./gift/Gift";
import { type GetNow, useSecondsUntil } from "./season";

interface CountdownProps {
  getNow?: GetNow;
  nextAt: Date | null;
  /** The visitor just tried a locked door. */
  nudge: boolean;
  /** Hidden while the unwrapping gift is on screen. */
  showGift: boolean;
}

export function Countdown({ getNow, nextAt, nudge, showGift }: CountdownProps) {
  const label = nudge
    ? "This door isn't open yet."
    : nextAt
      ? "Next door opens in"
      : "Every door is open";

  return (
    <div className="flex size-full items-center justify-between overflow-hidden rounded-door bg-raised pl-3.5 shadow-raised md:pl-4">
      <div>
        <div className="relative h-[17px] text-[13px] text-muted" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="leading-[17px] whitespace-nowrap"
            >
              {label}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="mt-1.5 flex items-baseline gap-2.5 text-[13px] leading-none md:gap-3 text-muted">
          {nextAt ? (
            <Clock target={nextAt} getNow={getNow} />
          ) : (
            <span className="text-[22px] leading-7 font-medium tracking-tight text-paper">
              Merry Christmas
            </span>
          )}
        </div>
      </div>
      <motion.div
        className="mr-11 max-md:text-[26px] md:mr-14 md:text-[34px]"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={showGift ? { opacity: 1, scale: 1 } : undefined}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
      >
        <Gift />
      </motion.div>
    </div>
  );
}

function Clock({ target, getNow }: { target: Date; getNow?: GetNow }) {
  return split(useSecondsUntil(target, getNow)).map(([value, unit]) => (
    <span key={unit} className="inline-flex items-baseline gap-[3px]">
      <span className="text-2xl leading-none font-medium tracking-[-0.01em] text-paper tabular-nums md:text-[28px]">
        {String(value).padStart(2, "0")}
      </span>
      {unit}
    </span>
  ));
}

function split(total: number): [number, string][] {
  const days = Math.floor(total / 86400);
  const hours = Math.floor(total / 3600) % 24;
  const minutes = Math.floor(total / 60) % 60;
  if (days > 0)
    return [
      [days, "d"],
      [hours, "h"],
      [minutes, "m"],
    ];
  return [
    [hours, "h"],
    [minutes, "m"],
    [total % 60, "s"],
  ];
}
