"use client";

/**
 * SeekhoML home page, Phase 1 Step 1.1b.
 *
 * A SaaS style landing page: top navigation, hero, a continue or start
 * action, How it works, features, the model map with progress per model,
 * foundations mini-labs, Why SeekhoML is different, a free to use note,
 * FAQ, and a footer. The Linear Regression card links to its lab at
 * /models/linear, and the start and continue actions link there too,
 * with the continue action opening the next incomplete step.
 *
 * Phase 5 Step 5.5 adds the overall progress summary under the hero:
 * a completion ring across all 9 labs, the total challenges passed,
 * and the current day streak, all derived in
 * src/lib/home/overall-progress.ts from the saved progress.
 *
 * Audit fix pass group 2: a neutral loading placeholder reserves the
 * progress space until saved progress loads, so a finisher never
 * sees a false zero flash. Continue where you left off follows the
 * last active lab across models and foundations, with distinct
 * messages for all labs complete and for finished labs with no lab
 * partly done. Card challenge counts only count known challenge ids
 * for that lab. The progress panel can export progress as JSON and
 * reset it after an inline confirm. Import is not available yet.
 * Blocked storage shows one notice that progress will not be saved.
 */

import { useEffect, useState, type CSSProperties } from "react";
import { motion, MotionConfig } from "framer-motion";
import Link from "next/link";

import { STEP_ACCENTS, STEP_ORDER } from "@/lib/design-tokens";
import { FAQS, FEATURES, HERO_FACTS, HOW_IT_WORKS } from "@/lib/home/landing";
import { ALL_LAB_IDS, overallProgress } from "@/lib/home/overall-progress";
import { FOUNDATIONS, MODEL_MAP } from "@/lib/home/model-map";
import { LAB_CHALLENGE_IDS } from "@/lib/challenges/challenge-ids";
import { foundationStepHref, labStepHref } from "@/lib/lab/navigation";
import { ABOUT_PATH, FEEDBACK_URL, GITHUB_URL } from "@/lib/site";
import { Logo } from "@/components/Logo";
import { ProgressStorageNotice } from "@/components/ProgressStorageNotice";
import {
  PROGRESS_STORAGE_KEY,
  checkProgressStorage,
  exportProgressJson,
  findContinueTarget,
  getLabProgress,
  getModelProgress,
  readProgress,
  resetProgress,
  type LabId,
  type ProgressStore,
} from "@/lib/progress/progress";

/** Passed challenges that are known ids for this lab, never stale ids. */
function knownChallengesPassed(labId: LabId, passed: readonly string[]): number {
  return LAB_CHALLENGE_IDS[labId].filter((id) => passed.includes(id)).length;
}

const NAV_LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Models", href: "#models" },
  { label: "Why SeekhoML", href: "#why-seekhoml" },
  { label: "FAQ", href: "#faq" },
  { label: "About", href: ABOUT_PATH },
];

/**
 * Shared fade and lift for sections and cards. MotionConfig with
 * reducedMotion="user" below turns these off when the user prefers
 * reduced motion, so the page stays still for them.
 */
const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.4, ease: "easeOut" },
} as const;

