"use client";

/**
 * MotionProvider, Phase 6 Step 6.4.
 *
 * One MotionConfig for the labs with reducedMotion set to user,
 * so every Framer Motion transform and layout animation in the lab
 * shell, in Dekho, in the quiz, and in challenges is turned off
 * when the learner prefers reduced motion. The home page uses CSS
 * fade-up instead of Framer Motion since audit group 6, and the
 * About page has no motion at all, so neither downloads Framer
 * Motion. Opacity
 * fades may remain, which is the Framer Motion reduced motion
 * behaviour. The Dekho player also disables autoplay under reduced
 * motion, and globals.css turns off CSS animation and transitions.
 */

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
