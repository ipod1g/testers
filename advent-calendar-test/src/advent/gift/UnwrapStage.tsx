import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { useEffect, useEffectEvent, useState } from "react";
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
  /** Slots to fill. Null while the gift is still wrapped. */
  slots: Slot[] | null;
  /** The ribbon is off: time to measure the slots and pass them in. */
  onBurst: () => void;
  /** Every shard has landed. */
  onLanded: () => void;
}

const LANDING_MS = 1220;

/**
 * The opening act: the gift flies to the middle of the screen, unties itself,
 * and its walls break into 24 shards that land as the calendar's doors.
 */
export function UnwrapStage({ origin, slots, onBurst, onLanded }: UnwrapStageProps) {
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

  const mix = (from: number, to: number) => (p: number) => from + (to - from) * p;
  const flightX = useTransform(flight, mix(origin.x - stage.centerX, 0));
  const flightY = useTransform(
    flight,
    // Arc over the straight line, so it feels tossed rather than slid.
    (p) => mix(origin.y - stage.centerY, 0)(p) - Math.sin(p * Math.PI) * 50,
  );
  const flightScale = useTransform(flight, mix(origin.size / stage.size, 1));
  const x = useTransform(() => flightX.get() + 16 * quake.get() * Math.sin(quake.get() * 20));
  const y = useTransform(() => flightY.get() + 14 * quake.get() * Math.sin(quake.get() * 15 + 1));
  const scale = useTransform(() => flightScale.get() * (1 + zoom.get()));

  const boxX = useTransform(shift, (v) => `${v}em`);
  const boxY = useTransform(hop, (v) => `${-v}em`);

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
    timeline.then(() => {
      if (!cancelled) burst();
    });
    return () => {
      cancelled = true;
      timeline.stop();
    };
    // Motion values are stable, so this runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bursting = slots !== null;
  useEffect(() => {
    if (!bursting) return;
    // The shards share this box's transform, so it has to be at rest before they land.
    const settle = { duration: 0.25, ease: "easeOut" } as const;
    const release = [
      animate(rig.lid, 1, { duration: 0.7, ease: [0.05, 0.6, 0.3, 1] }),
      animate(squash, [null, 1.22, 1], { duration: 0.3, ease: "easeOut" }),
      animate(quake, [1, 0], { duration: 0.45, ease: "easeOut" }),
      ...[shift, hop, tilt, zoom, rig.lidTilt].map((value) => animate(value, 0, settle)),
    ];
    const timer = setTimeout(landed, LANDING_MS);
    return () => {
      release.forEach((animation) => animation.stop());
      clearTimeout(timer);
    };
    // Motion values are stable, so this runs once per burst.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bursting]);

  return (
    <motion.div
      aria-hidden
      className="absolute top-1/2 left-1/2 size-0"
      style={{ x, y, scale, fontSize: stage.size }}
    >
      <motion.div animate={{ opacity: bursting ? 0 : 1 }} transition={{ duration: 0.4 }}>
        <Sparkles count={24} dot={0.02} />
      </motion.div>
      {bursting && <Flash />}
      <motion.div
        className="absolute size-0"
        style={{ x: boxX, y: boxY, rotate: tilt, ...squashStyle }}
      >
        <div
          className="absolute size-0 transform-3d"
          style={{ perspective: `${PERSPECTIVE}em`, perspectiveOrigin: "0 0" }}
        >
          <GiftModel rig={rig} hideBox={bursting} />
          {slots?.map((slot, i) => (
            <FlyingShard
              key={i}
              shard={SHARDS[i]}
              slot={{ ...slot, x: slot.x - stage.centerX, y: slot.y - stage.centerY }}
              unit={stage.size}
              index={i}
            />
          ))}
        </div>
      </motion.div>
      <Puff progress={rig.bow} />
      {bursting && <Glitter />}
    </motion.div>
  );
}

const toPx = (pose: Pose, unit: number) => ({
  ...pose,
  x: pose.x * unit,
  y: pose.y * unit,
  z: pose.z * unit,
});

interface FlyingShardProps {
  shard: Shard;
  slot: Slot;
  unit: number;
  index: number;
}

/** One piece of the box wall on its way to becoming a door. */
function FlyingShard({ shard, slot, unit, index }: FlyingShardProps) {
  const wall = toPx(shard.wall, unit);
  const burst = toPx(shard.burst, unit);
  // Slightly smaller than its cell, so light shows through the cracks.
  const scaleX = (SHARD.width * unit * 0.94) / slot.width;
  const scaleY = (SHARD.height * unit * 0.9) / slot.height;
  // Finish on the nearest full turn, which looks identical to no rotation.
  const upright = Math.round(wall.rotateY / 360) * 360;

  // The lit wall as one flat colour, to match GiftModel's Wall without its layers.
  const lit = `color-mix(in srgb, var(--color-spark) ${LIT.glow * 100}%, var(--color-box))`;
  const paper = `color-mix(in srgb, #0c0820 ${shard.shade * LIT.shade * 100}%, ${lit})`;

  const duration = 0.95 + rand(index) * 0.2;
  // Crack for a frame or two, blow apart, then swoop home.
  const transition = {
    duration,
    times: [0, 0.03 / duration, 0.28 / duration, 1],
    ease: ["linear", [0.05, 0.8, 0.4, 1], [0.42, 0, 0.1, 1]] as const,
  };
  const path = (from: number, via: number, to: number) => [from, from, via, to];

  return (
    <motion.div
      className={`absolute overflow-hidden rounded-door ${slot.className}`}
      style={{
        width: slot.width,
        height: slot.height,
        left: -slot.width / 2,
        top: -slot.height / 2,
      }}
      // Scale must apply before the rotation, or tilted shards would shear.
      transformTemplate={({ x, y, z, rotateX, rotateY, rotateZ, scaleX, scaleY }) =>
        `translate3d(${x}, ${y}, ${z}) rotateX(${rotateX}) rotateY(${rotateY}) rotateZ(${rotateZ}) scale(${scaleX}, ${scaleY})`
      }
      initial={{ ...wall, scaleX, scaleY }}
      animate={{
        x: path(wall.x, burst.x, slot.x),
        y: path(wall.y, burst.y, slot.y),
        z: path(wall.z, burst.z, 0),
        rotateX: path(wall.rotateX, burst.rotateX, 0),
        rotateY: path(wall.rotateY, burst.rotateY, upright),
        rotateZ: path(0, burst.rotateZ, 0),
        scaleX: path(scaleX, scaleX, 1),
        scaleY: path(scaleY, scaleY, 1),
      }}
      transition={{ ...transition, ease: [...transition.ease] }}
    >
      <motion.div
        className="absolute inset-0"
        style={{ background: paper }}
        // The last keyframe has to sit at 1, or the browser fades back to the start value.
        animate={{ opacity: [1, 1, 0, 0] }}
        transition={{ duration, times: [0, 0.5, 0.9, 1], ease: "easeInOut" }}
      />
      {slot.lightsUp && (
        <motion.div
          className={`absolute inset-0 rounded-door ${doorSkin("today")}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: LANDING_MS / 1000 - 0.32, duration: 0.3, ease: "easeOut" }}
        />
      )}
    </motion.div>
  );
}

function Flash() {
  return (
    <motion.div
      className="absolute -top-[1.5em] -left-[1.5em] size-[3em] rounded-full bg-radial from-white via-spark/45 via-30% to-transparent to-70%"
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: [0.3, 0.9, 1.9], opacity: [0, 0.9, 0] }}
      transition={{ duration: 0.7, times: [0, 0.12, 1], ease: "easeOut" }}
    />
  );
}

function Glitter() {
  return Array.from({ length: 64 }, (_, i) => {
    const angle = rand(i + 200) * Math.PI * 2;
    const reach = randBetween(i + 260, 0.5, 2.6);
    const size = randBetween(i + 320, 0.014, 0.034);
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach * 0.8 - 0.35;
    return (
      <motion.span
        key={i}
        className="absolute rounded-full"
        style={{
          width: `${size}em`,
          height: `${size}em`,
          background: i % 3 ? "var(--color-spark)" : "#fff",
        }}
        initial={{ x: "0em", y: "0em", opacity: 0 }}
        animate={{
          x: ["0em", `${x}em`, `${x * 1.1}em`],
          y: ["0em", `${y}em`, `${y + 0.4}em`],
          opacity: [1, 1, 0],
        }}
        transition={{
          duration: randBetween(i + 380, 0.6, 1.1),
          times: [0, 0.4, 1],
          ease: "easeOut",
        }}
      />
    );
  });
}
