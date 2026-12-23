import {
  animate,
  cubicBezier,
  easeInOut,
  easeOut,
  motion,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import { memo, useEffect, useEffectEvent, useState } from "react";
import { doorSkin } from "../doorSkin";
import { rand, randBetween } from "../random";
import { LIT, PERSPECTIVE, type Pose, REST_TURN, SHARD, type Shard, SHARDS } from "./geometry";
import { GiftModel } from "./GiftModel";
import { Puff } from "./Puff";
import { Sparkles } from "./Sparkles";
import { BOW_AT, BURST_AT, joltAt, LAND_AT, LID_YANK_AT, YANK_AT } from "./rattle";
import { useGiftRig, useSquash } from "./useGiftRig";

/** Where a shard lands, in viewport px, and the skin it should wear by then. */
export interface Slot {
  x: number;
  y: number;
  width: number;
  height: number;
  className: string;
  /** Today's door. Its white skin would strobe while tumbling, so it waits for the landing. */
  lightsUp: boolean;
}

/** The corner gift this one takes over from, in viewport px. */
export interface GiftOrigin {
  x: number;
  y: number;
  size: number;
}

interface UnwrapStageProps {
  origin: GiftOrigin;
  /** Where the shards will land. Null until the doors have been measured. */
  slots: Slot[] | null;
  /** The box just blew open. */
  onBurst: () => void;
  /** Every shard has landed. */
  onLanded: () => void;
}

/** Seconds from the burst until every shard is home. */
const LANDING = 1.22;

/**
 * The opening act: the gift flies to the middle of the screen, unties itself,
 * and its walls break into 24 shards that land as the calendar's doors.
 *
 * The shards and sparks are mounted from the start, hidden, and follow the
 * `flown` clock. Creating them at the burst would freeze the page for a few
 * frames at the worst possible moment. Memoised for the same reason: the
 * countdown behind it renders every second.
 */
export const UnwrapStage = memo(function UnwrapStage(props: UnwrapStageProps) {
  const { origin, slots, onBurst, onLanded } = props;
  const rig = useGiftRig();
  const flight = useMotionValue(0);
  const squash = useMotionValue(1);
  const squashStyle = useSquash(squash);
  const shift = useMotionValue(0);
  const hop = useMotionValue(0);
  const tilt = useMotionValue(0);
  const zoom = useMotionValue(0);
  // Shakes the whole scene when the box bursts.
  const quake = useMotionValue(0);

  // Fixed for the lifetime of the stage. A resize skips the intro instead.
  const [stage] = useState(() => ({
    centerX: window.innerWidth / 2,
    centerY: window.innerHeight / 2,
    size: Math.min(230, window.innerWidth * 0.42, window.innerHeight * 0.32),
  }));

  const between = (from: number, to: number) => (p: number) => mix(from, to, p);
  const flightX = useTransform(flight, between(origin.x - stage.centerX, 0));
  const flightY = useTransform(
    flight,
    // Arc over the straight line, so it feels tossed rather than slid.
    (p) => between(origin.y - stage.centerY, 0)(p) - Math.sin(p * Math.PI) * 50,
  );
  const flightScale = useTransform(flight, between(origin.size / stage.size, 1));
  const x = useTransform(() => flightX.get() + 16 * quake.get() * Math.sin(quake.get() * 20));
  const y = useTransform(() => flightY.get() + 14 * quake.get() * Math.sin(quake.get() * 15 + 1));
  const scale = useTransform(() => flightScale.get() * (1 + zoom.get()));

  const boxX = useTransform(shift, (v) => `${v}em`);
  const boxY = useTransform(hop, (v) => `${-v}em`);

  // Seconds since the burst.
  const flown = useMotionValue(0);
  const boxVisibility = useTransform(flown, (t) => (t > 0 ? "hidden" : "visible"));
  const debrisVisibility = useTransform(flown, (t) => (t > 0 ? "visible" : "hidden"));
  const dustOpacity = useTransform(flown, [0, 0.4], [1, 0]);

  const clock = useMotionValue(0);
  useMotionValueEvent(clock, "change", (time) => {
    const jolt = joltAt(time);
    shift.set(jolt.x);
    hop.set(jolt.hop);
    tilt.set(jolt.tilt);
    squash.set(jolt.squash);
    zoom.set(jolt.zoom);
    rig.lid.set(jolt.lid);
    rig.lidTilt.set(jolt.lidTilt);
    rig.charge.set(jolt.charge);
  });

  const burst = useEffectEvent(onBurst);
  const landed = useEffectEvent(onLanded);

  useEffect(() => {
    let cancelled = false;
    const { turn, boxRibbon, lidRibbon, bow } = rig;
    const timeline = animate([
      // Drives every shake and knock, see rattle.ts.
      [clock, [0, BURST_AT], { duration: BURST_AT, ease: "linear", at: 0 }],

      [flight, [0, 1], { duration: LAND_AT, ease: [0.45, 0, 0.2, 1], at: 0 }],
      [turn, [REST_TURN - 360, REST_TURN], { duration: 0.8, ease: [0.3, 0, 0.15, 1], at: 0 }],
      // The ribbon whips up the sides, snaps into the bow, and the bow flies off.
      [boxRibbon, [1, 0], { duration: 0.2, ease: [0.6, 0, 0.9, 0.6], at: YANK_AT }],
      [lidRibbon, [1, 0], { duration: 0.14, ease: "easeIn", at: LID_YANK_AT }],
      [bow, [0, 1], { duration: 0.6, ease: [0.1, 0.6, 0.5, 1], at: BOW_AT }],
    ]);
    let release: { stop: () => void }[] = [];
    timeline.then(() => {
      if (cancelled) return;
      // The shards share this box's transform, so it has to be at rest before they land.
      const settle = { duration: 0.25, ease: "easeOut" } as const;
      const fallout = animate(flown, [0, LANDING], { duration: LANDING, ease: "linear" });
      release = [
        fallout,
        animate(rig.lid, 1, { duration: 0.7, ease: [0.05, 0.6, 0.3, 1] }),
        animate(squash, [null, 1.22, 1], { duration: 0.3, ease: "easeOut" }),
        animate(quake, [1, 0], { duration: 0.45, ease: "easeOut" }),
        ...[shift, hop, tilt, zoom, rig.lidTilt].map((value) => animate(value, 0, settle)),
      ];
      fallout.then(() => {
        if (!cancelled) landed();
      });
      burst();
    });
    return () => {
      cancelled = true;
      timeline.stop();
      release.forEach((animation) => animation.stop());
    };
    // Motion values are stable, so this runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      aria-hidden
      className="absolute top-1/2 left-1/2 size-0"
      style={{ x, y, scale, fontSize: stage.size }}
    >
      <motion.div style={{ opacity: dustOpacity }}>
        <Sparkles count={24} dot={0.02} />
      </motion.div>
      <Flash flown={flown} />
      <motion.div
        className="absolute size-0"
        style={{ x: boxX, y: boxY, rotate: tilt, ...squashStyle }}
      >
        <div
          className="absolute size-0 transform-3d"
          style={{ perspective: `${PERSPECTIVE}em`, perspectiveOrigin: "0 0" }}
        >
          <GiftModel rig={rig} boxVisibility={boxVisibility} />
          <motion.div className="absolute transform-3d" style={{ visibility: debrisVisibility }}>
            {slots?.map((slot, i) => (
              <FlyingShard
                key={i}
                shard={SHARDS[i]}
                slot={{ ...slot, x: slot.x - stage.centerX, y: slot.y - stage.centerY }}
                unit={stage.size}
                index={i}
                flown={flown}
              />
            ))}
          </motion.div>
        </div>
      </motion.div>
      <Puff progress={rig.bow} />
      <motion.div className="absolute" style={{ visibility: debrisVisibility }}>
        <Glitter flown={flown} />
      </motion.div>
    </motion.div>
  );
});

const toPx = (pose: Pose, unit: number) => ({
  ...pose,
  x: pose.x * unit,
  y: pose.y * unit,
  z: pose.z * unit,
});

/** 0-1 progress of `time` between two moments. */
const ramp = (time: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));
const mix = (from: number, to: number, p: number) => from + (to - from) * p;

/** Crack for a frame or two, blow apart, then swoop home. */
const CRACKED = 0.03;
const APART = 0.28;
const blowApart = cubicBezier(0.05, 0.8, 0.4, 1);
const swoopHome = cubicBezier(0.42, 0, 0.1, 1);

interface FlyingShardProps {
  shard: Shard;
  slot: Slot;
  unit: number;
  index: number;
  flown: MotionValue<number>;
}

/** One piece of the box wall on its way to becoming a door. */
function FlyingShard({ shard, slot, unit, index, flown }: FlyingShardProps) {
  const wall = toPx(shard.wall, unit);
  const burst = toPx(shard.burst, unit);
  // Slightly smaller than its cell, so light shows through the cracks.
  const scaleX = (SHARD.width * unit * 0.94) / slot.width;
  const scaleY = (SHARD.height * unit * 0.9) / slot.height;
  // Finish on the nearest full turn, which looks identical to no rotation.
  const upright = Math.round(wall.rotateY / 360) * 360;
  const duration = 0.95 + rand(index) * 0.2;

  const transform = useTransform(flown, (t) => {
    const out = blowApart(ramp(t, CRACKED, APART));
    const home = swoopHome(ramp(t, APART, duration));
    const path = (from: number, via: number, to: number) => mix(mix(from, via, out), to, home);
    // Scale must apply before the rotation, or tilted shards would shear.
    return [
      `translate3d(${path(wall.x, burst.x, slot.x)}px, ${path(wall.y, burst.y, slot.y)}px, ${path(wall.z, burst.z, 0)}px)`,
      `rotateX(${path(wall.rotateX, burst.rotateX, 0)}deg)`,
      `rotateY(${path(wall.rotateY, burst.rotateY, upright)}deg)`,
      `rotateZ(${path(0, burst.rotateZ, 0)}deg)`,
      `scale(${mix(scaleX, 1, home)}, ${mix(scaleY, 1, home)})`,
    ].join(" ");
  });
  const paperOpacity = useTransform(flown, [duration * 0.5, duration * 0.9], [1, 0], {
    ease: easeInOut,
  });

  // The lit wall as one flat colour, to match GiftModel's Wall without its layers.
  const lit = `color-mix(in srgb, var(--color-spark) ${LIT.glow * 100}%, var(--color-box))`;
  const paper = `color-mix(in srgb, #0c0820 ${shard.shade * LIT.shade * 100}%, ${lit})`;

  return (
    <motion.div
      className={`absolute overflow-hidden rounded-door ${slot.className}`}
      style={{
        width: slot.width,
        height: slot.height,
        left: -slot.width / 2,
        top: -slot.height / 2,
        transform,
      }}
    >
      <motion.div
        className="absolute inset-0"
        style={{ background: paper, opacity: paperOpacity }}
      />
      {slot.lightsUp && <TodayLight flown={flown} />}
    </motion.div>
  );
}

/** Turns a landed shard into today's bright door. */
function TodayLight({ flown }: { flown: MotionValue<number> }) {
  const opacity = useTransform(flown, [LANDING - 0.32, LANDING - 0.02], [0, 1], { ease: easeOut });
  return (
    <motion.div
      className={`absolute inset-0 rounded-door ${doorSkin("today")}`}
      style={{ opacity }}
    />
  );
}

function Flash({ flown }: { flown: MotionValue<number> }) {
  const scale = useTransform(flown, [0, 0.08, 0.7], [0.3, 0.9, 1.9], { ease: easeOut });
  const opacity = useTransform(flown, [0, 0.08, 0.7], [0, 0.9, 0], { ease: easeOut });
  return (
    <motion.div
      className="absolute -top-[1.5em] -left-[1.5em] size-[3em] rounded-full bg-radial from-white via-spark/45 via-30% to-transparent to-70%"
      style={{ scale, opacity }}
    />
  );
}

function Glitter({ flown }: { flown: MotionValue<number> }) {
  return Array.from({ length: 64 }, (_, i) => <Glint key={i} seed={i} flown={flown} />);
}

function Glint({ seed, flown }: { seed: number; flown: MotionValue<number> }) {
  const angle = rand(seed + 200) * Math.PI * 2;
  const reach = randBetween(seed + 260, 0.5, 2.6);
  const size = randBetween(seed + 320, 0.014, 0.034);
  const life = randBetween(seed + 380, 0.6, 1.1);
  const x = Math.cos(angle) * reach;
  const y = Math.sin(angle) * reach * 0.8 - 0.35;

  // Shoots out, then drifts down as it fades.
  const transform = useTransform(flown, (t) => {
    const out = easeOut(ramp(t, 0, life * 0.4));
    const fall = easeOut(ramp(t, life * 0.4, life));
    return `translate(${x * (out + 0.1 * fall)}em, ${y * out + 0.4 * fall}em)`;
  });
  const opacity = useTransform(flown, [life * 0.4, life], [1, 0], { ease: easeOut });

  return (
    <motion.span className="absolute" style={{ transform, opacity }}>
      <span
        className="absolute rounded-full"
        style={{
          width: `${size}em`,
          height: `${size}em`,
          background: seed % 3 ? "var(--color-spark)" : "#fff",
        }}
      />
    </motion.span>
  );
}
