/** Stable pseudo-random number in [0, 1), so particles don't reshuffle on re-render. */
export function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function randBetween(seed: number, min: number, max: number) {
  return min + rand(seed) * (max - min);
}
