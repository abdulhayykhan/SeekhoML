"use client";

/**
 * Home progress islands, audit fix pass group 6.
 *
 * The home page itself is a server component. Only the parts that
 * read saved progress or respond to clicks live here: the progress
 * provider with its hero action, progress panel, continue panel,
 * model and foundations cards, and the FAQ toggles. Static copy
 * stays on the server, and the fade-up animation is plain CSS, so
 * the home page no longer downloads Framer Motion.
 */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Link from "next/link";

import { STEP_ACCENTS, STEP_ORDER } from "@/lib/design-tokens";
import { FAQS } from "@/lib/home/landing";
import { ALL_LAB_IDS, overallProgress } from "@/lib/home/overall-progress";
import { FOUNDATIONS, MODEL_MAP } from "@/lib/home/model-map";
import { LAB_CHALLENGE_IDS } from "@/lib/challenges/challenge-ids";
import { foundationStepHref, labStepHref } from "@/lib/lab/navigation";
import { ProgressStorageNotice } from "@/components/ProgressStorageNotice";
import {
  PROGRESS_STORAGE_KEY,
  checkProgressStorage,
  exportProgressJson,
  findContinueTarget,
  getLabProgress,
  getModelProgress,
  parseProgressImport,
  readProgress,
  resetProgress,
  writeProgress,
  type LabId,
  type ProgressStore,
} from "@/lib/progress/progress";

/** Passed challenges that are known ids for this lab, never stale ids. */
function knownChallengesPassed(labId: LabId, passed: readonly string[]): number {
  return LAB_CHALLENGE_IDS[labId].filter((id) => passed.includes(id)).length;
}

interface HomeProgressValue {
  progress: ProgressStore;
  progressLoaded: boolean;
  storageFailed: boolean;
  overall: ReturnType<typeof overallProgress>;
  heroPrimary: { href: string; label: string };
  continueTarget: ReturnType<typeof findContinueTarget>;
  continueLab: (typeof MODEL_MAP)[number] | (typeof FOUNDATIONS)[number] | undefined;
  continueHref: string | null;
  completedLabCount: number;
  allLabsComplete: boolean;
  confirmReset: boolean;
  setConfirmReset: (value: boolean) => void;
  handleExportProgress: () => void;
  handleResetProgress: () => void;
  pendingImport: { store: ProgressStore; droppedKeys: string[] } | null;
  importError: string | null;
  importDone: boolean;
  handleImportFile: (file: File) => void;
  handleConfirmImport: () => void;
  handleCancelImport: () => void;
}

const HomeProgressContext = createContext<HomeProgressValue | null>(null);

function useHomeProgress(): HomeProgressValue {
  const value = useContext(HomeProgressContext);
  if (!value) {
    throw new Error("Home progress islands must sit inside HomeProgressProvider");
  }
  return value;
}

export function HomeProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressStore>({});
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  // Import, audit group 7: a picked file is parsed and held here
  // until the learner confirms replacing current progress. A
  // corrupt file only sets importError and changes nothing.
  const [pendingImport, setPendingImport] = useState<{
    store: ProgressStore;
    droppedKeys: string[];
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importDone, setImportDone] = useState(false);
  // Today is read after mount, with the saved progress, so the streak
  // uses the visit date and never a prerender date.
  const [today, setToday] = useState<Date | null>(null);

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

  function handleImportFile(file: File) {
    setImportDone(false);
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseProgressImport(String(reader.result ?? ""));
      if (result.ok) {
        setImportError(null);
        setPendingImport({
          store: result.store,
          droppedKeys: result.droppedKeys,
        });
      } else {
        setPendingImport(null);
        setImportError(result.error);
      }
    };
    reader.onerror = () => {
      setPendingImport(null);
      setImportError(
        "That file could not be read. Pick a seekhoml-progress.json file exported from SeekhoML.",
      );
    };
    reader.readAsText(file);
  }

  function handleConfirmImport() {
    if (!pendingImport) {
      return;
    }
    if (writeProgress(pendingImport.store)) {
      setProgress(pendingImport.store);
      setImportDone(true);
      setImportError(null);
    } else {
      setStorageFailed(true);
      setImportError(
        "Progress could not be saved in this browser, so the import was not applied.",
      );
    }
    setPendingImport(null);
  }

  function handleCancelImport() {
    setPendingImport(null);
  }

  function handleResetProgress() {
    if (resetProgress()) {
      setProgress({});
    } else {
      setStorageFailed(true);
    }
    setConfirmReset(false);
  }

  return (
    <HomeProgressContext.Provider
      value={{
        progress,
        progressLoaded,
        storageFailed,
        overall,
        heroPrimary,
        continueTarget,
        continueLab,
        continueHref,
        completedLabCount,
        allLabsComplete,
        confirmReset,
        setConfirmReset,
        handleExportProgress,
        handleResetProgress,
        pendingImport,
        importError,
        importDone,
        handleImportFile,
        handleConfirmImport,
        handleCancelImport,
      }}
    >
      {children}
    </HomeProgressContext.Provider>
  );
}

