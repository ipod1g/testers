import { rand, randBetween } from "../random";

/**
 * The gift is modelled in units of its own width: 1 unit = 1em in GiftModel.
 * y points down and the origin is the middle of the box.
 */
export const BASE = { size: 1, height: 0.7, y: 0.13 };
export const LID = { size: 1.08, height: 0.26, y: -0.33 };
/**
 * The lid's top edges are cut off at 45 degrees. `light` is how brightly the lower and
 * upper edge of that cut catch the light: 0 = like the sides, 1 = like the top. The
 * blend between them is what makes a flat cut look soft.
 */
export const BEVEL = { cut: 0.045, light: [0.35, 0.9] };

/** How far the camera looks down on the gift, in degrees. */
export const TILT = -24;
/** The gift's resting spin, in degrees. */
export const REST_TURN = 32;
/** Camera distance, in units. */
export const PERSPECTIVE = 5;

/** Side walls by their angle around the box. */
export const WALLS = [0, 90, 180, 270];

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** How dark a wall is (0-1) when facing `angle`, lit from the front left. */
export function shadeAt(angle: number) {
  const light = -0.6 * Math.sin(toRad(angle)) + 0.8 * Math.cos(toRad(angle));
  return 0.04 + 0.26 * (1 - Math.max(0, light));
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
}

export interface Shard {
  /** Where the shard sits as part of the box wall. */
  wall: Pose;
  /** Where the burst throws it. */
  burst: Pose;
  shade: number;
}

const COLS = 2;
const ROWS = 3;
export const SHARD = { width: BASE.size / COLS, height: BASE.height / ROWS };

/** Cuts the four walls into 2x3 pieces: 24 shards, one for every door. */
export const SHARDS: Shard[] = WALLS.flatMap((angle, wallIndex) =>
  Array.from({ length: COLS * ROWS }, (_, i) => {
    const seed = wallIndex * COLS * ROWS + i;
    const along = ((i % COLS) + 0.5) * SHARD.width - BASE.size / 2;
    const down = BASE.y + (Math.floor(i / COLS) + 0.5) * SHARD.height - BASE.height / 2;
    const spin = toRad(angle + REST_TURN);
    const tilt = toRad(TILT);

    // Rotate the wall position around Y, then tilt it toward the camera.
    const x = along * Math.cos(spin) + (BASE.size / 2) * Math.sin(spin);
    const depth = -along * Math.sin(spin) + (BASE.size / 2) * Math.cos(spin);
    const y = down * Math.cos(tilt) - depth * Math.sin(tilt);
    const z = down * Math.sin(tilt) + depth * Math.cos(tilt);

    const reach = randBetween(seed, 1.9, 2.5);
    return {
      wall: { x, y, z, rotateX: TILT, rotateY: angle + REST_TURN, rotateZ: 0 },
      burst: {
        x: x * reach,
        y: y * reach * 0.8 + randBetween(seed + 40, -0.15, 0.15),
        z: z * 1.3,
        rotateX: TILT + (rand(seed + 80) - 0.5) * 50,
        rotateY: angle + REST_TURN + (rand(seed + 120) - 0.5) * 50,
        rotateZ: (rand(seed + 160) - 0.5) * 50,
      },
      shade: shadeAt(angle + REST_TURN),
    };
  }),
);

/** A fully lit wall: how much light shines through, and how much shadow is left. */
export const LIT = { glow: 0.4, shade: 0.5 };
