"use client";

/**
 * LabShell, Phase 1 Step 1.2.
 *
 * The reusable shell around every model lab and foundations mini-lab.
 * It knows nothing about any single lab: it receives the title,
 * tagline, lab id, and one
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
 *
 * Audit fix pass group 1: browser back to the entry URL, which has no
 * step param, returns to Dekho instead of staying put, and an invalid
 * param does the same. Completed steps saved in progress stay
 * reachable when a lab is re-entered at Dekho, together with the step
 * after the furthest completed one. Clicking the current step adds no
 * duplicate history entry. A step change moves focus to the step
 * heading, scrolls to the top of the shell, and announces the new
 * step politely, without stealing focus on first mount and with
 * instant scrolling under reduced motion. The shell provides the lab
 * session context (lab-session.tsx) so quiz and challenge state
 * survives step changes and quiz review links switch step in page,
 * and it starts with a skip link to the lab content.
 *
 * Audit fix pass group 2: the shell shows the one-time storage
 * failure notice when the caller reports progress cannot be saved,
 * states the Test completion rule beside Finish lab while Test is
 * incomplete, reports browser back step changes through
 * onStepChange so lastActive stays current, and refreshes saved
 * completed steps on a storage event from another tab.
 *
 * Audit fix pass group 4, viewport fit: the header is one compact
 * row with a one line tagline on phones, the step panel starts
 * higher, and Back and Next live in a sticky bar at the bottom of
 * the viewport, so step navigation is always visible with the
 * interactive core and never waits below the fold.
 */

import { motion } from "framer-motion";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
import {
  PROGRESS_STORAGE_KEY,
  getModelProgress,
  readProgress,
  type LabId,
} from "@/lib/progress/progress";
import { ProgressStorageNotice } from "@/components/ProgressStorageNotice";

import { LabSessionContext, type LabSession } from "./lab-session";
import { StepNav } from "./StepNav";
import { Logo } from "@/components/Logo";
import { MotionProvider } from "@/components/MotionProvider";

