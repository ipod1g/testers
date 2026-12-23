import { motion, type MotionValue, useTransform } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { BASE, BEVEL, LID, LIT, REST_TURN, shadeAt, TILT, WALLS } from "./geometry";
import type { GiftRig } from "./useGiftRig";

const RIBBON = 0.15;
/** Neighbouring faces overlap by this much, so no gap shows between them. */
const SEAM = 0.01;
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

/** How dark a side is right now. Light inside the box shines through and washes the shadow out. */
const shadeOf = (rig: GiftRig, angle: number) =>
  shadeAt(rig.turn.get() + angle) * (1 - rig.charge.get() * (1 - LIT.shade));

interface WallProps {
  angle: number;
  /** Size and place, from `plane`. */
  style: CSSProperties;
  rig: GiftRig;
  opacity?: MotionValue<number>;
  children?: ReactNode;
}

/** One side of the gift. It darkens as it turns away from the light. */
function Wall({ angle, style, rig, opacity, children }: WallProps) {
  const shade = useTransform(() => shadeOf(rig, angle));
  const glow = useTransform(rig.charge, [0, 1], [0, LIT.glow]);
  return (
    <motion.div
      className="absolute overflow-hidden bg-box backface-hidden"
      style={{ ...style, opacity }}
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

/** What the bevel leaves of the lid's flat faces, and the bevel's own width. */
const TOP = LID.size - BEVEL.cut * 2;
const RIM = LID.height - BEVEL.cut;
const BEVEL_WIDTH = BEVEL.cut * Math.SQRT2;

/** From the bow to the lid's rim: across the top, over the bevel and down the side. */
const LID_RIBBON_LENGTH = TOP / 2 + BEVEL_WIDTH + RIM;

/** How much ribbon is left on one stretch of the lid, as the whole length is pulled in. */
function useStretch(lidRibbon: MotionValue<number>, start: number, length: number) {
  return useTransform(lidRibbon, (left) =>
    Math.min(1, Math.max(0, (left * LID_RIBBON_LENGTH - start) / length)),
  );
}

interface LidSideProps {
  angle: number;
  rig: GiftRig;
  opacity: MotionValue<number>;
}

/**
 * The cut between one side of the lid and its top. Light, shadow and ribbon are painted
 * as one background: a clipped face with a layer for each, like a Wall has, is slow.
 */
function Bevel({ angle, rig, opacity }: LidSideProps) {
  const ribbon = useStretch(rig.lidRibbon, TOP / 2, BEVEL_WIDTH);
  const background = useTransform(() => {
    const fade = (color: string, amount: number) => {
      // Rounded, so tiny changes don't cause a repaint.
      const [lower, upper] = BEVEL.light.map(
        (l) => `color-mix(in srgb, ${color} ${(amount * (1 - l) * 100).toFixed(1)}%, transparent)`,
      );
      return `linear-gradient(to top, ${lower}, ${upper})`;
    };
    return [
      fade("#0c0820", shadeOf(rig, angle)),
      fade("var(--color-spark)", rig.charge.get() * LIT.glow),
      `linear-gradient(to right, var(--color-ribbon), var(--color-ribbon-light), var(--color-ribbon)) top / ${em(RIBBON)} ${ribbon.get() * 100}% no-repeat`,
      fade("var(--color-box)", 1),
      "var(--color-box-top)",
    ].join(", ");
  });

  return (
    <motion.div
      className="absolute backface-hidden"
      style={{
        ...plane(
          LID.size + SEAM,
          BEVEL_WIDTH + SEAM,
          `rotateY(${angle}deg) translate3d(0, ${em((BEVEL.cut - LID.height) / 2)}, ${em((LID.size - BEVEL.cut) / 2)}) rotateX(45deg)`,
        ),
        opacity,
      }}
    >
      <motion.div
        className="size-full"
        style={{
          background,
          // The ends are cut at an angle too, to meet the bevel around the corner.
          clipPath: `polygon(${em(BEVEL.cut)} 0, calc(100% - ${em(BEVEL.cut)}) 0, 100% 100%, 0 100%)`,
        }}
      />
    </motion.div>
  );
}

/** One side of the lid, with its bevel. */
function LidSide({ angle, rig, opacity }: LidSideProps) {
  const ribbon = useStretch(rig.lidRibbon, TOP / 2 + BEVEL_WIDTH, RIM);
  return (
    <>
      <Wall
        angle={angle}
        rig={rig}
        opacity={opacity}
        style={plane(
          LID.size + SEAM,
          RIM,
          `rotateY(${angle}deg) translate3d(0, ${em(BEVEL.cut / 2)}, ${em(LID.size / 2)})`,
        )}
      >
        <RibbonStrip length={ribbon} />
      </Wall>
      <Bevel angle={angle} rig={rig} opacity={opacity} />
    </>
  );
}

/** The lid's shadow on the box below it. */
const LID_SHADOW = "linear-gradient(rgb(0 0 0 / 0.3), transparent 0.12em)";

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

/** Moves its children along with the lid. */
function OnLid({ rig, children }: { rig: GiftRig; children: ReactNode }) {
  const { lid, lidTilt } = rig;
  const y = useTransform(lid, (p) => em(LID.y - p * 1.7));
  const x = useTransform(lid, (p) => em(p * 0.12));
  const rotateZ = useTransform(() => lid.get() * 26 + lidTilt.get());
  const rotateX = useTransform(() => lid.get() * -34 + lidTilt.get() * 0.6);

  return (
    <motion.div className="absolute transform-3d" style={{ x, y, rotateX, rotateZ }}>
      {children}
    </motion.div>
  );
}

function Lid({ rig }: { rig: GiftRig }) {
  const { lid } = rig;
  const topRibbon = useStretch(rig.lidRibbon, 0, TOP / 2);
  // Opacity goes on the faces: on the group it would flatten the 3D.
  const opacity = useTransform(lid, [0, 0.5, 0.9], [1, 1, 0]);

  return (
    <OnLid rig={rig}>
      {WALLS.map((angle) => (
        <LidSide key={angle} angle={angle} rig={rig} opacity={opacity} />
      ))}
      <motion.div
        className="absolute overflow-hidden bg-box-top backface-hidden"
        style={{
          // A hair larger than the lid, so no gap opens along the edges as it tumbles.
          ...plane(TOP + SEAM, TOP + SEAM, `translateY(${em(-LID.height / 2)}) rotateX(90deg)`),
          opacity,
        }}
      >
        <motion.div
          className="absolute inset-y-0 bg-ribbon-light"
          style={{ width: em(RIBBON), left: `calc(50% - ${em(RIBBON / 2)})`, scaleY: topRibbon }}
        />
        <motion.div
          className="absolute inset-x-0 bg-ribbon-light"
          style={{ height: em(RIBBON), top: `calc(50% - ${em(RIBBON / 2)})`, scaleX: topRibbon }}
        />
      </motion.div>
      {/* Sits just under the top. Browsers can drop a sliver of a 3D face for a
          frame where two meet, and this keeps the gap from showing. */}
      <motion.div
        className="absolute bg-box-top backface-hidden"
        style={{
          ...plane(TOP, TOP, `translateY(${em(-LID.height / 2 + 0.012)}) rotateX(90deg)`),
          opacity,
        }}
      />
      <motion.div
        // The underside, for when the lid tumbles away.
        className="absolute bg-[#8f88a6] backface-hidden"
        style={{
          ...plane(LID.size, LID.size, `translateY(${em(LID.height / 2)}) rotateX(-90deg)`),
          opacity,
        }}
      />
    </OnLid>
  );
}

/** The mouth of the box: dim inside, until the light builds up. Seen whenever the lid is up. */
function Mouth({ charge }: { charge: MotionValue<number> }) {
  return (
    <div
      className="absolute bg-[#6f6888]"
      style={{
        ...plane(0.98, 0.98, `translateY(${em(BASE.y - BASE.height / 2 + 0.01)}) rotateX(90deg)`),
      }}
    >
      <motion.div
        className="absolute inset-0 bg-radial from-white via-white via-40% to-spark shadow-[0_0_0.14em_0.04em_var(--color-spark)]"
        style={{ opacity: charge }}
      />
    </div>
  );
}

interface LayerProps {
  rig: GiftRig;
  visibility?: MotionValue<"visible" | "hidden">;
  children: ReactNode;
}

/** One part of the gift, seen from the camera. */
function Layer({ rig, visibility, children }: LayerProps) {
  return (
    <motion.div
      className="absolute transform-3d"
      style={{ rotateX: TILT, rotateY: rig.turn, visibility }}
    >
      {children}
    </motion.div>
  );
}

/**
 * A CSS 3D gift box. Set `font-size` on a parent to size it (1em = box width)
 * and put `perspective` on that parent too, but not `transform-style: preserve-3d`.
 *
 * The camera always looks down on the gift, so its parts are simply stacked from
 * bottom to top. Left to sort this many faces by depth, browsers get some wrong.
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
    <>
      <Layer rig={rig} visibility={boxVisibility}>
        <div className="absolute transform-3d" style={{ transform: `translateY(${em(BASE.y)})` }}>
          {WALLS.map((angle) => (
            <Wall
              key={angle}
              angle={angle}
              rig={rig}
              style={plane(
                BASE.size + SEAM,
                BASE.height,
                `rotateY(${angle}deg) translateZ(${em(BASE.size / 2)})`,
              )}
            >
              <RibbonStrip length={rig.boxRibbon} />
              <div className="absolute inset-0" style={{ backgroundImage: LID_SHADOW }} />
            </Wall>
          ))}
        </div>
      </Layer>
      <Layer rig={rig} visibility={boxVisibility}>
        <Mouth charge={rig.charge} />
      </Layer>
      <Layer rig={rig}>
        <Lid rig={rig} />
      </Layer>
      <Layer rig={rig}>
        <OnLid rig={rig}>
          <Bow progress={rig.bow} />
        </OnLid>
      </Layer>
    </>
  );
}