export default function Home() {
  const [progress, setProgress] = useState<ProgressStore>({});
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  // Today is read after mount, with the saved progress, so the streak
  // uses the visit date and never a prerender date.
  const [today, setToday] = useState<Date | null>(null);
  const [openFaqs, setOpenFaqs] = useState<ReadonlySet<number>>(new Set());

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setProgress(readProgress());
      setToday(new Date());
      setProgressLoaded(true);
      if (!checkProgressStorage()) {
        setStorageFailed(true);
      }
    }, 0);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === PROGRESS_STORAGE_KEY) {
        setProgress(readProgress());
        setProgressLoaded(true);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const overall = overallProgress(progress, today ?? new Date(0));
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference * (1 - overall.percent / 100);
  const continueTarget = progressLoaded
    ? findContinueTarget(progress)
    : null;
  const continueLab = continueTarget
    ? [...MODEL_MAP, ...FOUNDATIONS].find(
        (lab) => lab.id === continueTarget.labId,
      )
    : undefined;
  const continueHref =
    continueTarget && continueLab
      ? FOUNDATIONS.some((lab) => lab.id === continueTarget.labId)
        ? foundationStepHref(
            continueTarget.labId as (typeof FOUNDATIONS)[number]["id"],
            continueTarget.nextStep,
          )
        : labStepHref(
            continueTarget.labId as (typeof MODEL_MAP)[number]["id"],
            continueTarget.nextStep,
          )
      : null;
  const completedLabCount = ALL_LAB_IDS.filter(
    (labId) =>
      STEP_ORDER.filter((step) =>
        getLabProgress(progress, labId).completedSteps.includes(step),
      ).length === STEP_ORDER.length,
  ).length;
  const allLabsComplete =
    progressLoaded && overall.completedSteps === overall.totalSteps;
  // Audit group 5 hero copy: neutral before progress loads, so a
  // returning learner never sees a false start message flash.
  const heroPrimary = !progressLoaded
    ? { href: "#models", label: "Start learning" }
    : allLabsComplete
      ? { href: "#models", label: "Review the labs" }
      : continueTarget && continueLab && continueHref
        ? { href: continueHref, label: `Continue ${continueLab.title}` }
        : { href: "/models/linear", label: "Start with Linear Regression" };

  function handleExportProgress() {
    const blob = new Blob([exportProgressJson(progress)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "seekhoml-progress.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleResetProgress() {
    if (resetProgress()) {
      setProgress({});
    } else {
      setStorageFailed(true);
    }
    setConfirmReset(false);
  }

  function toggleFaq(index: number) {
    setOpenFaqs((current) => {
      const next = new Set(current);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  return (
    <MotionConfig reducedMotion="user">
    <div id="top" className="min-h-screen w-full bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border-2 focus:border-border focus:bg-surface-raised focus:px-4 focus:py-2 focus:font-semibold focus:text-foreground"
      >
        Skip to main content
      </a>
      <nav
        aria-label="Main navigation"
        className="sticky top-0 z-10 border-b-2 border-border bg-background/95 shadow-[4px_4px_0_0_#000000] backdrop-blur"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
          <Link href="/" aria-label="SeekhoML">
            <Logo size={32} />
          </Link>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-muted">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-11 items-center hover:text-foreground">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="#models"
            className="lab-btn lab-btn-primary ml-auto"
            style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
          >
            Start learning
          </Link>
        </div>
      </nav>

      <main id="main-content" className="mx-auto w-full max-w-6xl px-6">
        <motion.header
          className="pt-16 text-center sm:pt-20"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <div
            className="lab-glass px-6 py-10 sm:px-10"
            style={{
              borderColor: STEP_ACCENTS.dekho.color,
              borderWidth: "2px",
            }}
          >
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            SeekhoML
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-8 text-muted sm:text-xl">
            Learn core machine learning by seeing it, playing with it, and
            training it yourself.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted">
            Every lab runs the model in your browser. Change the data, move
            the sliders, and watch the fit, the formula, and the loss change
            with you.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={heroPrimary.href}
              className="lab-btn lab-btn-primary px-6 py-3 text-base"
              style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
            >
              {heroPrimary.label}
            </Link>
            <Link
              href="#models"
              className="lab-btn lab-btn-secondary px-6 py-3 text-base"
            >
              Browse the model map
            </Link>
          </div>
          <ul className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-2">
            {HERO_FACTS.map((fact) => (
              <li
                key={fact}
                className="rounded-full border-2 border-border bg-surface px-3 py-1.5 text-sm font-medium shadow-[3px_3px_0_0_#000000]"
              >
                {fact}
              </li>
            ))}
          </ul>
          </div>
        </motion.header>


        {storageFailed ? <ProgressStorageNotice /> : null}

        {!progressLoaded ? (
          <>
            <section
              aria-label="Your overall progress"
              aria-busy="true"
              className="lab-glass mt-14 flex min-h-64 items-center justify-center"
              style={{
                borderColor: STEP_ACCENTS.test.color,
                borderWidth: "2px",
              }}
            >
              <p className="text-muted">Loading your progress...</p>
            </section>
            <div aria-hidden="true" className="mt-14 min-h-28" />
          </>
        ) : (
          <>
        <motion.section
          aria-label="Your overall progress"
          className="lab-glass mt-14"
          style={{
            borderColor: STEP_ACCENTS.test.color,
            borderWidth: "2px",
          }}
          {...fadeUp}
        >
          <h2 className="text-xl font-semibold">Your overall progress</h2>
          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
            <div
              role="progressbar"
              aria-label="Overall completion"
              aria-valuenow={overall.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${overall.percent}% complete`}
              className="relative h-32 w-32 shrink-0"
            >
              <svg
                viewBox="0 0 128 128"
                className="h-32 w-32 -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="12"
                  className="stroke-border"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke={STEP_ACCENTS.test.color}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <span
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center text-2xl font-bold"
              >
                {`${overall.percent}%`}
              </span>
            </div>
            <div className="w-full text-center sm:text-left">
              <p className="text-lg font-semibold">
                {`${overall.percent}% complete`}
              </p>
              <p className="mt-1 text-muted">
                {`${overall.completedSteps} of ${overall.totalSteps} steps complete across ${ALL_LAB_IDS.length} labs`}
              </p>
              <ul className="mt-4 flex flex-col items-center gap-2 sm:flex-row sm:flex-wrap sm:items-stretch">
                <li className="w-full rounded-full border-2 border-border bg-surface px-4 py-2 text-sm font-semibold shadow-[3px_3px_0_0_#000000] sm:w-auto">
                  {`${overall.challengesPassed} of ${overall.totalChallenges} challenges passed`}
                </li>
                <li className="w-full rounded-full border-2 border-border bg-surface px-4 py-2 text-sm font-semibold shadow-[3px_3px_0_0_#000000] sm:w-auto">
                  {overall.streak === 0
                    ? "No streak yet. Finish a step today to start one."
                    : `${overall.streak} day streak`}
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-6 border-t border-border pt-4">
            {confirmReset ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <p className="text-sm leading-6">
                  Reset all progress? This clears steps, scores,
                  challenges, and your streak in this browser.
                </p>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={handleResetProgress}
                    className="lab-btn lab-btn-primary"
                  >
                    Confirm reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="lab-btn lab-btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportProgress}
                  className="lab-btn lab-btn-secondary"
                >
                  Export progress
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="lab-btn lab-btn-secondary"
                >
                  Reset progress
                </button>
                <p className="text-sm text-muted">
                  Export downloads a JSON copy of your progress.
                  Import is not available yet.
                </p>
              </div>
            )}
          </div>
        </motion.section>

        {continueTarget && continueLab && continueHref ? (
          <motion.section
            aria-label="Continue where you left off"
            className="lab-glass mt-14 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            style={{
              borderColor: STEP_ACCENTS.dekho.color,
              borderWidth: "2px",
            }}
            {...fadeUp}
          >
            <div>
              <h2 className="text-xl font-semibold">
                Continue where you left off
              </h2>
              <p className="mt-1 text-muted">
                {`${continueLab.title} - Next up: ${STEP_ACCENTS[continueTarget.nextStep].label}`}
              </p>
            </div>
            <Link
              href={continueHref}
              className="lab-btn lab-btn-primary shrink-0"
              style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
            >
              Continue {continueLab.title}
            </Link>
          </motion.section>
        ) : allLabsComplete ? (
          <motion.section
            aria-label="All labs complete"
            className="lab-glass mt-14 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            style={{
              borderColor: STEP_ACCENTS.test.color,
              borderWidth: "2px",
            }}
            {...fadeUp}
          >
            <div>
              <h2 className="text-xl font-semibold">All labs complete</h2>
              <p className="mt-1 text-muted">
                You finished all 9 labs. Revisit any lab to keep your
                skills sharp, or try to beat your best quiz scores.
              </p>
            </div>
            <Link
              href="#models"
              className="lab-btn lab-btn-primary shrink-0"
              style={{ "--btn-accent": STEP_ACCENTS.test.color } as CSSProperties}
            >
              Browse the model map
            </Link>
          </motion.section>
        ) : completedLabCount > 0 ? (
          <motion.section
            aria-label="Pick your next lab"
            className="lab-glass mt-14 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            style={{
              borderColor: STEP_ACCENTS.dekho.color,
              borderWidth: "2px",
            }}
            {...fadeUp}
          >
            <div>
              <h2 className="text-xl font-semibold">Nice work so far</h2>
              <p className="mt-1 text-muted">
                {`You finished ${completedLabCount} ${
                  completedLabCount === 1 ? "lab" : "labs"
                }. Pick your next lab from the model map.`}
              </p>
            </div>
            <Link
              href="#models"
              className="lab-btn lab-btn-primary shrink-0"
              style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
            >
              Browse the model map
            </Link>
          </motion.section>
        ) : (
          <motion.section
            aria-label="Start learning"
            className="mt-14 flex flex-col items-center gap-4 text-center"
            {...fadeUp}
          >
            <Link
              href="/models/linear"
              className="lab-btn lab-btn-primary"
              style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
            >
              Start with Linear Regression
            </Link>
            <p className="text-sm text-muted">
              No progress yet. Your first lab is Linear Regression.
            </p>
          </motion.section>
        )}
          </>
        )}

        <motion.section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="mt-20"
          {...fadeUp}
        >
          <h2 id="how-it-works-heading" className="text-2xl font-bold sm:text-3xl">
            How it works
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Every lab follows the same five steps, in the same order, so you
            always know what comes next.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {HOW_IT_WORKS.map((step, index) => (
              <motion.article
                key={step.id}
                aria-labelledby={`how-${step.id}-title`}
                className="lab-card flex flex-col border-t-4"
                style={{ borderTopColor: step.color }}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{
                  duration: 0.4,
                  ease: "easeOut",
                  delay: Math.min(index * 0.05, 0.2),
                }}
              >
                <span
                  className="w-fit rounded-full px-2 py-1 text-xs font-semibold"
                  style={{ background: step.color, color: "#0a0f1e" }}
                >
                  {`Step ${index + 1}`}
                </span>
                <h3
                  id={`how-${step.id}-title`}
                  className="mt-3 text-lg font-semibold leading-7"
                >
                  {step.label}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {step.description}
                </p>
                <p className="mt-4 text-sm leading-6">
                  <span className="font-semibold">You will: </span>
                  {step.learnerDoes}
                </p>
              </motion.article>
            ))}
          </div>
        </motion.section>

        <motion.section
          id="features"
          aria-labelledby="features-heading"
          className="mt-20"
          {...fadeUp}
        >
          <h2 id="features-heading" className="text-2xl font-bold sm:text-3xl">
            Features
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Everything a lab gives you, built around doing the work yourself.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature, index) => (
              <motion.article
                key={feature.title}
                aria-labelledby={`feature-${index}`}
                className="lab-card flex flex-col"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{
                  duration: 0.4,
                  ease: "easeOut",
                  delay: Math.min(index * 0.05, 0.2),
                }}
              >
                <h3
                  id={`feature-${index}`}
                  className="text-base font-semibold leading-6"
                >
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {feature.description}
                </p>
              </motion.article>
            ))}
          </div>
        </motion.section>

        <motion.section
          id="models"
          aria-labelledby="models-heading"
          className="mt-20"
          {...fadeUp}
        >
          <h2 id="models-heading" className="text-2xl font-bold sm:text-3xl">
            Model map
          </h2>
          <p className="mt-2 text-muted">
            Every model follows the same five steps, from watching it work to
            testing what you learned.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {MODEL_MAP.map((model, index) => {
              const modelProgress = getModelProgress(progress, model.id);
              const completedCount = modelProgress.completedSteps.length;
              const percent = Math.round((completedCount / 5) * 100);
              return (
                <motion.article
                  key={model.id}
                  id={`model-${model.id}`}
                  aria-labelledby={`model-${model.id}-title`}
                  className="lab-card flex flex-col"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{
                    duration: 0.4,
                    ease: "easeOut",
                    delay: Math.min(index * 0.05, 0.2),
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3
                      id={`model-${model.id}-title`}
                      className="text-lg font-semibold leading-7"
                    >
                      {model.title}
                    </h3>
                    <span className="shrink-0 rounded-full border border-border px-2 py-1 text-xs font-semibold text-muted">
                      {model.type}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {model.tagline}
                  </p>
                  <ol className="mt-4 flex flex-wrap gap-2">
                    {STEP_ORDER.map((step) => {
                      const done = modelProgress.completedSteps.includes(step);
                      return (
                        <li
                          key={step}
                          className="flex items-center gap-1.5 rounded-full border border-border px-2 py-1 text-xs font-medium"
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full"
                            style={{ background: STEP_ACCENTS[step].color }}
                          />
                          {STEP_ACCENTS[step].label}
                          {done ? (
                            <span className="font-semibold text-test">Done</span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>
                  <div className="mt-5">
                    <div
                      role="progressbar"
                      aria-label={`${model.title} progress`}
                      aria-valuenow={completedCount}
                      aria-valuemin={0}
                      aria-valuemax={5}
                      className="h-2 w-full overflow-hidden rounded-full bg-border"
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${percent}%`,
                          background: STEP_ACCENTS.dekho.color,
                        }}
                      />
                    </div>
                    <p className="mt-2 text-sm text-muted">
                      {progressLoaded
                        ? `${completedCount} of 5 steps${
                            modelProgress.bestQuizScore !== null
                              ? ` - Best quiz score: ${modelProgress.bestQuizScore}%`
                              : ""
                          } - ${knownChallengesPassed(model.id, modelProgress.challengesPassed)} of ${LAB_CHALLENGE_IDS[model.id].length} challenges passed`
                        : "Loading progress..."}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
                    {model.available ? (
                      <span className="rounded-full bg-test px-2.5 py-1 text-xs font-semibold text-background">
                        Available
                      </span>
                    ) : (
                      <span className="rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-muted">
                        Coming soon
                      </span>
                    )}
                    {model.available ? (
                      <Link
                        href={`/models/${model.id}`}
                        className="lab-btn lab-btn-primary"
                      >
                        Open lab
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="lab-btn lab-btn-secondary"
                      >
                        Coming soon
                      </button>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        </motion.section>

        <motion.section
          id="foundations"
          aria-labelledby="foundations-heading"
          className="mt-20"
          {...fadeUp}
        >
          <h2 id="foundations-heading" className="text-2xl font-bold sm:text-3xl">
            Foundations
          </h2>
          <p className="mt-2 text-muted">
            Four short mini-labs that build the ideas every model uses.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FOUNDATIONS.map((item, index) => {
              const itemProgress = getLabProgress(progress, item.id);
              const itemCompleted = itemProgress.completedSteps.length;
              return (
              <motion.article
                key={item.id}
                aria-labelledby={`foundation-${item.id}-title`}
                className="lab-card flex flex-col"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{
                  duration: 0.4,
                  ease: "easeOut",
                  delay: Math.min(index * 0.05, 0.2),
                }}
              >
                <span className="w-fit rounded-full border border-border px-2 py-1 text-xs font-semibold text-muted">
                  Mini-lab
                </span>
                <h3
                  id={`foundation-${item.id}-title`}
                  className="mt-3 text-base font-semibold leading-6"
                >
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {item.description}
                </p>
                <p className="mt-4 text-xs font-medium text-muted">
                  Short mini-lab
                </p>
                {item.available ? (
                  <>
                    <div className="mt-4">
                      <div
                        role="progressbar"
                        aria-label={`${item.title} progress`}
                        aria-valuenow={itemCompleted}
                        aria-valuemin={0}
                        aria-valuemax={5}
                        className="h-2 w-full overflow-hidden rounded-full bg-border"
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.round((itemCompleted / 5) * 100)}%`,
                            background: STEP_ACCENTS.dekho.color,
                          }}
                        />
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        {progressLoaded
                          ? `${itemCompleted} of 5 mini-lab steps${
                              itemProgress.bestQuizScore !== null
                                ? ` - Best quiz score: ${itemProgress.bestQuizScore}%`
                                : ""
                            } - ${knownChallengesPassed(item.id, itemProgress.challengesPassed)} of ${LAB_CHALLENGE_IDS[item.id].length} challenges passed`
                          : "Loading progress..."}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
                      <span className="rounded-full bg-test px-2.5 py-1 text-xs font-semibold text-background">
                        Available
                      </span>
                      <Link
                        href={`/foundations/${item.id}`}
                        className="lab-btn lab-btn-primary"
                      >
                        Open mini-lab
                      </Link>
                    </div>
                  </>
                ) : null}
              </motion.article>
              );
            })}
          </div>
        </motion.section>

        <motion.section
          id="why-seekhoml"
          aria-labelledby="why-seekhoml-heading"
          className="mt-20"
          {...fadeUp}
        >
          <h2 id="why-seekhoml-heading" className="text-2xl font-bold sm:text-3xl">
            Why SeekhoML is different
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Reading or watching shows you the idea. SeekhoML lets you operate
            the model yourself.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            <motion.article className="lab-card" {...fadeUp}>
              <h3 className="text-base font-semibold leading-6">
                Operate it, do not just read it
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Reading about a model or watching a video shows you the idea.
                In a SeekhoML lab you operate the model yourself, so the idea
                becomes something you have done.
              </p>
            </motion.article>
            <motion.article className="lab-card" {...fadeUp}>
              <h3 className="text-base font-semibold leading-6">
                The same five steps for every model
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Every model follows Dekho, Khelo, Samjho, Train Karo, and
                Test Karo, so once you learn the shape of one lab, the next
                one feels familiar.
              </p>
            </motion.article>
            <motion.article className="lab-card" {...fadeUp}>
              <h3 className="text-base font-semibold leading-6">
                Real numbers from live state
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                The charts, formulas, and scores come from the model running
                in your browser right now, not from a pre-recorded animation.
              </p>
            </motion.article>
          </div>
        </motion.section>

        <motion.section
          id="free"
          aria-labelledby="free-heading"
          className="lab-glass mt-20 text-center"
          style={{
            borderColor: STEP_ACCENTS.dekho.color,
            borderWidth: "2px",
          }}
          {...fadeUp}
        >
          <h2 id="free-heading" className="text-2xl font-bold sm:text-3xl">
            Free to use
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">
            SeekhoML is free to use. There is no account needed in V1, and
            your progress is saved in your browser.
          </p>
          <Link
            href="/models/linear"
            className="lab-btn lab-btn-primary mt-6"
            style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
          >
            Start with Linear Regression
          </Link>
        </motion.section>

        <motion.section
          id="faq"
          aria-labelledby="faq-heading"
          className="mt-20"
          {...fadeUp}
        >
          <h2 id="faq-heading" className="text-2xl font-bold sm:text-3xl">
            Frequently asked questions
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Short, direct answers about using SeekhoML.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            {FAQS.map((faq, index) => {
              const open = openFaqs.has(index);
              return (
                <motion.div
                  key={faq.question}
                  className="lab-card"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                >
                  <h3 className="text-base font-semibold leading-6">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`faq-answer-${index}`}
                      onClick={() => toggleFaq(index)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left"
                    >
                      {faq.question}
                      <span aria-hidden="true" className="shrink-0 text-muted">
                        {open ? "-" : "+"}
                      </span>
                    </button>
                  </h3>
                  {open ? (
                    <p
                      id={`faq-answer-${index}`}
                      className="pb-4 text-sm leading-6 text-muted"
                    >
                      {faq.answer}
                    </p>
                  ) : null}
                </motion.div>
              );
            })}
          </div>
        </motion.section>
      </main>

      <footer className="mt-20 border-t-2 border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-lg font-bold tracking-tight">SeekhoML</p>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">
              Learn core machine learning by seeing it, playing with it, and
              training it yourself.
            </p>
            <p className="mt-3 text-sm text-muted">
              The models run in your browser.
            </p>
            <p className="mt-1 text-sm text-muted">
              Your progress is saved in this browser only.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-col gap-2 text-sm font-medium">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center text-muted hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={FEEDBACK_URL}
              className="inline-flex min-h-11 items-center text-muted hover:text-foreground"
            >
              Feedback
            </Link>
            <Link
              href={GITHUB_URL}
              className="inline-flex min-h-11 items-center text-muted hover:text-foreground"
            >
              GitHub
            </Link>
          </nav>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
