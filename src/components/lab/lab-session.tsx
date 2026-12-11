"use client";

/**
 * Lab session context, audit fix pass group 1.
 *
 * LabShell renders one step panel at a time, so leaving a step
 * unmounts its panel. In-progress quiz and challenge state used to
 * die with that unmount: answering 7 of 8 questions, leaving, and
 * coming back restarted the quiz. LabShell now provides this
 * session store for the whole lab visit. QuizEngine and
 * ChallengePanel save a snapshot of their state here on every
 * change and restore it when they remount inside the same lab, so
 * in-session state survives step changes in every lab. The store
 * lives only in memory for one LabShell mount: a reload starts a
 * fresh quiz, while saved progress, including given-up challenges,
 * still comes from the progress store.
 *
 * The session also carries the shell step selection, so quiz
 * review links switch step in page through LabShell instead of
 * following a plain anchor that reloads the page and destroys the
 * results. Outside a LabShell the context is null and both
 * components keep their standalone behaviour.
 */

import { createContext, useContext } from "react";

import type { StepId } from "@/lib/design-tokens";

export interface LabSession {
  /** Switch the shell to a step in page, with no page reload. */
  selectStep: (step: StepId) => void;
  /** Read a saved in-session snapshot, or undefined when none exists. */
  getState: <T>(key: string) => T | undefined;
  /** Save an in-session snapshot under a key. */
  setState: (key: string, value: unknown) => void;
}

export const LabSessionContext = createContext<LabSession | null>(null);

/** The lab session of the enclosing LabShell, or null standalone. */
export function useLabSession(): LabSession | null {
  return useContext(LabSessionContext);
}
