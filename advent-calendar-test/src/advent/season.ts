import { useMemo, useSyncExternalStore } from "react";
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
  const unlocked = month === 0 ? LAST_DAY : inDecember ? Math.min(now.getDate(), LAST_DAY) : 0;

  return {
    year,
    unlocked,
    today: inDecember && now.getDate() <= LAST_DAY ? now.getDate() : null,
    nextAt: unlocked < LAST_DAY ? new Date(year, 11, unlocked + 1) : null,
  };
}

export type GetNow = () => Date;
const realNow = () => new Date();

function everySecond(tick: () => void) {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}

/** The current season. Only renders when the date changes, not every second. */
export function useSeason(getNow: GetNow = realNow): Season {
  const date = useSyncExternalStore(everySecond, () => getNow().toDateString());
  return useMemo(() => getSeason(new Date(date)), [date]);
}

/** Whole seconds left until `target`. Renders every second, so keep it in a small component. */
export function useSecondsUntil(target: Date, getNow: GetNow = realNow) {
  return useSyncExternalStore(everySecond, () =>
    Math.max(0, Math.ceil((target.getTime() - getNow().getTime()) / 1000)),
  );
}
