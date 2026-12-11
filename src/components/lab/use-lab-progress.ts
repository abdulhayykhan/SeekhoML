"use client";

/**
 * Shared lab progress wiring, audit fix pass group 2.
 *
 * Every lab used to keep a mount snapshot of the whole progress
 * store and write it back whole on each event, so two open tabs
 * erased each other. This hook is the one write path for all 9
 * labs: each event reads the saved store fresh, merges in any
 * in-memory progress storage could not save, applies the update,
 * and writes back. A storage event from another tab refreshes the
 * view, so completed steps and a reset in another tab show up here.
 *
 * Step changes record lastActive without stamping a streak day.
 * Step completion, quiz submission, and challenge pass or give-up
 * go through the progress module rules, including the guarded Test
 * step. A failed write sets storageFailed once, so the shell can
 * show one notice that progress will not be saved.
 */

import { useCallback, useEffect, useRef, useState } from "react";

import type { StepId } from "@/lib/design-tokens";
import {
  PROGRESS_STORAGE_KEY,
  checkProgressStorage,
  completeStep,
  mergeProgressStores,
  readProgress,
  recordChallengeGivenUp,
  recordChallengePassed,
  recordChallengeRetry,
  recordLastActive,
  recordQuizScore,
  recordTrainedState,
  writeProgress,
  type LabId,
  type ProgressStore,
  type TrainedStateSnapshot,
} from "@/lib/progress/progress";

export interface LabProgress {
  progress: ProgressStore;
  storageFailed: boolean;
  handleStepChange: (step: StepId) => void;
  handleStepComplete: (step: StepId) => void;
  handleQuizComplete: (result: { percentage: number }) => void;
  handleChallengeComplete: (challengeId: string, passed: boolean) => void;
  handleChallengeGivenUp: (challengeId: string) => void;
  /** Save the trained state snapshot, audit B3, through the same read-modify-write path. */
  handleTrainedState: (snapshot: TrainedStateSnapshot | null) => void;
  /** Clear a saved give-up, audit B15 Try again. */
  handleChallengeRetry: (challengeId: string) => void;
}

export function useLabProgress(labId: LabId): LabProgress {
  const [progress, setProgress] = useState<ProgressStore>({});
  const [storageFailed, setStorageFailed] = useState(false);
  // Latest store this tab knows, including progress storage could
  // not save, so a later event merges it instead of dropping it.
  const latestRef = useRef<ProgressStore>({});
  // True only while this tab holds progress storage could not save.
  // Then the next event merges it in. Otherwise the fresh saved
  // store is trusted as-is, so a reset in another tab stays reset.
  const writeFailedRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = readProgress();
      latestRef.current = saved;
      setProgress(saved);
      if (!checkProgressStorage()) {
        writeFailedRef.current = true;
        setStorageFailed(true);
      }
    }, 0);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== PROGRESS_STORAGE_KEY) {
        return;
      }
      const saved = readProgress();
      latestRef.current = saved;
      setProgress(saved);
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const apply = useCallback(
    (update: (store: ProgressStore) => ProgressStore) => {
      // Read fresh first: another tab may have written since mount.
      const fresh = readProgress();
      const base = writeFailedRef.current
        ? mergeProgressStores(fresh, latestRef.current)
        : fresh;
      const next = update(base);
      const saved = writeProgress(next);
      writeFailedRef.current = !saved;
      latestRef.current = next;
      setProgress(next);
      if (!saved) {
        setStorageFailed(true);
      }
    },
    [],
  );

  const handleStepChange = useCallback(
    (step: StepId) => {
      apply((store) => recordLastActive(store, labId, step));
    },
    [apply, labId],
  );

  const handleStepComplete = useCallback(
    (step: StepId) => {
      apply((store) =>
        recordLastActive(completeStep(store, labId, step), labId, step),
      );
    },
    [apply, labId],
  );

  const handleQuizComplete = useCallback(
    (result: { percentage: number }) => {
      apply((store) => recordQuizScore(store, labId, result.percentage));
    },
    [apply, labId],
  );

  const handleChallengeComplete = useCallback(
    (challengeId: string, passed: boolean) => {
      if (!passed) {
        return;
      }
      apply((store) => recordChallengePassed(store, labId, challengeId));
    },
    [apply, labId],
  );

  const handleChallengeGivenUp = useCallback(
    (challengeId: string) => {
      apply((store) => recordChallengeGivenUp(store, labId, challengeId));
    },
    [apply, labId],
  );

  const handleTrainedState = useCallback(
    (snapshot: TrainedStateSnapshot | null) => {
      apply((store) => recordTrainedState(store, labId, snapshot));
    },
    [apply, labId],
  );

  const handleChallengeRetry = useCallback(
    (challengeId: string) => {
      apply((store) => recordChallengeRetry(store, labId, challengeId));
    },
    [apply, labId],
  );

  return {
    progress,
    storageFailed,
    handleStepChange,
    handleStepComplete,
    handleQuizComplete,
    handleChallengeComplete,
    handleChallengeGivenUp,
    handleTrainedState,
    handleChallengeRetry,
  };
}
