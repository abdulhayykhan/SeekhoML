/**
 * Overall progress summary for the home page, Phase 5 Step 5.5.
 *
 * One pure summary across all 9 labs, the 5 model labs and the 4
 * foundations mini-labs: completed steps out of every lab step, the
 * ring percent, passed challenges out of every known challenge, and
 * the current day streak. Totals are derived from the lab id lists,
 * the step order, and the shared challenge id constants, never from a
 * number hardcoded in the home component. Only known unique steps and
 * known challenge ids for that lab are counted, so corrupt or stale
 * saved ids can never push a total past its cap.
 */

import { LAB_CHALLENGE_IDS } from "../challenges/challenge-ids";
import { STEP_ORDER } from "../design-tokens";
import { FOUNDATION_IDS } from "../foundations/foundations";
import { MODEL_IDS } from "../models/types";
import {
  currentStreak,
  getLabProgress,
  type LabId,
  type ProgressStore,
} from "../progress/progress";

export const ALL_LAB_IDS: readonly LabId[] = [...MODEL_IDS, ...FOUNDATION_IDS];

export interface OverallProgress {
  completedSteps: number;
  totalSteps: number;
  /** Whole percent complete, 0 to 100, for the ring and its text. */
  percent: number;
  challengesPassed: number;
  totalChallenges: number;
  streak: number;
}

export function overallProgress(
  store: ProgressStore,
  today: Date = new Date(),
): OverallProgress {
  let completedSteps = 0;
  let challengesPassed = 0;
  let totalChallenges = 0;
  for (const labId of ALL_LAB_IDS) {
    const lab = getLabProgress(store, labId);
    completedSteps += STEP_ORDER.filter((step) =>
      lab.completedSteps.includes(step),
    ).length;
    const knownIds = LAB_CHALLENGE_IDS[labId];
    totalChallenges += knownIds.length;
    challengesPassed += knownIds.filter((id) =>
      lab.challengesPassed.includes(id),
    ).length;
  }
  const totalSteps = ALL_LAB_IDS.length * STEP_ORDER.length;
  return {
    completedSteps,
    totalSteps,
    percent:
      totalSteps === 0
        ? 0
        : Math.min(100, Math.round((completedSteps / totalSteps) * 100)),
    challengesPassed: Math.min(challengesPassed, totalChallenges),
    totalChallenges,
    streak: currentStreak(store.activityDates, today),
  };
}
