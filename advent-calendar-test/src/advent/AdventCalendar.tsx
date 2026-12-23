import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { CalendarDialog } from "./CalendarDialog";
import { LAST_DAY } from "./days";
import { Gift } from "./gift/Gift";
import type { GiftOrigin } from "./gift/UnwrapStage";
import { getSeason, useNow } from "./season";
import { useStored } from "./storage";

const GIFT_SIZE = 54;

interface AdventCalendarProps {
  title?: string;
  /** Override the clock, for previews and tests. Must be a stable function. */
  getNow?: () => Date;
}

/** A gift in the corner of the page that unwraps into an advent calendar. */
export function AdventCalendar({ title = "Advent Calendar", getNow }: AdventCalendarProps) {
  const now = useNow(getNow);
  const season = getSeason(now);
  const anchor = useRef<HTMLSpanElement>(null);
  const [origin, setOrigin] = useState<GiftOrigin | null>(null);
  // From the first close on, the gift comes back by catching the calendar.
  const [returning, setReturning] = useState(false);
  const reducedMotion = useReducedMotion();
  const [skipIntro, setSkipIntro] = useStored("advent-skip-intro", false);

  function open() {
    const { x, y } = anchor.current!.getBoundingClientRect();
    setOrigin({ x, y, size: GIFT_SIZE });
  }

  return (
    <>
      <motion.button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label={
          season.today
            ? `Open the advent calendar, day ${season.today} of ${LAST_DAY}`
            : "Open the advent calendar"
        }
        className="group fixed right-5 bottom-4 z-50 h-24 w-[84px] rounded-3xl"
        initial="rest"
        whileHover="hover"
        whileFocus="hover"
        whileTap="tap"
      >
        <span className="absolute top-1/2 right-[calc(100%+12px)] flex h-9 translate-x-1.5 -translate-y-1/2 items-center gap-2.5 rounded-xl bg-raised pr-[5px] pl-3 text-[13px] font-medium whitespace-nowrap opacity-0 shadow-raised transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
          {title} {season.year}
          <span className="rounded-[7px] bg-ribbon-light/20 px-2 text-xs leading-[26px] font-semibold text-spark">
            {season.today ? `Day ${season.today}` : season.nextAt ? "Soon" : "All open"}
          </span>
        </span>

        <span ref={anchor} className="absolute top-[54px] left-1/2 size-0">
          {!origin && (
            <motion.span
              className="block"
              variants={{ rest: { scale: 1 }, hover: { scale: 1.08 }, tap: { scale: 0.95 } }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
            >
              <motion.span
                className="block"
                initial={{ opacity: 0, y: 10, scale: 0.7 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 16 }}
              >
                <Gift size={GIFT_SIZE} catching={returning && !reducedMotion} />
              </motion.span>
            </motion.span>
          )}
        </span>
      </motion.button>

      <AnimatePresence>
        {origin && (
          <CalendarDialog
            key="calendar"
            title={`${title} ${season.year}`}
            now={now}
            season={season}
            origin={origin}
            skipIntro={skipIntro}
            onSkipIntroChange={setSkipIntro}
            onClose={() => {
              setReturning(true);
              setOrigin(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
