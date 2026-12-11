/**
 * Foundations mini-lab route, Phase 3.
 *
 * /foundations/[slug] loads a foundations mini-lab through the
 * per slug dynamic import in LabLoader (Phase 6 Step 6.4) and the
 * shared LabShell. All four foundations topics have mini-labs: Train /
 * Test Split, Overfitting vs Underfitting, Bias and Variance,
 * and How to Read a Loss Curve. Any unknown slug calls notFound(),
 * so a wrong link returns the branded 404 page with a real 404
 * status, audit fix pass group 7.
 * The current step comes from the ?step= search param and defaults
 * to Dekho when it is missing or invalid.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FoundationLabLoader } from "@/components/lab/LabLoader";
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
        ? `${foundation.title} mini-lab`
        : "Page not found",
    description:
      foundation && foundation.available
        ? `${foundation.title}: ${foundation.description}`
        : "That SeekhoML mini-lab does not exist.",
  };
}

export default async function FoundationPage({
  params,
  searchParams,
}: FoundationPageProps) {
  const { slug } = await params;
  const search = searchParams ? await searchParams : {};
  const initialStep = parseStepParam(search.step) ?? "dekho";

  if ((FOUNDATION_IDS as readonly string[]).includes(slug)) {
    return (
      <FoundationLabLoader slug={slug} initialStep={initialStep as StepId} />
    );
  }
  notFound();
}
