import { useEffect, useState } from "react";
import { LAST_DAY } from "./days";

export interface Season {
  year: number;
  /** Doors 1..unlocked can be opened. */
  unlocked: number;
  /** Today's door, or null outside December 1-24. */
  today: number | null;
  /** When the next door unlocks, or null once every door is available. */
  nextAt: Date | null;
}

export function getSeason(now: Date): Season {
  const month = now.getMonth();
  // January still shows the calendar that just finished.
  const year = month === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const inDecember = month === 11;
  const unlocked =
    month === 0 ? LAST_DAY : inDecember ? Math.min(now.getDate(), LAST_DAY) : 0;

  return {
    year,
    unlocked,
    today: inDecember && now.getDate() <= LAST_DAY ? now.getDate() : null,
    nextAt: unlocked < LAST_DAY ? new Date(year, 11, unlocked + 1) : null,
  };
}

const realNow = () => new Date();

/** The current time, ticking every second. Pass a stable `getNow` to fake it. */
export function useNow(getNow: () => Date = realNow) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return getNow();
}
