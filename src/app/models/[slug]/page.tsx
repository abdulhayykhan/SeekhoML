/**
 * Model lab route, Phase 1 Step 1.3.
 *
 * /models/[slug] loads the LabShell through the LinearLab,
 * LogisticLab, DecisionTreeLab, KnnLab, or KMeansLab client
 * component. Only Linear Regression, Logistic Regression, Decision
 * Tree, K-Nearest Neighbours, and K-Means have labs in this step,
 * using their real titles, taglines, and content from
 * content/models/linear.json, content/models/logistic.json,
 * content/models/decision-tree.json, content/models/knn.json, and
 * content/models/kmeans.json, with the shared lab components wired
 * into the Khelo, Samjho, and Train panels. Any other slug shows a
 * Coming soon page instead of a crash or a broken lab. The current
 * step comes from the ?step= search param and defaults to Dekho when
 * it is missing or invalid.
 */

import type { Metadata } from "next";
import Link from "next/link";

import { LinearLab } from "@/components/lab/LinearLab";
import { LogisticLab } from "@/components/lab/LogisticLab";
import { DecisionTreeLab } from "@/components/lab/DecisionTreeLab";
import { KnnLab } from "@/components/lab/KnnLab";
import { KMeansLab } from "@/components/lab/KMeansLab";
import { MODEL_MAP } from "@/lib/home/model-map";
import { parseStepParam } from "@/lib/lab/navigation";
import { MODEL_IDS } from "@/lib/models/types";
import type { StepId } from "@/lib/design-tokens";

export function generateStaticParams() {
  return MODEL_IDS.map((id) => ({ slug: id }));
}

// The lab reads the current step from the ?step= search param, which
// blocks the navigation from rendering instantly, so this segment opts
// out of instant navigation validation.
export const instant = false;

interface LabPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({
  params,
}: LabPageProps): Promise<Metadata> {
  const { slug } = await params;
  const model = MODEL_MAP.find((entry) => entry.id === slug);
  return {
    title: model ? `${model.title} lab | SeekhoML` : "Coming soon | SeekhoML",
    description: model
      ? `${model.title}: ${model.tagline}`
      : "This SeekhoML lab is coming soon.",
  };
}

function ComingSoon({ slug }: { slug: string }) {
  const model = MODEL_MAP.find((entry) => entry.id === slug);
  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl bg-background px-6 py-12 text-foreground">
      <Link href="/" className="text-sm font-medium text-muted hover:text-foreground">
        {"< Back to model map"}
      </Link>
      <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
        Coming soon
      </h1>
      <p className="mt-3 max-w-2xl text-lg leading-8 text-muted">
        {model
          ? `The ${model.title} lab is coming soon. Start with Linear Regression for now.`
          : "That lab does not exist yet. Start with Linear Regression for now."}
      </p>
      <Link href="/models/linear" className="lab-btn lab-btn-primary mt-8">
        Open the Linear Regression lab
      </Link>
    </main>
  );
}

export default async function LabPage({ params, searchParams }: LabPageProps) {
  const { slug } = await params;
  const search = searchParams ? await searchParams : {};
  const initialStep = parseStepParam(search.step) ?? "dekho";

  if (slug === "linear") {
    return <LinearLab initialStep={initialStep as StepId} />;
  }
  if (slug === "logistic") {
    return <LogisticLab initialStep={initialStep as StepId} />;
  }
  if (slug === "decision-tree") {
    return <DecisionTreeLab initialStep={initialStep as StepId} />;
  }
  if (slug === "knn") {
    return <KnnLab initialStep={initialStep as StepId} />;
  }
  if (slug === "kmeans") {
    return <KMeansLab initialStep={initialStep as StepId} />;
  }
  return <ComingSoon slug={slug} />;
}
