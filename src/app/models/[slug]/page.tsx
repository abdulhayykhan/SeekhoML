/**
 * Model lab route, Phase 1 Step 1.2.
 *
 * /models/[slug] loads the LabShell. Only Linear Regression has a lab in
 * this step, using its real title, tagline, and content from
 * content/models/linear.json, with clear placeholder panels for the step
 * bodies that later steps will replace with the real interactions. Any
 * other slug shows a Coming soon page instead of a crash or a broken lab.
 * The current step comes from the ?step= search param and defaults to
 * Dekho when it is missing or invalid.
 */

import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { LabShell } from "@/components/lab/LabShell";
import { MODEL_MAP } from "@/lib/home/model-map";
import { parseStepParam } from "@/lib/lab/navigation";
import { parseModelContent } from "@/lib/content/model-content";
import { MODEL_IDS, type ModelId } from "@/lib/models/types";
import type { StepId } from "@/lib/design-tokens";

import linearContentJson from "../../../../content/models/linear.json";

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

function PlaceholderPanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div>
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 text-base leading-7 text-muted">
        {children}
      </div>
      <p className="mt-5 rounded-lg border border-border bg-surface-raised px-4 py-3 text-sm leading-6 text-muted">
        The interactive version of this step arrives in a later step. This
        panel shows the real content for now, so the lab reads correctly
        end to end.
      </p>
    </div>
  );
}

function LinearLab({ initialStep }: { initialStep: StepId }) {
  const content = parseModelContent(linearContentJson);
  const steps: Record<StepId, ReactNode> = {
    dekho: (
      <PlaceholderPanel title={content.dekho.title}>
        <ol className="list-decimal space-y-2 pl-5">
          {content.dekho.stages.map((stage) => (
            <li key={stage.id}>
              <span className="font-semibold text-foreground">
                {stage.title}
              </span>
              {` - ${stage.description}`}
            </li>
          ))}
        </ol>
      </PlaceholderPanel>
    ),
    khelo: (
      <PlaceholderPanel title={content.khelo.title}>
        <p>Move the line yourself with these controls:</p>
        <ul className="list-disc space-y-1 pl-5">
          {content.khelo.controls.map((control) => (
            <li key={control.id}>{control.label}</li>
          ))}
        </ul>
      </PlaceholderPanel>
    ),
    samjho: (
      <PlaceholderPanel title={content.samjho.title}>
        <ul className="list-disc space-y-1 pl-5">
          {content.samjho.sentences.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
        <p>
          <code className="rounded bg-surface-raised px-2 py-1 font-mono text-sm text-foreground">
            {content.samjho.formula.plain}
          </code>
        </p>
        <p>
          <code className="rounded bg-surface-raised px-2 py-1 font-mono text-sm text-foreground">
            {content.samjho.lossFormula.plain}
          </code>
        </p>
      </PlaceholderPanel>
    ),
    train: (
      <PlaceholderPanel title="Train the line">
        <p>
          {`Training uses ${content.train.method} on ${content.train.lossName}, starting with a learning rate of ${content.train.defaultLearningRate}.`}
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {content.train.updateRules.map((rule) => (
            <li key={rule.parameter}>
              <code className="rounded bg-surface-raised px-2 py-1 font-mono text-sm text-foreground">
                {rule.plain}
              </code>
            </li>
          ))}
        </ul>
      </PlaceholderPanel>
    ),
    test: (
      <PlaceholderPanel title="Test what you learned">
        <p>{`A quiz of ${content.quiz.length} questions, plus ${content.challenges.length} challenges:`}</p>
        <ul className="list-disc space-y-1 pl-5">
          {content.challenges.map((challenge) => (
            <li key={challenge.id}>
              <span className="font-semibold text-foreground">
                {challenge.title}
              </span>
              {` - ${challenge.description}`}
            </li>
          ))}
        </ul>
      </PlaceholderPanel>
    ),
  };

  return (
    <LabShell
      modelId={content.id as ModelId}
      title={content.title}
      tagline={content.tagline}
      steps={steps}
      initialStep={initialStep}
    />
  );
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

  if (slug !== "linear") {
    return <ComingSoon slug={slug} />;
  }
  return <LinearLab initialStep={initialStep} />;
}
