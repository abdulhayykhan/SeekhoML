"use client";

/**
 * SeekhoML home page, Phase 1 Step 1.1.
 *
 * A model map of the five MVP models, a foundations section with four
 * short mini-labs, progress per model read from localStorage, and a
 * continue or start action at the top. The Linear Regression card links
 * to its lab at /models/linear, and the start and continue actions link
 * there too, with the continue action opening the next incomplete step.
 */

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";

import { STEP_ACCENTS, STEP_ORDER } from "@/lib/design-tokens";
import { FOUNDATIONS, MODEL_MAP } from "@/lib/home/model-map";
import { labStepHref } from "@/lib/lab/navigation";
import {
  findContinueTarget,
  getModelProgress,
  readProgress,
  type ProgressStore,
} from "@/lib/progress/progress";

export default function Home() {
  const [progress, setProgress] = useState<ProgressStore>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setProgress(readProgress());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const continueTarget = findContinueTarget(progress);
  const continueModel = continueTarget
    ? MODEL_MAP.find((model) => model.id === continueTarget.modelId)
    : undefined;

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl bg-background px-6 py-12 text-foreground">
      <header className="text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          SeekhoML
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-8 text-muted">
          Learn core machine learning by seeing it, playing with it, and
          training it yourself.
        </p>
        <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-muted">
          Five models, five steps each. Start with Linear Regression and work
          through the map at your own pace.
        </p>
      </header>

      {continueTarget && continueModel ? (
        <section
          aria-label="Continue where you left off"
          className="lab-card mt-10 flex flex-col gap-4 border-2 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: STEP_ACCENTS.dekho.color }}
        >
          <div>
            <h2 className="text-xl font-semibold">
              Continue where you left off
            </h2>
            <p className="mt-1 text-muted">
              {`${continueModel.title} - Next up: ${STEP_ACCENTS[continueTarget.nextStep].label}`}
            </p>
          </div>
          <Link
            href={labStepHref(continueModel.id, continueTarget.nextStep)}
            className="lab-btn lab-btn-primary shrink-0"
            style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
          >
            Continue {continueModel.title}
          </Link>
        </section>
      ) : (
        <section
          aria-label="Start learning"
          className="mt-10 flex flex-col items-center gap-4 text-center"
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

      <section id="models" aria-labelledby="models-heading" className="mt-14">
        <h2 id="models-heading" className="text-2xl font-bold">
          Model map
        </h2>
        <p className="mt-2 text-muted">
          Every model follows the same five steps, from watching it work to
          testing what you learned.
        </p>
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
                className="lab-card flex flex-col"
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
                    {`${completedCount} of 5 steps${
                      modelProgress.bestQuizScore !== null
                        ? ` - Best quiz score: ${modelProgress.bestQuizScore}%`
                        : ""
                    }${
                      modelProgress.challengesPassed.length > 0
                        ? ` - ${modelProgress.challengesPassed.length} ${
                            modelProgress.challengesPassed.length === 1
                              ? "challenge"
                              : "challenges"
                          } passed`
                        : ""
                    }`}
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
      </section>

      <section
        id="foundations"
        aria-labelledby="foundations-heading"
        className="mt-14"
      >
        <h2 id="foundations-heading" className="text-2xl font-bold">
          Foundations
        </h2>
        <p className="mt-2 text-muted">
          Four short mini-labs that build the ideas every model uses.
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FOUNDATIONS.map((item) => (
            <article
              key={item.id}
              aria-labelledby={`foundation-${item.id}-title`}
              className="lab-card flex flex-col"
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
            </article>
          ))}
        </div>
      </section>

      <footer className="mt-14 border-t border-border pt-6 text-center text-sm text-muted">
        Your progress is saved in this browser only.
      </footer>
    </main>
  );
}
