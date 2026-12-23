/** Turn this one number to make the whole unwrap calmer or wilder. */
const INTENSITY = 1;

/** When things happen, in seconds from the click. */
export const LAND_AT = 0.7;
export const YANK_AT = 0.76;
export const LID_YANK_AT = 0.93;
export const BOW_AT = 1.06;
const RATTLE_AT = 1.06;
/** The last landing sinks straight into a crouch... */
const INHALE_AT = 1.57;
/** ...where the box strains to hold itself together, until it can't. */
const STRAIN_AT = 1.6;
export const BURST_AT = 1.88;

/**
 * Every shove from the inside. The power grows and the gaps shrink, but the box
 * always lands before the next one: a heavy thing has to finish its fall.
 */
const HITS = [
  { at: YANK_AT + 0.05, power: 0.5 },
  { at: LID_YANK_AT + 0.05, power: 0.6 },
  { at: 1.19, power: 0.85 },
  { at: 1.385, power: 1.2 },
].map((hit, i) => ({ ...hit, side: i % 2 ? -1 : 1 }));

/** How long a full-power hit keeps the box off the floor. Longer feels heavier. */
const AIR_TIME = 0.17;
/** The lid is loose, so it follows a moment behind the box. */
const LID_LAG = 0.045;

/** How far the box is from rest. Lengths in em, angles in degrees. */
export interface Jolt {
  x: number;
  hop: number;
  tilt: number;
  /** 1 = normal height, lower = squashed. */
  squash: number;
  /** Lid travel, on the same 0-1 scale as the rig's `lid`. */
  lid: number;
  lidTilt: number;
  /** Extra size: the camera pushes in as the pressure builds. */
  zoom: number;
  charge: number;
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const ramp = (time: number, from: number, to: number) => clamp((time - from) / (to - from));
/** Thrown up, slowing at the top, falling back down. */
const toss = (p: number) => (p > 0 && p < 1 ? 4 * p * (1 - p) : 0);
/**
 * How something with mass answers a shove: it takes a moment to swing out, then
 * rocks back past the middle and settles. Peaks at about 1.
 */
const swing = (since: number, speed: number, damping: number) =>
  since < 0 ? 0 : 1.75 * Math.exp(-damping * since) * Math.sin(speed * since);
/** Hitting the floor: the weight sinks in, then pushes back. */
const thud = (since: number) => -0.17 * swing(since, 24, 12);

/** Where the box has been knocked to at `time`. */
export function joltAt(time: number): Jolt {
  let x = 0;
  let hop = 0;
  let tilt = 0;
  let squash = 1.1 * thud(time - LAND_AT);
  let lid = 0;
  let lidTilt = 0;

  for (const { at, power, side } of HITS) {
    const since = time - at;
    if (since < 0) continue;
    // Higher throws take longer to come down, as gravity would have it.
    const airTime = AIR_TIME * Math.sqrt(power);
    const height = power * toss(since / airTime);
    const lean = power * side * swing(since, 17, 7);
    x += 0.035 * lean;
    tilt += 7.5 * lean;
    hop += 0.15 * height;
    squash += 0.05 * height + power * thud(since - airTime);

    const late = since - LID_LAG;
    lid += 0.06 * power * toss(late / (airTime * 1.15));
    lidTilt -= 4 * power * side * swing(late, 20, 8);
  }

  // Under the hits, a low rumble. The lid is light, so it chatters the most.
  const pressure = ramp(time, RATTLE_AT, INHALE_AT);
  const rumble = pressure ** 1.5;
  x += rumble * 0.006 * Math.sin(time * 52);
  tilt += rumble * 0.5 * Math.sin(time * 43);
  lid += rumble * 0.018 * Math.abs(Math.sin(time * 27));
  lidTilt += rumble * 1.4 * Math.sin(time * 37 + 1);

  const inhale = Math.sin((ramp(time, INHALE_AT, INHALE_AT + 0.09) * Math.PI) / 2);
  const force = INTENSITY * (1 - inhale);
  const flicker = 0.85 + 0.15 * Math.sin(time * 31) * Math.sin(time * 17);

  // The final vibration. It speeds up from 11 to 15 shakes a second and no
  // further: a 60 Hz screen needs four frames to draw a shake, and anything
  // faster looks like dropped frames. All parts share one beat, so the box
  // trembles as a single object.
  const strain = ramp(time, STRAIN_AT, BURST_AT);
  const held = Math.max(0, time - STRAIN_AT);
  const shiver = INTENSITY * Math.min(1, held / 0.03) * (0.5 + 0.5 * strain);
  const beat = held * (70 + 45 * held);
  return {
    x: x * force + 0.028 * shiver * Math.sin(beat),
    hop: hop * force,
    tilt: tilt * force + 2.3 * shiver * Math.sin(beat),
    // The box swells as the pressure pushes back.
    squash: clamp(1 + squash * force, 0.7, 1.25) - 0.24 * inhale + 0.12 * strain ** 2,
    // The lid is forced up bit by bit, and the light gets out.
    lid: Math.min(lid * force + 0.055 * strain + 0.015 * shiver * (1 - Math.cos(beat)), 0.12),
    // Loose, so it swings a little behind the box.
    lidTilt: lidTilt * force - 3 * shiver * Math.sin(beat - 0.9),
    zoom: 0.16 * pressure ** 2 + 0.07 * strain ** 2,
    // Exactly 1 at the burst, to match the colour of the shards.
    charge: Math.max(pressure * flicker, inhale),
  };
}