export function HeroPrimaryLink() {
  const { heroPrimary } = useHomeProgress();
  return (
    <Link
      href={heroPrimary.href}
      className="lab-btn lab-btn-primary px-6 py-3 text-base"
      style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
    >
      {heroPrimary.label}
    </Link>
  );
}

export function ProgressSections() {
  const {
    storageFailed,
    progressLoaded,
    overall,
    continueTarget,
    continueLab,
    continueHref,
    completedLabCount,
    allLabsComplete,
    confirmReset,
    setConfirmReset,
    handleExportProgress,
    handleResetProgress,
    pendingImport,
    importError,
    importDone,
    handleImportFile,
    handleConfirmImport,
    handleCancelImport,
  } = useHomeProgress();
  const importInputRef = useRef<HTMLInputElement>(null);
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - overall.percent / 100);
  return (
    <>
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
        <section
          aria-label="Your overall progress"
          className="lab-glass mt-14"
          style={{
            borderColor: STEP_ACCENTS.test.color,
            borderWidth: "2px",
          }}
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
              <div>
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
                    onClick={() => importInputRef.current?.click()}
                    className="lab-btn lab-btn-secondary"
                  >
                    Import progress
                  </button>
                  <label htmlFor="seekhoml-import-file" className="sr-only">
                    Import progress file
                  </label>
                  <input
                    id="seekhoml-import-file"
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) {
                        handleImportFile(file);
                      }
                      event.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="lab-btn lab-btn-secondary"
                  >
                    Reset progress
                  </button>
                  <p className="text-sm text-muted">
                    Export downloads a JSON copy of your progress.
                    Import reads an exported file and replaces your
                    progress only after you confirm.
                  </p>
                </div>
                {pendingImport ? (
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <p className="text-sm leading-6">
                      Replace your current progress with the imported
                      file? This replaces steps, scores, challenges,
                      and your streak in this browser.
                      {pendingImport.droppedKeys.length > 0
                        ? ` Unknown entries in the file (${pendingImport.droppedKeys.join(", ")}) will be dropped.`
                        : ""}
                    </p>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmImport}
                        className="lab-btn lab-btn-primary"
                      >
                        Confirm import
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelImport}
                        className="lab-btn lab-btn-secondary"
                      >
                        Cancel import
                      </button>
                    </div>
                  </div>
                ) : null}
                {importError ? (
                  <p role="alert" className="mt-4 text-sm leading-6">
                    {importError}
                  </p>
                ) : null}
                {importDone ? (
                  <p role="status" className="mt-4 text-sm leading-6">
                    Progress imported. Your labs now show the imported
                    progress.
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </section>

        {continueTarget && continueLab && continueHref ? (
          <section
            aria-label="Continue where you left off"
            className="lab-glass mt-14 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            style={{
              borderColor: STEP_ACCENTS.dekho.color,
              borderWidth: "2px",
            }}
           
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
          </section>
        ) : allLabsComplete ? (
          <section
            aria-label="All labs complete"
            className="lab-glass mt-14 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            style={{
              borderColor: STEP_ACCENTS.test.color,
              borderWidth: "2px",
            }}
           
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
          </section>
        ) : completedLabCount > 0 ? (
          <section
            aria-label="Pick your next lab"
            className="lab-glass mt-14 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            style={{
              borderColor: STEP_ACCENTS.dekho.color,
              borderWidth: "2px",
            }}
           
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
          </section>
        ) : (
          <section
            aria-label="Start learning"
            className="mt-14 flex flex-col items-center gap-4 text-center fade-up"
           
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
          </section>
        )}
          </>
        )}
    </>
  );
}

export function ModelMapCards() {
  const { progress, progressLoaded } = useHomeProgress();
  return (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {MODEL_MAP.map((model) => {
              const modelProgress = getModelProgress(progress, model.id);
              const completedCount = modelProgress.completedSteps.length;
              const percent = Math.round((completedCount / 5) * 100);
              return (
                <article
                  key={model.id}
                  id={`model-${model.id}`}
                  aria-labelledby={`model-${model.id}-title`}
                  className="lab-card fade-up flex flex-col"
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
                </article>
              );
            })}
          </div>
  );
}

export function FoundationsCards() {
  const { progress, progressLoaded } = useHomeProgress();
  return (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FOUNDATIONS.map((item) => {
              const itemProgress = getLabProgress(progress, item.id);
              const itemCompleted = itemProgress.completedSteps.length;
              return (
              <article
                key={item.id}
                aria-labelledby={`foundation-${item.id}-title`}
                className="lab-card fade-up flex flex-col"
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
              </article>
              );
            })}
          </div>
  );
}

export function FaqList() {
  const [openFaqs, setOpenFaqs] = useState<ReadonlySet<number>>(new Set());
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
          <div className="mt-6 flex flex-col gap-3">
            {FAQS.map((faq, index) => {
              const open = openFaqs.has(index);
              return (
                <div
                  key={faq.question}
                  className="lab-card fade-up"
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
                </div>
              );
            })}
          </div>
  );
}
