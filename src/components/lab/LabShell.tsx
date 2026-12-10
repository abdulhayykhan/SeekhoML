"use client";

/**
 * LabShell, Phase 1 Step 1.2.
 *
 * The reusable shell around every model lab. It knows nothing about any
 * single model: it receives the model title, tagline, model id, and one
 * panel of content per step, and renders the five steps in the locked
 * order with their Phase 0 accent colours.
 *
 * Navigation rules: free navigation back to any earlier or already
 * visited step, and forward only one step at a time through the Next Step
 * button. StepNav clicks to a step that has not been reached yet are
 * blocked. The current step lives in the ?step= search param, so the
 * browser back button moves between visited steps, and a lab link can
 * open directly on a later step.
 *
 * Step completion, Step 1.5: leaving a step through Next, or finishing
 * the lab from the last step, reports that step through onStepComplete,
 * so the caller can save it to progress. Going back never completes a
 * step.
 */

import { motion, MotionConfig } from "framer-motion";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import {
  STEP_ACCENTS,
  STEP_ORDER,
  type StepId,
} from "@/lib/design-tokens";
import {
  furthestVisitedAfter,
  isStepReachable,
  nextStep,
  parseStepParam,
  previousStep,
} from "@/lib/lab/navigation";
import type { ModelId } from "@/lib/models/types";
import { getModelProgress, readProgress } from "@/lib/progress/progress";

import { StepNav } from "./StepNav";
import { Logo } from "@/components/Logo";

export interface LabShellProps {
  modelId: ModelId;
  title: string;
  tagline: string;
  steps: Record<StepId, ReactNode>;
  initialStep?: StepId;
  completedSteps?: StepId[];
  onStepChange?: (step: StepId) => void;
  onStepComplete?: (step: StepId) => void;
}

export function LabShell({
  modelId,
  title,
  tagline,
  steps,
  initialStep = "dekho",
  completedSteps: completedStepsProp = [],
  onStepChange,
  onStepComplete,
}: LabShellProps) {
  const [currentStep, setCurrentStep] = useState<StepId>(initialStep);
  const [furthestStep, setFurthestStep] = useState<StepId>(initialStep);
  const [savedCompletedSteps, setSavedCompletedSteps] = useState<StepId[]>(
    [],
  );

  // Saved progress is read after mount, like the home page does, so the
  // first render matches the server render and the Done marks appear once
  // the saved progress is known.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSavedCompletedSteps(
        getModelProgress(readProgress(), modelId).completedSteps,
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [modelId]);

  // Completed steps come from two sources: the saved progress read after
  // mount, and the completed steps the caller reports live, for example
  // after a quiz finish. Deriving the union during render keeps both in
  // view without waiting for a refresh.
  const completedSteps = STEP_ORDER.filter(
    (step) =>
      completedStepsProp.includes(step) || savedCompletedSteps.includes(step),
  );

  /**
   * Move to a step and record it in the URL. The caller decides what is
   * allowed: selectStep only allows steps already reached, while goNext
   * is the one way forward and extends the furthest visited step by one.
   */
  const applyStep = useCallback(
    (step: StepId, newFurthest: StepId) => {
      setCurrentStep(step);
      setFurthestStep(newFurthest);
      if (typeof window !== "undefined") {
        const url = `${window.location.pathname}?step=${step}`;
        window.history.pushState(null, "", url);
      }
      onStepChange?.(step);
    },
    [onStepChange],
  );

  const selectStep = useCallback(
    (step: StepId, furthest: StepId) => {
      if (!isStepReachable(step, furthest)) {
        return;
      }
      applyStep(step, furthestVisitedAfter(step, furthest));
    },
    [applyStep],
  );

  const goNext = useCallback(() => {
    const next = nextStep(currentStep);
    if (next === null) {
      return;
    }
    // Leaving a step through Next marks it complete.
    onStepComplete?.(currentStep);
    applyStep(next, furthestVisitedAfter(next, furthestStep));
  }, [applyStep, currentStep, furthestStep, onStepComplete]);

  const goBack = useCallback(() => {
    const previous = previousStep(currentStep);
    if (previous === null) {
      return;
    }
    applyStep(previous, furthestStep);
  }, [applyStep, currentStep, furthestStep]);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const step = parseStepParam(params.get("step") ?? undefined);
      if (step === null) {
        return;
      }
      setCurrentStep((previous) => {
        if (previous === step) {
          return previous;
        }
        return step;
      });
      setFurthestStep((previous) => furthestVisitedAfter(step, previous));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const currentIndex = STEP_ORDER.indexOf(currentStep);
  const accent = STEP_ACCENTS[currentStep];
  const next = nextStep(currentStep);
  const previous = previousStep(currentStep);

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto min-h-screen w-full max-w-6xl bg-background px-6 py-12 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" aria-label="SeekhoML">
          <Logo size={28} />
        </Link>
        <Link href="/" className="text-sm font-medium text-muted hover:text-foreground">
          {"< Back to model map"}
        </Link>
      </div>
      <motion.header
        className="mt-6"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <p className="text-sm font-semibold" style={{ color: accent.color }}>
          {`Step ${currentIndex + 1} of 5`}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-8 text-muted">
          {tagline}
        </p>
      </motion.header>

      <div className="mt-8">
        <StepNav
          currentStep={currentStep}
          furthestStep={furthestStep}
          completedSteps={completedSteps}
          onSelect={(step) => selectStep(step, furthestStep)}
        />
      </div>

      <motion.section
        aria-label={`${accent.label} step`}
        className="lab-glass mt-6"
        style={{ borderColor: accent.color, borderWidth: "2px" }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          {steps[currentStep]}
        </motion.div>
      </motion.section>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          disabled={previous === null}
          onClick={goBack}
          className="lab-btn lab-btn-secondary"
        >
          Back
        </button>
        {next !== null ? (
          <button
            type="button"
            onClick={goNext}
            className="lab-btn lab-btn-primary"
            style={{ "--btn-accent": STEP_ACCENTS[next].color } as CSSProperties}
          >
            {`Next: ${STEP_ACCENTS[next].label}`}
          </button>
        ) : (
          <Link
            href="/"
            onClick={() => onStepComplete?.("test")}
            className="lab-btn lab-btn-primary"
            style={{ "--btn-accent": accent.color } as CSSProperties}
          >
            Finish lab
          </Link>
        )}
      </div>
      </main>
    </MotionConfig>
  );
}
