/**
 * Foundations mini-lab route, Phase 3.
 *
 * /foundations/[slug] loads a foundations mini-lab through the shared
 * LabShell. All four foundations topics have mini-labs: Train /
 * Test Split, Overfitting vs Underfitting, Bias and Variance,
 * and How to Read a Loss Curve. Any unknown slug shows a Coming
 * soon page instead of a crash.
 * The current step comes from the ?step= search param and defaults
 * to Dekho when it is missing or invalid.
 */

import type { Metadata } from "next";
import Link from "next/link";

import { BiasVarianceLab } from "@/components/lab/BiasVarianceLab";
import { LossCurveLab } from "@/components/lab/LossCurveLab";
import { OverfittingUnderfittingLab } from "@/components/lab/OverfittingUnderfittingLab";
import { TrainTestSplitLab } from "@/components/lab/TrainTestSplitLab";
import { FOUNDATION_IDS } from "@/lib/foundations/foundations";
import { FOUNDATIONS } from "@/lib/home/model-map";
import { parseStepParam } from "@/lib/lab/navigation";
import type { StepId } from "@/lib/design-tokens";

export function generateStaticParams() {
  return FOUNDATION_IDS.map((id) => ({ slug: id }));
}

// The mini-lab reads the current step from the ?step= search param,
// which blocks instant navigation, so this segment opts out of
// instant navigation validation, like the model lab route.
export const instant = false;

interface FoundationPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({
  params,
}: FoundationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const foundation = FOUNDATIONS.find((entry) => entry.id === slug);
  return {
    title:
      foundation && foundation.available
        ? `${foundation.title} mini-lab | SeekhoML`
        : "Coming soon | SeekhoML",
    description:
      foundation && foundation.available
        ? `${foundation.title}: ${foundation.description}`
        : "This SeekhoML mini-lab is coming soon.",
  };
}

function ComingSoon({ slug }: { slug: string }) {
  const foundation = FOUNDATIONS.find((entry) => entry.id === slug);
  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl bg-background px-6 py-12 text-foreground">
      <Link href="/" className="text-sm font-medium text-muted hover:text-foreground">
        {"< Back to model map"}
      </Link>
      <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
        Coming soon
      </h1>
      <p className="mt-3 max-w-2xl text-lg leading-8 text-muted">
        {foundation
          ? `The ${foundation.title} mini-lab is coming soon. Start with Train / Test Split for now.`
          : "That mini-lab does not exist yet. Start with Train / Test Split for now."}
      </p>
      <Link
        href="/foundations/train-test-split"
        className="lab-btn lab-btn-primary mt-8"
      >
        Open the Train / Test Split mini-lab
      </Link>
    </main>
  );
}

export default async function FoundationPage({
  params,
  searchParams,
}: FoundationPageProps) {
  const { slug } = await params;
  const search = searchParams ? await searchParams : {};
  const initialStep = parseStepParam(search.step) ?? "dekho";

  if (slug === "train-test-split") {
    return <TrainTestSplitLab initialStep={initialStep as StepId} />;
  }
  if (slug === "overfitting-underfitting") {
    return <OverfittingUnderfittingLab initialStep={initialStep as StepId} />;
  }
  if (slug === "bias-variance") {
    return <BiasVarianceLab initialStep={initialStep as StepId} />;
  }
  if (slug === "loss-curve") {
    return <LossCurveLab initialStep={initialStep as StepId} />;
  }
  return <ComingSoon slug={slug} />;
}
