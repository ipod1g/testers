import { animate } from "motion/react";
import { useEffect, useEffectEvent, useRef } from "react";

const SHARPNESS = 28;
const EDGE = 1.2;

/** Alpha = threshold - SHARPNESS * field, so low values of the field vanish last. */
const cutoff = (threshold: number) =>
  `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-SHARPNESS} 0 0 0 ${threshold}`;

const GRADIENT = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1"/></linearGradient><rect width="100" height="100" fill="url(#g)"/></svg>',
)}`;

interface MeltFilterProps {
  id: string;
  width: number;
  height: number;
  seed: number;
  onMelted: () => void;
}

/**
 * An SVG filter that dissolves whatever uses it, top to bottom, with a ragged
 * glowing edge. It adds noise to a vertical gradient and slides a cutoff
 * through the result. Mount it to start melting.
 */
export function MeltFilter({ id, width, height, seed, onMelted }: MeltFilterProps) {
  const body = useRef<SVGFEColorMatrixElement>(null);
  const core = useRef<SVGFEColorMatrixElement>(null);
  const melted = useEffectEvent(onMelted);

  useEffect(() => {
    const controls = animate(SHARPNESS + EDGE, 0, {
      duration: 0.95,
      ease: [0.4, 0, 0.5, 1],
      onUpdate: (threshold) => {
        body.current?.setAttribute("values", cutoff(threshold));
        core.current?.setAttribute("values", cutoff(threshold - EDGE));
      },
      onComplete: () => melted(),
    });
    return () => controls.stop();
  }, []);

  return (
    <svg className="absolute size-0" aria-hidden>
      <filter id={id} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.035 0.02" numOctaves="3" seed={seed} />
        {/* Spread one noise channel over RGB and make it opaque. */}
        <feColorMatrix values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="noise" />
        <feImage
          href={GRADIENT}
          x="0"
          y="0"
          width={width}
          height={height}
          preserveAspectRatio="none"
          result="gradient"
        />
        <feComposite
          in="noise"
          in2="gradient"
          operator="arithmetic"
          k1="0"
          k2="0.5"
          k3="0.55"
          k4="-0.05"
          result="field"
        />
        <feColorMatrix ref={body} in="field" values={cutoff(SHARPNESS + EDGE)} result="bodyMask" />
        <feColorMatrix ref={core} in="field" values={cutoff(SHARPNESS)} result="coreMask" />
        <feComposite in="SourceGraphic" in2="bodyMask" operator="in" result="body" />
        <feComposite in="body" in2="coreMask" operator="out" result="edge" />
        <feFlood floodColor="#eee6ff" floodOpacity="0.9" />
        <feComposite in2="edge" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="body" />
          <feMergeNode in="glow" />
        </feMerge>
      </filter>
    </svg>
  );
}
