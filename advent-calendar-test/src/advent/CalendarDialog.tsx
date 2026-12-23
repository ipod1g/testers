import { motion, useIsPresent, useReducedMotion, type Variant } from "motion/react";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { Countdown } from "./Countdown";
import { GIFTS, HERO_DAY } from "./days";
import { Door } from "./Door";
import { doorSkin, type DoorStatus } from "./doorSkin";
import { CATCH_TIME } from "./gift/Gift";
import { type GiftOrigin, type Slot, UnwrapStage } from "./gift/UnwrapStage";
import { PanelHeader } from "./PanelHeader";
import type { GetNow, Season } from "./season";
import { useStored } from "./storage";

interface CalendarDialogProps {
  title: string;
  getNow?: GetNow;
  season: Season;
  origin: GiftOrigin;
  skipIntro: boolean;
  onSkipIntroChange: (skip: boolean) => void;
  onClose: () => void;
}

const NO_DAYS: number[] = [];

export function CalendarDialog(props: CalendarDialogProps) {
  const { title, getNow, season, origin, skipIntro, onSkipIntroChange, onClose } = props;
  const reducedMotion = useReducedMotion();
  const isPresent = useIsPresent();
  const dialog = useRef<HTMLDialogElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  const [opened, setOpened] = useStored(`advent-opened-${season.year}`, NO_DAYS);
  const [nudge, setNudge] = useState(0);
  // wrapped: gift on its way. burst: shards flying. ready: doors usable.
  const [phase, setPhase] = useState<"wrapped" | "burst" | "ready">(
    skipIntro || reducedMotion ? "ready" : "wrapped",
  );
  // Remembered from the first render: toggling the setting affects the next visit.
  const [hadIntro] = useState(phase === "wrapped");
  const [slots, setSlots] = useState<Slot[] | null>(null);

  const ready = phase === "ready";
  const revealed = phase !== "wrapped";

  const statusOf = (day: number): DoorStatus =>
    day > season.unlocked ? "locked" : day === season.today ? "today" : "past";
  const isOpened = (day: number) => day <= season.unlocked && opened.includes(day);

  function measureDoors(): Slot[] {
    return GIFTS.map((_, i) => {
      const day = i + 1;
      const status = statusOf(day);
      const isToday = status === "today";
      const rect = grid.current!.querySelector(`[data-day="${day}"]`)!.getBoundingClientRect();
      return {
        x: rect.x + rect.width / 2,
        y: rect.y + rect.height / 2,
        width: rect.width,
        height: rect.height,
        className: doorSkin(isOpened(day) ? "opened" : isToday ? "past" : status),
        lightsUp: isToday && !isOpened(day),
      };
    });
  }

  const measure = useEffectEvent(() => setSlots(measureDoors()));
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // The doors have a size as soon as the dialog shows, even if they are still
    // invisible. Reading it here gets the shards built before the first paint.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    measure();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      element?.close();
    };
  }, []);

  // Stable, so the memoised doors don't all render whenever something else changes.
  const openDoor = useCallback((day: number) => setOpened((days) => [...days, day]), [setOpened]);
  const refuse = useCallback(() => setNudge((n) => n + 1), []);

  const startReveal = useCallback(() => setPhase("burst"), []);
  const finishIntro = useCallback(() => {
    // Not while closing: unmounting the stage halfway through its exit animation
    // would leave the dialog waiting for it forever.
    if (isPresent) setPhase("ready");
  }, [isPresent]);

  const onResize = useEffectEvent(finishIntro);
  useEffect(() => {
    if (ready) return;
    // The flight path is in fixed pixels, so a resize ends the show early.
    const finish = () => onResize();
    window.addEventListener("resize", finish);
    return () => window.removeEventListener("resize", finish);
  }, [ready]);

  useEffect(() => {
    if (!nudge) return;
    const timer = setTimeout(() => setNudge(0), 2200);
    return () => clearTimeout(timer);
  }, [nudge]);

  const appear = {
    initial: { opacity: 0, y: 8 },
    animate: revealed ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.4, delay: hadIntro ? 0.65 : 0 },
  };

  // Everything on screen shrinks into the mouth of the gift it came from. The
  // width goes first, so the calendar swings over the gift and then drops in.
  const mouth = `${origin.x}px ${origin.y - origin.size * 0.35}px`;
  // Per-value transitions don't inherit, so each one needs the duration.
  const duration = CATCH_TIME + 0.04;
  const collapsed: Variant = reducedMotion
    ? { opacity: 0, transition: { duration: 0.2 } }
    : {
        scaleX: [1, 1.015, 0.02],
        scaleY: [1, 1.015, 0.02],
        opacity: [1, 1, 0],
        transition: {
          scaleX: { duration, times: [0, 0.2, 1], ease: ["easeOut", [0.5, 0, 0.6, 1]] },
          scaleY: { duration, times: [0, 0.2, 1], ease: ["easeOut", [0.75, 0, 0.8, 0.7]] },
          opacity: { duration, times: [0, 0.88, 1], ease: "linear" },
        },
      };

  return (
    <motion.dialog
      ref={dialog}
      aria-labelledby="advent-title"
      className="m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent text-paper outline-none backdrop:bg-transparent"
      initial="closed"
      animate="open"
      exit="collapsed"
      onCancel={(e) => {
        // Close through React, so the exit animation gets to play.
        e.preventDefault();
        onClose();
      }}
    >
      <motion.div
        className="fixed inset-0 bg-black/62 backdrop-blur-[10px] backdrop-saturate-50"
        variants={{ open: { opacity: 1 }, closed: { opacity: 0 }, collapsed: { opacity: 0 } }}
        transition={{ duration: 0.35 }}
      />
      {/* Variants only, no `initial` or `animate` here: setting either would cut
          this off from the dialog's exit animation. */}
      <motion.div
        className="fixed inset-0 overflow-x-hidden overflow-y-auto overscroll-contain"
        style={{ transformOrigin: mouth }}
        // The shards are aimed at fixed spots, so scrolling skips to the end, like resizing.
        onScroll={ready ? undefined : finishIntro}
        variants={{
          // Nothing to fade in while the gift is still the star.
          closed: hadIntro ? { opacity: 1 } : { opacity: 0, scaleX: 0.97, scaleY: 0.97 },
          open: { opacity: 1, scaleX: 1, scaleY: 1 },
          collapsed,
        }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <div
          className="flex min-h-full items-center justify-center p-2 min-[381px]:p-4"
          onClick={(e) => {
            if (!ready) finishIntro();
            else if (e.target === e.currentTarget) onClose();
          }}
        >
          <div className="relative w-full max-w-[440px] p-1.5 md:max-w-[1000px] md:p-2">
            <motion.div
              className="absolute inset-0 rounded-[calc(var(--radius-door)+13px)] bg-card shadow-[inset_0_1px_0_var(--color-line),0_30px_90px_-24px_rgb(0_0_0/0.75)]"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={revealed ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.6, delay: hadIntro ? 0.35 : 0, ease: [0.2, 0.8, 0.2, 1] }}
            />

            <motion.div {...appear} className="relative z-20" inert={!ready}>
              <PanelHeader
                title={title}
                year={season.year}
                skipIntro={skipIntro}
                onSkipIntroChange={onSkipIntroChange}
                onReset={() => setOpened(NO_DAYS)}
                onClose={onClose}
              />
            </motion.div>

            <div className="relative p-1.5">
              <motion.div
                className="absolute inset-0 rounded-[calc(var(--radius-door)+6px)] bg-well shadow-[inset_0_1px_3px_rgb(0_0_0/0.5)]"
                initial={{ opacity: 0 }}
                animate={revealed ? { opacity: 1 } : undefined}
                transition={{ duration: 0.5, delay: hadIntro ? 0.45 : 0 }}
              />
              <div ref={grid} className="relative advent-grid">
                <motion.div {...appear} style={{ gridArea: "info" }}>
                  <Countdown
                    getNow={getNow}
                    nextAt={season.nextAt}
                    nudge={nudge > 0}
                    showGift={ready}
                  />
                </motion.div>
                {GIFTS.map((gift, i) => {
                  const day = i + 1;
                  return (
                    <Door
                      key={day}
                      day={day}
                      caption={
                        day === HERO_DAY
                          ? "Christmas Eve"
                          : new Date(season.year, 11, day).toLocaleDateString("en", {
                              weekday: "short",
                            })
                      }
                      gift={gift}
                      status={statusOf(day)}
                      opened={isOpened(day)}
                      visible={ready}
                      // Numbers ripple outward from today's door.
                      delay={0.05 + Math.abs(day - (season.today ?? 1)) * 0.018}
                      onOpen={openDoor}
                      onLocked={refuse}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {!ready && (
        <motion.div
          className="pointer-events-none fixed inset-0 z-10"
          style={{ transformOrigin: mouth }}
          variants={{ open: { opacity: 1, scaleX: 1, scaleY: 1 }, collapsed }}
        >
          <UnwrapStage origin={origin} slots={slots} onBurst={startReveal} onLanded={finishIntro} />
        </motion.div>
      )}
    </motion.dialog>
  );
}
