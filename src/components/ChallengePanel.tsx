"use client";

/**
 * ChallengePanel, Phase 1 Step 1.4, completed in Phase 5 Step 5.3.
 *
 * One card per challenge, checked against the live lab state the caller
 * passes in. Check runs the named checker: checkLossBelowTarget and
 * checkFitHiddenDataset read the current loss, checkAccuracyAboveTarget
 * reads the held-out accuracy, and checkPredictionCorrect reads the
 * prediction of one named test point. After two failed attempts the
 * hint appears, never after the first. A pass is reported once
 * through onChallengeComplete. The header summarises how many of the
 * challenges have passed. The solution view, with the target and the
 * proved route to reach it, is reachable only after the challenge is
 * passed, through a View solution toggle, or after giving up, which
 * shows it straight away. Toggling the solution never re-reports a
 * pass.
 *
 * Focus management, Phase 6 Step 6.4: a passed check disables the
 * Check button and giving up removes its buttons, so focus moves to
 * the result message after a check and to the solution after giving
 * up, instead of being lost to the page body.
 *
 * Results are reported through onAttempt and onChallengeComplete only.
 * This component never writes to storage: the lab saves the reported
 * results to progress. Passed state is seeded from passedChallengeIds,
 * the ids the caller already saved, so a challenge the learner passed
 * still shows Passed after the panel remounts, for example when the
 * learner leaves the Test step and comes back. A seeded pass is never
 * reported again.
 *
 * Audit fix pass group 1: attempts, hint progress, and give-up state
 * are saved to the lab session on every change and restored on
 * remount, so leaving the Test step does not reset them. Giving up
 * is also reported through onChallengeGivenUp so the lab can save it
 * in progress, and givenUpChallengeIds seeds it after a reload, so
 * the solution view survives instead of resetting. A pass always
 * wins over a saved give-up.
 */

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { Button } from "./ui/Button";
import {
  challengeSolution,
  runChallengeCheck,
  type ChallengeLabState,
} from "@/lib/challenges/challenge-checks";
import type { Challenge } from "@/lib/content/model-content";
import { useLabSession } from "./lab/lab-session";

export type { ChallengeLabState };

export interface ChallengePanelProps {
  challenges: Challenge[];
  labState: ChallengeLabState;
  /** Header line for labs whose live state is not a loss, such as a split share. */
  stateSummary?: string;
  /** Challenge ids already passed and saved by the caller. */
  passedChallengeIds?: string[];
  /** Challenge ids already given up on and saved by the caller. */
  givenUpChallengeIds?: string[];
  onChallengeComplete?: (challengeId: string, passed: boolean) => void;
  /** Called once when the learner gives up, so the lab can save it. */
  onChallengeGivenUp?: (challengeId: string) => void;
  /** Called when Try again clears a give-up, so the lab can unsave it. */
  onChallengeRetry?: (challengeId: string) => void;
  onAttempt?: (challengeId: string, passed: boolean, message: string) => void;
}

interface ChallengeState {
  attempts: number;
  passed: boolean;
  givenUp: boolean;
  solutionOpen: boolean;
  lastMessage: string | null;
}

const EMPTY_STATE: ChallengeState = {
  attempts: 0,
  passed: false,
  givenUp: false,
  solutionOpen: false,
  lastMessage: null,
};

