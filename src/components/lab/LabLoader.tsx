"use client";

/**
 * LabLoader, Phase 6 Step 6.4.
 *
 * Per slug dynamic imports for the five model labs and the four
 * foundations mini-labs, so a lab route loads only the lab the slug
 * names instead of every lab in one bundle. This is a client
 * component on purpose: the Next.js lazy loading guide for this
 * version says automatic code splitting for a dynamically imported
 * client component is not supported from a server component, so the
 * route pages render this loader and the loader does the dynamic
 * imports. Each lab keeps server rendering, only its code is split
 * into its own chunk, with a plain loading fallback while it loads.
 */

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

import type { StepId } from "@/lib/design-tokens";

interface LabProps {
  initialStep: StepId;
}

function LoadingLab() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl bg-background px-6 py-12 text-foreground">
      <p role="status" className="text-lg font-semibold">
        Loading lab
      </p>
      <p className="mt-2 text-base text-muted">
        One moment while this lab loads.
      </p>
    </main>
  );
}

const LinearLab = dynamic(
  () => import("./LinearLab").then((mod) => mod.LinearLab),
  { loading: LoadingLab },
);
const LogisticLab = dynamic(
  () => import("./LogisticLab").then((mod) => mod.LogisticLab),
  { loading: LoadingLab },
);
const DecisionTreeLab = dynamic(
  () => import("./DecisionTreeLab").then((mod) => mod.DecisionTreeLab),
  { loading: LoadingLab },
);
const KnnLab = dynamic(() => import("./KnnLab").then((mod) => mod.KnnLab), { loading: LoadingLab });
const KMeansLab = dynamic(
  () => import("./KMeansLab").then((mod) => mod.KMeansLab),
  { loading: LoadingLab },
);
const TrainTestSplitLab = dynamic(
  () => import("./TrainTestSplitLab").then((mod) => mod.TrainTestSplitLab),
  { loading: LoadingLab },
);
const OverfittingUnderfittingLab = dynamic(
  () =>
    import("./OverfittingUnderfittingLab").then(
      (mod) => mod.OverfittingUnderfittingLab,
    ),
  { loading: LoadingLab },
);
const BiasVarianceLab = dynamic(
  () => import("./BiasVarianceLab").then((mod) => mod.BiasVarianceLab),
  { loading: LoadingLab },
);
const LossCurveLab = dynamic(
  () => import("./LossCurveLab").then((mod) => mod.LossCurveLab),
  { loading: LoadingLab },
);

const MODEL_LABS: Record<string, ComponentType<LabProps>> = {
  linear: LinearLab,
  logistic: LogisticLab,
  "decision-tree": DecisionTreeLab,
  knn: KnnLab,
  kmeans: KMeansLab,
};

const FOUNDATION_LABS: Record<string, ComponentType<LabProps>> = {
  "train-test-split": TrainTestSplitLab,
  "overfitting-underfitting": OverfittingUnderfittingLab,
  "bias-variance": BiasVarianceLab,
  "loss-curve": LossCurveLab,
};

export function ModelLabLoader({
  slug,
  initialStep,
}: {
  slug: string;
  initialStep: StepId;
}) {
  const Lab = MODEL_LABS[slug];
  return Lab ? <Lab initialStep={initialStep} /> : null;
}

export function FoundationLabLoader({
  slug,
  initialStep,
}: {
  slug: string;
  initialStep: StepId;
}) {
  const Lab = FOUNDATION_LABS[slug];
  return Lab ? <Lab initialStep={initialStep} /> : null;
}
