import { motion, useTransform, type MotionValue } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { BASE, LID, LIT, REST_TURN, shadeAt, TILT, WALLS } from "./geometry";
import type { GiftRig } from "./useGiftRig";

const RIBBON = 0.15;
const em = (value: number) => `${value}em`;

/** Centres a flat w x h rectangle on its parent's origin, then places it in 3D. */
function plane(width: number, height: number, transform: string): CSSProperties {
  return {
    width: em(width),
    height: em(height),
    left: em(-width / 2),
    top: em(-height / 2),
    transform,
  };
}

interface WallProps {
  angle: number;
  size: number;
  height: number;
  rig: GiftRig;
  opacity?: MotionValue<number>;
  children?: ReactNode;
}

/** One side of a box. It darkens as it turns away from the light. */
function Wall({ angle, size, height, rig, opacity, children }: WallProps) {
  // Light inside the box shines through the paper and washes the shadow out.
  const shade = useTransform(
    () => shadeAt(rig.turn.get() + angle) * (1 - rig.charge.get() * (1 - LIT.shade)),
  );
  const glow = useTransform(rig.charge, [0, 1], [0, LIT.glow]);
  return (
    <motion.div
      className="absolute overflow-hidden bg-box"
      style={{
        ...plane(size, height, `rotateY(${angle}deg) translateZ(${em(size / 2)})`),
        opacity,
      }}
    >
      {children}
      <motion.div className="absolute inset-0 bg-spark" style={{ opacity: glow }} />
      <motion.div className="absolute inset-0 bg-[#0c0820]" style={{ opacity: shade }} />
    </motion.div>
  );
}

function RibbonStrip({ length }: { length: MotionValue<number> }) {
  return (
    <motion.div
      className="absolute inset-y-0 bg-linear-to-r from-ribbon via-ribbon-light to-ribbon shadow-[0_0_0.05em_rgb(30_10_80/0.45)]"
      style={{
        width: em(RIBBON),
        left: `calc(50% - ${em(RIBBON / 2)})`,
        scaleY: length,
        // The loose ends whip up toward the bow.
        transformOrigin: "50% 0%",
      }}
    />
  );
}

const LOOP_STEPS = 14;
const BOW_RIBBON = 0.19;
/** Leans the bow back, so the camera sees the ribbon's face and not just its edge. */
const BOW_LEAN = -22;

