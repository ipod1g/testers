import { type MotionValue, useMotionValue, useTransform } from "motion/react";
import { REST_TURN } from "./geometry";

/** The moving parts of the gift. Animate these to unwrap it. */
export interface GiftRig {
  /** Spin around the vertical axis, in degrees. */
  turn: MotionValue<number>;
  /** Ribbon length around the box, 1 = fully wrapped. */
  boxRibbon: MotionValue<number>;
  /** Ribbon length around the lid, 1 = fully wrapped. */
  lidRibbon: MotionValue<number>;
  /** 0 = bow tied on top, 1 = bow gone. */
  bow: MotionValue<number>;
  /** 0 = lid closed, 1 = lid gone. */
  lid: MotionValue<number>;
  /** Extra lean of the lid as it rattles, in degrees. */
  lidTilt: MotionValue<number>;
  /** Light building up inside the box, 0-1. Leaks out under a raised lid. */
  charge: MotionValue<number>;
}

export function useGiftRig(start: { lid?: number; charge?: number } = {}): GiftRig {
  return {
    turn: useMotionValue(REST_TURN),
    boxRibbon: useMotionValue(1),
    lidRibbon: useMotionValue(1),
    bow: useMotionValue(0),
    lid: useMotionValue(start.lid ?? 0),
    lidTilt: useMotionValue(0),
    charge: useMotionValue(start.charge ?? 0),
  };
}

/** Squash and stretch that keeps its volume. 1 = normal, lower = flatter and wider. */
export function useSquash(squash: MotionValue<number>) {
  return {
    scaleY: squash,
    scaleX: useTransform(squash, (s) => 1 + (1 - s) * 0.7),
    // The bottom of the box, so it squashes against the floor.
    transformOrigin: "0 0.48em",
  };
}