export interface LabShellProps {
  modelId: LabId;
  title: string;
  tagline: string;
  steps: Record<StepId, ReactNode>;
  initialStep?: StepId;
  completedSteps?: StepId[];
  storageFailed?: boolean;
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
  storageFailed = false,
  onStepChange,
  onStepComplete,
}: LabShellProps) {
  const [currentStep, setCurrentStep] = useState<StepId>(initialStep);
  const [furthestStep, setFurthestStep] = useState<StepId>(initialStep);
  const [savedCompletedSteps, setSavedCompletedSteps] = useState<StepId[]>(
    [],
  );
  const [announcement, setAnnouncement] = useState("");
  const shellRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRenderRef = useRef(true);
  // In-session snapshots for panels that unmount on a step change,
  // such as the quiz and the challenges. See lab-session.tsx.
  const sessionStateRef = useRef(new Map<string, unknown>());

  // Saved progress is read after mount, like the home page does, so the
  // first render matches the server render and the Done marks appear once
  // the saved progress is known.
  useEffect(() => {
    const refresh = () => {
      setSavedCompletedSteps(
        getModelProgress(readProgress(), modelId).completedSteps,
      );
    };
    const timer = window.setTimeout(refresh, 0);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === PROGRESS_STORAGE_KEY) {
        refresh();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, [modelId]);

  // Completed steps come from two sources: the saved progress read after
  // mount, and the completed steps the caller reports live, for example
  // after a quiz finish. Deriving the union during render keeps both in
  // view without waiting for a refresh.
  const completedSteps = STEP_ORDER.filter(
    (step) =>
      completedStepsProp.includes(step) || savedCompletedSteps.includes(step),
  );

  // The furthest reachable step is the furthest visited this visit, or
  // the step after the furthest completed step, whichever is later.
  // Seeding from completed steps keeps them reachable when a lab is
  // re-entered at Dekho with saved progress, instead of locking every
  // completed step behind Next clicks.
  const furthestCompletedIndex = completedSteps.reduce(
    (furthest, step) => Math.max(furthest, STEP_ORDER.indexOf(step)),
    -1,
  );
  const effectiveFurthestStep =
    STEP_ORDER[
      Math.max(
        STEP_ORDER.indexOf(furthestStep),
        Math.min(furthestCompletedIndex + 1, STEP_ORDER.length - 1),
      )
    ];

  /**
   * Move to a step and record it in the URL. The caller decides what is
   * allowed: selectStep only allows steps already reached, while goNext
   * is the one way forward and extends the furthest visited step by one.
   */
  const applyStep = useCallback(
    (step: StepId, newFurthest: StepId) => {
      if (step === currentStep) {
        // Already on this step: no state change and no duplicate
        // history entry from clicking the current step.
        return;
      }
      setCurrentStep(step);
      setFurthestStep(newFurthest);
      if (typeof window !== "undefined") {
        const url = `${window.location.pathname}?step=${step}`;
        window.history.pushState(null, "", url);
      }
      onStepChange?.(step);
    },
    [currentStep, onStepChange],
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
    applyStep(next, furthestVisitedAfter(next, effectiveFurthestStep));
  }, [applyStep, currentStep, effectiveFurthestStep, onStepComplete]);

  const goBack = useCallback(() => {
    const previous = previousStep(currentStep);
    if (previous === null) {
      return;
    }
    applyStep(previous, effectiveFurthestStep);
  }, [applyStep, currentStep, effectiveFurthestStep]);

  const currentStepRef = useRef(currentStep);
  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      // The entry URL has no step param, and an invalid param names
      // no step either. Both mean Dekho, so browser back to the
      // entry URL leaves the later step instead of staying on it.
      const step = parseStepParam(params.get("step") ?? undefined) ?? "dekho";
      setCurrentStep((previous) => {
        if (previous === step) {
          return previous;
        }
        return step;
      });
      setFurthestStep((previous) => furthestVisitedAfter(step, previous));
      if (currentStepRef.current !== step) {
        onStepChange?.(step);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [onStepChange]);

  const session = useMemo<LabSession>(
    () => ({
      selectStep: (step) => selectStep(step, effectiveFurthestStep),
      getState: <T,>(key: string) =>
        sessionStateRef.current.get(key) as T | undefined,
      setState: (key, value) => {
        sessionStateRef.current.set(key, value);
      },
    }),
    [effectiveFurthestStep, selectStep],
  );

  // A step change moves focus to the step heading, scrolls back to
  // the top of the shell, and announces the step politely. The first
  // mount is left alone, so opening a lab never steals focus, and
  // scrolling is instant under reduced motion.
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setAnnouncement(
      `Step ${STEP_ORDER.indexOf(currentStep) + 1} of 5: ${STEP_ACCENTS[currentStep].label}`,
    );
    headingRef.current?.focus({ preventScroll: true });
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    shellRef.current?.scrollIntoView?.({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [currentStep]);

  const currentIndex = STEP_ORDER.indexOf(currentStep);
  const accent = STEP_ACCENTS[currentStep];
  const next = nextStep(currentStep);
  const previous = previousStep(currentStep);

  return (
    <MotionProvider>
      <LabSessionContext.Provider value={session}>
      <main
        ref={shellRef}
        className="mx-auto min-h-dvh w-full max-w-6xl bg-background px-3 py-3 text-foreground sm:px-5 sm:py-4"
      >
      <a
        href="#lab-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border-2 focus:border-border focus:bg-surface-raised focus:px-4 focus:py-2 focus:font-semibold focus:text-foreground"
      >
        Skip to lab content
      </a>
      <div
        data-testid="step-announcement"
        aria-live="polite"
        className="sr-only"
      >
        {announcement}
      </div>
      {storageFailed ? <ProgressStorageNotice /> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" aria-label="SeekhoML">
          <Logo size={24} />
        </Link>
        <Link href="/" className="flex min-h-11 items-center text-sm font-medium text-muted hover:text-foreground">
          {"< Back to model map"}
        </Link>
      </div>
      <motion.header
        className="mt-2"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0">
          <p className="text-sm font-semibold" style={{ color: accent.color }}>
            {`Step ${currentIndex + 1} of 5`}
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
        </div>
        <p title={tagline} className="mt-1 max-w-2xl truncate text-sm leading-6 text-muted sm:whitespace-normal sm:text-base">
          {tagline}
        </p>
      </motion.header>

      <div className="mt-3">
        <StepNav
          currentStep={currentStep}
          furthestStep={effectiveFurthestStep}
          completedSteps={completedSteps}
          onSelect={(step) => selectStep(step, effectiveFurthestStep)}
        />
      </div>

      <motion.section
        id="lab-content"
        aria-label={`${accent.label} step`}
        className="lab-glass mt-3"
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
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mb-2 text-xl font-bold tracking-tight sm:text-2xl"
            style={{ color: accent.color }}
          >
            {accent.label}
          </h2>
          {steps[currentStep]}
        </motion.div>
      </motion.section>

      {currentStep === "test" && !completedSteps.includes("test") ? (
        <p className="mt-3 text-sm leading-6 text-muted">
          Test Karo completes when you submit the quiz, pass a
          challenge, or give up on a challenge. Clicking Finish lab
          alone does not complete it.
        </p>
      ) : null}
      <div
        data-testid="lab-step-bar"
        className="sticky bottom-2 z-20 mt-3 flex items-center justify-between gap-2 rounded-xl border-2 border-border bg-surface/95 p-2 shadow-[4px_4px_0_0_#000000]"
      >
        <button
          type="button"
          disabled={previous === null}
          onClick={goBack}
          className="lab-btn lab-btn-secondary flex-1 sm:flex-none"
        >
          Back
        </button>
        {next !== null ? (
          <button
            type="button"
            onClick={goNext}
            className="lab-btn lab-btn-primary flex-1 sm:flex-none"
            style={{ "--btn-accent": STEP_ACCENTS[next].color } as CSSProperties}
          >
            {`Next: ${STEP_ACCENTS[next].label}`}
          </button>
        ) : (
          <Link
            href="/"
            onClick={() => onStepComplete?.("test")}
            className="lab-btn lab-btn-primary flex-1 sm:flex-none"
            style={{ "--btn-accent": accent.color } as CSSProperties}
          >
            Finish lab
          </Link>
        )}
      </div>
      </main>
      </LabSessionContext.Provider>
    </MotionProvider>
  );
}
