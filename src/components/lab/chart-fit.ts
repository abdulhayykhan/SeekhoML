/**
 * Viewport-fit chart frame style, audit fix pass group 4.
 *
 * Pairs with the .lab-chart-fit class in globals.css: the frame is
 * as wide as its column, but never taller than maxHeight at the
 * chart aspect ratio, so controls and live values keep room on the
 * same screen and the svg never letterboxes.
 */

import type { CSSProperties } from "react";

export function chartFitStyle(
  maxHeight: string,
  width: number,
  height: number,
): CSSProperties {
  return {
    "--chart-max-height": maxHeight,
    "--chart-aspect": String(width / height),
  } as CSSProperties;
}
