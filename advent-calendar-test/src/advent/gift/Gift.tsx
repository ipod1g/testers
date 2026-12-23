import { animate, motion, useAnimationFrame, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect } from "react";
import { PERSPECTIVE, REST_TURN } from "./geometry";
import { GiftModel } from "./GiftModel";
import { Puff } from "./Puff";
import { Sparkles } from "./Sparkles";
import { useGiftRig, useSquash } from "./useGiftRig";

/** Seconds the lid stays up, waiting for the calendar. Matches the dialog's collapse. */
export const CATCH_TIME = 0.46;
const LID_UP = 0.3;

interface GiftProps {
  /** Box width in px. Follows the font size around it when left out. */
  size?: number;
  /** Start with the lid up, swallow the collapsing calendar, then snap shut. */
  catching?: boolean;
}

/** A wrapped gift, gently swaying. */
export function Gift({ size, catching = false }: GiftProps) {
  const rig = useGiftRig(catching ? { lid: LID_UP, charge: 1 } : {});
  const squash = useMotionValue(1);
  const squashStyle = useSquash(squash);
  const puff = useMotionValue(0);
  const reducedMotion = useReducedMotion();
  const { turn, lid, charge } = rig;

  useAnimationFrame((time) => {
    if (!reducedMotion) turn.set(REST_TURN + Math.sin(time / 1600) * 9);
  });

  useEffect(() => {
    if (!catching) return;
    const timeline = animate([
      // Stretch up to meet the calendar...
      [squash, [1, 1.08], { duration: CATCH_TIME, ease: "easeOut" }],
      [lid, [LID_UP, LID_UP * 1.15], { duration: CATCH_TIME, ease: "easeOut", at: 0 }],
      // ...gulp, and clap the lid down.
      [
        lid,
        [LID_UP * 1.15, 0, 0.05, 0],
        { duration: 0.34, times: [0, 0.38, 0.65, 1], at: CATCH_TIME },
      ],
      [squash, [1.08, 0.78, 1.1, 0.96, 1], { duration: 0.6, ease: "easeInOut", at: CATCH_TIME }],
      [charge, [1, 0], { duration: 0.3, at: CATCH_TIME }],
      [puff, [0, 1], { duration: 0.8, ease: "linear", at: CATCH_TIME + 0.1 }],
    ]);
    return () => timeline.stop();
  }, [catching, squash, lid, charge, puff]);

  return (
    <div className="relative size-0" style={{ fontSize: size }} aria-hidden>
      <Sparkles />
      <motion.div className="absolute size-0" style={squashStyle}>
        <div
          className="absolute size-0"
          style={{ perspective: `${PERSPECTIVE}em`, perspectiveOrigin: "0 0" }}
        >
          <GiftModel rig={rig} />
        </div>
      </motion.div>
      {catching && <Puff progress={puff} count={12} />}
    </div>
  );
}