export function ChallengePanel({
  challenges,
  labState,
  stateSummary,
  passedChallengeIds = [],
  givenUpChallengeIds = [],
  onChallengeComplete,
  onChallengeGivenUp,
  onChallengeRetry,
  onAttempt,
}: ChallengePanelProps) {
  const session = useLabSession();
  const sessionKey = `challenges:${challenges.map((c) => c.id).join(",")}`;
  const [states, setStates] = useState<Record<string, ChallengeState>>(
    () =>
      session?.getState<Record<string, ChallengeState>>(sessionKey) ?? {},
  );

  // Save every change to the lab session, so unmounting on a step
  // change does not reset attempts or a give-up.
  useEffect(() => {
    session?.setState(sessionKey, states);
  }, [session, sessionKey, states]);
  const statusRefs = useRef<Record<string, HTMLParagraphElement | null>>({});
  const solutionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pendingFocusRef = useRef<{
    id: string;
    kind: "status" | "solution";
  } | null>(null);

  useEffect(() => {
    const pendingFocus = pendingFocusRef.current;
    if (!pendingFocus) {
      return;
    }
    pendingFocusRef.current = null;
    const target =
      pendingFocus.kind === "status"
        ? statusRefs.current[pendingFocus.id]
        : solutionRefs.current[pendingFocus.id];
    target?.focus();
  }, [states]);

  // A challenge the caller already saved as passed counts as passed
  // here, so it still shows Passed after the panel remounts, for
  // example when the learner leaves the Test step and comes back, and
  // a seeded pass is never checked or reported again. The passed
  // state is derived from the prop at render time, so ids that load
  // after mount are picked up without syncing state in an effect.
  function stateFor(challengeId: string): ChallengeState {
    const local = states[challengeId] ?? EMPTY_STATE;
    if (passedChallengeIds.includes(challengeId)) {
      return { ...local, passed: true, givenUp: false };
    }
    if (givenUpChallengeIds.includes(challengeId)) {
      return { ...local, givenUp: true };
    }
    return local;
  }

  function checkChallenge(challenge: Challenge) {
    const previous = stateFor(challenge.id);
    if (previous.passed || previous.givenUp) {
      return;
    }
    const result = runChallengeCheck(challenge, labState);
    setStates((prior) => ({
      ...prior,
      [challenge.id]: {
        attempts: previous.attempts + 1,
        passed: result.passed,
        givenUp: false,
        solutionOpen: false,
        lastMessage: result.message,
      },
    }));
    pendingFocusRef.current = { id: challenge.id, kind: "status" };
    onAttempt?.(challenge.id, result.passed, result.message);
    if (result.passed) {
      onChallengeComplete?.(challenge.id, true);
    }
  }

  function giveUp(challenge: Challenge) {
    const previous = stateFor(challenge.id);
    if (previous.passed || previous.givenUp) {
      return;
    }
    setStates((prior) => ({
      ...prior,
      [challenge.id]: { ...previous, givenUp: true },
    }));
    pendingFocusRef.current = { id: challenge.id, kind: "solution" };
    onChallengeGivenUp?.(challenge.id);
  }

  function tryAgain(challenge: Challenge) {
    const previous = stateFor(challenge.id);
    if (!previous.givenUp || previous.passed) {
      return;
    }
    setStates((prior) => ({
      ...prior,
      [challenge.id]: {
        ...previous,
        givenUp: false,
        solutionOpen: false,
        lastMessage:
          "Solution hidden again. Adjust your setup, then check when ready.",
      },
    }));
    pendingFocusRef.current = { id: challenge.id, kind: "status" };
    onChallengeRetry?.(challenge.id);
  }

  function toggleSolution(challenge: Challenge) {
    const previous = stateFor(challenge.id);
    if (!previous.passed) {
      return;
    }
    setStates((prior) => ({
      ...prior,
      [challenge.id]: { ...previous, solutionOpen: !previous.solutionOpen },
    }));
  }

  if (challenges.length === 0) {
    return (
      <div className="lab-card">
        <h3 className="lab-card-title">Challenges</h3>
        <p className="text-base leading-7 text-muted">No challenges yet.</p>
      </div>
    );
  }

  const passedCount = challenges.filter(
    (challenge) => stateFor(challenge.id).passed,
  ).length;

  return (
    <div className="space-y-3">
      <div className="lab-card">
        <h3 className="lab-card-title">Challenges</h3>
        <p className="text-base font-semibold text-foreground">
          {`${passedCount} of ${challenges.length} ${
            challenges.length === 1 ? "challenge" : "challenges"
          } passed`}
        </p>
        <p className="text-base leading-7 text-muted">
          {stateSummary ??
            (labState.loss === null
              ? "No loss yet. Train in the Train step first, then come back and check a challenge."
              : `Current loss: ${labState.loss.toFixed(4)} after ${labState.stepCount} training ${labState.stepCount === 1 ? "step" : "steps"}.`)}
        </p>
      </div>
      {challenges.map((challenge) => {
        const state = stateFor(challenge.id);
        const showHint =
          !state.passed && !state.givenUp && state.attempts >= 2;
        return (
          <motion.article
            key={challenge.id}
            className="lab-card"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h4 className="text-base font-bold text-foreground">
                {challenge.title}
              </h4>
              {state.passed ? (
                <span
                  className="rounded-full border px-3 py-1 text-xs font-bold"
                  style={{
                    borderColor: "#4ade80",
                    color: "#4ade80",
                    background: "rgba(74, 222, 128, 0.12)",
                  }}
                >
                  Passed
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
              {challenge.description}
            </p>
            <p className="mt-3 text-base text-foreground">
              <span className="font-semibold">Target: </span>
              {challenge.targetLabel}
              {challenge.check === "checkLossBelowTarget" ? (
                <span className="text-muted">
                  {` (max ${challenge.maxSteps} ${
                    challenge.maxSteps === 1 ? "step" : "steps"
                  })`}
                </span>
              ) : null}
            </p>
            <p className="mt-2 text-sm text-muted">
              {`Attempts used: ${state.attempts}`}
            </p>
            {state.lastMessage && !state.givenUp ? (
              <p
                ref={(element) => {
                  statusRefs.current[challenge.id] = element;
                }}
                tabIndex={-1}
                role="status"
                className={`mt-3 rounded-lg border px-3 py-2 text-base leading-7 ${
                  state.passed ? "" : "text-foreground"
                }`}
                style={
                  state.passed
                    ? {
                        borderColor: "#4ade80",
                        background: "rgba(74, 222, 128, 0.10)",
                        color: "#eef2f8",
                      }
                    : undefined
                }
              >
                {state.lastMessage}
              </p>
            ) : null}
            {showHint ? (
              <p className="mt-3 rounded-lg border border-border bg-surface-raised px-3 py-2 text-base leading-7 text-foreground">
                <span className="font-semibold">Hint: </span>
                {challenge.hint}
              </p>
            ) : null}
            {state.givenUp || (state.passed && state.solutionOpen) ? (
              <div
                ref={(element) => {
                  solutionRefs.current[challenge.id] = element;
                }}
                data-testid="challenge-solution"
                tabIndex={-1}
                className="mt-3 rounded-lg border border-border bg-surface-raised px-3 py-2"
              >
                <p className="font-bold text-foreground">Solution</p>
                <p className="mt-1 text-base leading-7 text-foreground">
                  <span className="font-semibold">Target: </span>
                  {challenge.solutionTargetLabel ?? challenge.targetLabel}
                </p>
                <p className="mt-1 text-base leading-7 text-muted">
                  {challengeSolution(challenge)}
                </p>
              </div>
            ) : null}
            {state.givenUp ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  accent="test"
                  onClick={() => tryAgain(challenge)}
                  aria-label={`Try again on ${challenge.title}`}
                >
                  Try again
                </Button>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  accent="test"
                  disabled={state.passed}
                  onClick={() => checkChallenge(challenge)}
                  aria-label={`Check ${challenge.title}`}
                >
                  Check
                </Button>
                {state.passed ? (
                  <Button
                    variant="secondary"
                    accent="test"
                    onClick={() => toggleSolution(challenge)}
                    aria-label={`${
                      state.solutionOpen ? "Hide" : "View"
                    } solution for ${challenge.title}`}
                  >
                    {state.solutionOpen ? "Hide solution" : "View solution"}
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    accent="test"
                    onClick={() => giveUp(challenge)}
                    aria-label={`Give up on ${challenge.title}`}
                  >
                    Give up
                  </Button>
                )}
              </div>
            )}
          </motion.article>
        );
      })}
    </div>
  );
}
