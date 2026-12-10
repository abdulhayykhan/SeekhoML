/**
 * SeekhoML logo.
 *
 * The mark is a neubrutalist rounded square on the dark navy background,
 * with five scatter dots in the five locked step accent colours rising
 * from bottom left to top right, and a bold white regression line
 * cutting through them and ending in a small arrowhead. No text lives
 * inside the mark, so it stays readable at 16 by 16. The wordmark next
 * to it reads Seekho in white with ML in teal.
 */

import { STEP_ACCENTS } from "@/lib/design-tokens";

export interface LogoProps {
  /** Width and height of the square mark in pixels. */
  size?: number;
  /** Show the SeekhoML wordmark next to the mark. */
  showWordmark?: boolean;
}

const DOTS: { x: number; y: number; color: string }[] = [
  { x: 110, y: 400, color: STEP_ACCENTS.dekho.color },
  { x: 185, y: 335, color: STEP_ACCENTS.khelo.color },
  { x: 260, y: 270, color: STEP_ACCENTS.samjho.color },
  { x: 335, y: 195, color: STEP_ACCENTS.train.color },
  { x: 410, y: 130, color: STEP_ACCENTS.test.color },
];

export function Logo({ size = 32, showWordmark = true }: LogoProps) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        aria-hidden={showWordmark ? true : undefined}
        role={showWordmark ? undefined : "img"}
        aria-label={showWordmark ? undefined : "SeekhoML logo"}
        data-testid="seekhoml-logo-mark"
      >
        <rect
          x="8"
          y="8"
          width="496"
          height="496"
          rx="112"
          fill="#0a0f1e"
          stroke="#eef2f8"
          strokeOpacity="0.25"
          strokeWidth="8"
        />
        <line
          x1="84"
          y1="428"
          x2="420"
          y2="104"
          stroke="#ffffff"
          strokeWidth="28"
          strokeLinecap="round"
        />
        <polygon points="456,72 436,124 400,96" fill="#ffffff" />
        {DOTS.map((dot) => (
          <circle
            key={dot.color}
            cx={dot.x}
            cy={dot.y}
            r="34"
            fill={dot.color}
          />
        ))}
      </svg>
      {showWordmark ? (
        <span className="text-lg font-bold tracking-tight text-foreground">
          <span>Seekho</span>
          <span style={{ color: STEP_ACCENTS.dekho.color }}>ML</span>
        </span>
      ) : null}
    </span>
  );
}