/** A bow loop: a closed bezier curve, sliced into short flat pieces of ribbon. */
const LOOP = Array.from({ length: LOOP_STEPS }, (_, i) => {
  const at = (t: number) => {
    const a = 3 * (1 - t) ** 2 * t;
    const b = 3 * (1 - t) * t ** 2;
    return { x: a * 0.16 + b * 0.98, y: a * -0.86 + b * -0.5 };
  };
  const from = at(i / LOOP_STEPS);
  const to = at((i + 1) / LOOP_STEPS);
  return {
    x: (from.x + to.x) / 2,
    y: (from.y + to.y) / 2,
    length: Math.hypot(to.x - from.x, to.y - from.y) * 1.18,
    angle: (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI,
    // The first half of the curve is the sunlit outside, the rest is the inside.
    light: Math.max(0, Math.sin((i / LOOP_STEPS) * Math.PI * 1.35 + 0.25)),
  };
});

function BowLoop({ side }: { side: 1 | -1 }) {
  return LOOP.map((piece, i) => (
    <div
      key={i}
      className="absolute"
      style={{
        ...plane(
          piece.length,
          BOW_RIBBON,
          `translate3d(${em(piece.x * side)}, ${em(piece.y)}, 0) rotateZ(${piece.angle * side}deg) rotateX(90deg)`,
        ),
        background: `color-mix(in oklab, var(--color-ribbon-light) ${Math.round(piece.light * 100)}%, var(--color-ribbon-dark))`,
      }}
    />
  ));
}

function Bow({ progress }: { progress: MotionValue<number> }) {
  const y = useTransform(progress, (p) => em(-p * 1.1));
  const rotateZ = useTransform(progress, [0, 1], [0, 38]);
  const rotateY = useTransform(progress, [0, 1], [-REST_TURN, 110]);
  const scale = useTransform(progress, [0, 0.12, 0.6, 1], [1, 1.1, 0.95, 0]);

  return (
    <motion.div
      className="absolute transform-3d"
      style={{ top: em(-LID.height / 2), y, rotateZ, rotateY, scale }}
    >
      <div className="absolute transform-3d" style={{ transform: `rotateX(${BOW_LEAN}deg)` }}>
        <BowLoop side={1} />
        <BowLoop side={-1} />
      </div>
      {[0, 90, 180, 270].map((angle) => (
        <div
          key={angle}
          className="absolute bg-linear-to-b from-ribbon-light to-ribbon"
          style={plane(
            0.15,
            0.13,
            `translateY(${em(-0.05)}) rotateY(${angle}deg) translateZ(${em(0.075)})`,
          )}
        />
      ))}
      <div
        className="absolute bg-ribbon-light"
        style={plane(0.15, 0.15, `translateY(${em(-0.115)}) rotateX(90deg)`)}
      />
    </motion.div>
  );
}

function Lid({ rig }: { rig: GiftRig }) {
  const { lid, lidTilt, lidRibbon } = rig;
  const y = useTransform(lid, (p) => em(LID.y - p * 1.7));
  const x = useTransform(lid, (p) => em(p * 0.12));
  const rotateZ = useTransform(() => lid.get() * 26 + lidTilt.get());
  const rotateX = useTransform(() => lid.get() * -34 + lidTilt.get() * 0.6);
  // Opacity goes on the faces: on the group it would flatten the 3D.
  const opacity = useTransform(lid, [0, 0.5, 0.9], [1, 1, 0]);

  return (
    <motion.div className="absolute transform-3d" style={{ x, y, rotateX, rotateZ }}>
      {WALLS.map((angle) => (
        <Wall
          key={angle}
          angle={angle}
          size={LID.size}
          height={LID.height}
          rig={rig}
          opacity={opacity}
        >
          <RibbonStrip length={lidRibbon} />
        </Wall>
      ))}
      <motion.div
        className="absolute bg-box-top"
        style={{
          // A hair larger than the lid, so no gap opens along the edges as it tumbles.
          ...plane(
            LID.size + 0.016,
            LID.size + 0.016,
            `translateY(${em(-LID.height / 2)}) rotateX(90deg)`,
          ),
          opacity,
        }}
      >
        <motion.div
          className="absolute inset-y-0 bg-ribbon-light"
          style={{ width: em(RIBBON), left: `calc(50% - ${em(RIBBON / 2)})`, scaleY: lidRibbon }}
        />
        <motion.div
          className="absolute inset-x-0 bg-ribbon-light"
          style={{ height: em(RIBBON), top: `calc(50% - ${em(RIBBON / 2)})`, scaleX: lidRibbon }}
        />
      </motion.div>
      {/* Sits just under the top. Browsers can drop a sliver of a 3D face for a
          frame where two meet, and this keeps the gap from showing. */}
      <motion.div
        className="absolute bg-box-top"
        style={{
          ...plane(LID.size, LID.size, `translateY(${em(-LID.height / 2 + 0.012)}) rotateX(90deg)`),
          opacity,
        }}
      />
      <motion.div
        // Faces down and is only drawn from below, so it can't flicker through the top.
        className="absolute bg-[#8f88a6] backface-hidden"
        style={{
          ...plane(LID.size, LID.size, `translateY(${em(LID.height / 2)}) rotateX(-90deg)`),
          opacity,
        }}
      />
      <Bow progress={rig.bow} />
    </motion.div>
  );
}

/** A glowing sheet across the mouth of the box, seen whenever the lid is up. */
function InnerLight({ charge }: { charge: MotionValue<number> }) {
  return (
    <motion.div
      className="absolute bg-radial from-white via-white via-40% to-spark shadow-[0_0_0.14em_0.04em_var(--color-spark)]"
      style={{
        ...plane(0.98, 0.98, `translateY(${em(BASE.y - BASE.height / 2 + 0.01)}) rotateX(90deg)`),
        opacity: charge,
      }}
    />
  );
}

/**
 * A CSS 3D gift box. Set `font-size` on a parent to size it (1em = box width)
 * and put `perspective` on that parent too.
 */
export function GiftModel({
  rig,
  boxVisibility,
}: {
  rig: GiftRig;
  /** Hides everything but the lid. */
  boxVisibility?: MotionValue<"visible" | "hidden">;
}) {
  return (
    <motion.div className="absolute transform-3d" style={{ rotateX: TILT, rotateY: rig.turn }}>
      <motion.div className="absolute transform-3d" style={{ visibility: boxVisibility }}>
        {WALLS.map((angle) => (
          <div
            key={angle}
            className="absolute transform-3d"
            style={{ transform: `translateY(${em(BASE.y)})` }}
          >
            <Wall angle={angle} size={BASE.size} height={BASE.height} rig={rig}>
              <RibbonStrip length={rig.boxRibbon} />
              <div className="absolute inset-x-0 top-0 h-[0.12em] bg-linear-to-b from-black/30 to-transparent" />
            </Wall>
          </div>
        ))}
        <InnerLight charge={rig.charge} />
      </motion.div>
      <Lid rig={rig} />
    </motion.div>
  );
}
