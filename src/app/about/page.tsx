/**
 * About page, Phase 7 Step 7.2.
 *
 * States what SeekhoML is, what is inside it, and how to send
 * feedback. Every count here matches the shipped product: 5 model
 * labs, 4 foundations mini-labs, 56 quiz questions, and 19
 * challenges. No users, testimonials, or results are claimed.
 */

import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";

import { Logo } from "@/components/Logo";
import { STEP_ACCENTS, STEP_ORDER } from "@/lib/design-tokens";
import { FEEDBACK_URL, GITHUB_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "What SeekhoML is, what is inside it, and how to send feedback.",
  alternates: { canonical: "/about" },
};

const STEP_LINES: Record<string, string> = {
  dekho: "Watch the model work on real points before you touch anything.",
  khelo: "Move sliders, and drag points in the model labs.",
  samjho: "Read the formula as it updates live with your own values.",
  train: "Step through training or voting and watch the score.",
  test: "Answer exam-style questions and finish interactive challenges.",
};

const INSIDE = [
  {
    title: "5 model labs",
    body: "Linear Regression, Logistic Regression, Decision Tree, K-Nearest Neighbours (KNN), and K-Means, each a full five step lab.",
  },
  {
    title: "4 foundations mini-labs",
    body: "Train and test split, overfitting and underfitting, bias and variance, and how to read a loss curve.",
  },
  {
    title: "56 quiz questions",
    body: "Every question has a checked answer and feedback for every option, so a wrong pick still teaches.",
  },
  {
    title: "19 challenges",
    body: "Interactive challenges check your live lab state, with a hint after two failed attempts.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="min-h-screen w-full bg-background text-foreground">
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
          <Link href="/" aria-label="SeekhoML home">
            <Logo size={32} />
          </Link>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-muted">
            <li>
              <Link href="/#models" className="inline-flex min-h-11 items-center hover:text-foreground">
                Models
              </Link>
            </li>
            <li>
              <Link href="/about" className="inline-flex min-h-11 items-center hover:text-foreground">
                About
              </Link>
            </li>
            <li>
              <Link href={FEEDBACK_URL} className="inline-flex min-h-11 items-center hover:text-foreground">
                Feedback
              </Link>
            </li>
          </ul>
          <Link
            href="/#models"
            className="lab-btn lab-btn-primary ml-auto"
            style={{ "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties}
          >
            Start learning
          </Link>
        </div>
      </nav>

      <main id="main-content" className="mx-auto w-full max-w-6xl px-6 pb-20">
        <header className="pt-16 text-center sm:pt-20">
          <div
            className="lab-glass px-6 py-10 sm:px-10"
            style={{ borderColor: STEP_ACCENTS.dekho.color, borderWidth: "2px" }}
          >
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              About SeekhoML
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-muted">
              SeekhoML is a visually interactive way to learn core machine
              learning. You do not start by reading a definition. You watch
              the model, run it yourself, read the live formula, run it
              step by step, and then test what you learned.
            </p>
            <p className="mx-auto mt-3 max-w-2xl leading-7 text-muted">
              Every model is written in plain TypeScript and runs in your
              browser. There is no black box: the step the model takes is
              the code that runs, and the numbers on screen are computed
              from the points in front of you.
            </p>
          </div>
        </header>

        <section aria-labelledby="about-steps" className="mt-16">
          <h2 id="about-steps" className="text-2xl font-bold tracking-tight sm:text-3xl">
            The same five steps, every lab
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEP_ORDER.map((id) => (
              <li
                key={id}
                className="lab-card p-5"
                style={{ borderColor: STEP_ACCENTS[id].color, borderWidth: "2px" }}
              >
                <p
                  className="text-sm font-bold uppercase tracking-wide"
                  style={{ color: STEP_ACCENTS[id].color }}
                >
                  {STEP_ACCENTS[id].label}
                </p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {STEP_LINES[id]}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="about-inside" className="mt-16">
          <h2 id="about-inside" className="text-2xl font-bold tracking-tight sm:text-3xl">
            What is inside
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {INSIDE.map((item) => (
              <article key={item.title} className="lab-card p-6">
                <h3 className="text-lg font-bold">{item.title}</h3>
                <p className="mt-2 leading-7 text-muted">{item.body}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 leading-7 text-muted">
            SeekhoML is free to use. No account is needed. Your progress,
            best quiz scores, passed challenges, and day streak are saved
            in this browser only, on this device.
          </p>
        </section>

        <section aria-labelledby="about-feedback" className="mt-16">
          <div
            className="lab-glass px-6 py-10 text-center sm:px-10"
            style={{ borderColor: STEP_ACCENTS.test.color, borderWidth: "2px" }}
          >
            <h2 id="about-feedback" className="text-2xl font-bold tracking-tight sm:text-3xl">
              Found a mistake, or have an idea?
            </h2>
            <p className="mx-auto mt-3 max-w-xl leading-7 text-muted">
              Feedback goes to the project issue tracker on GitHub. A wrong
              number, a confusing sentence, or a lab you want next all
              belong there.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={FEEDBACK_URL}
                className="lab-btn lab-btn-primary"
                style={{ "--btn-accent": STEP_ACCENTS.test.color } as CSSProperties}
              >
                Send feedback on GitHub
              </Link>
              <Link href={GITHUB_URL} className="lab-btn lab-btn-secondary">
                View the code
              </Link>
              <Link href="/#models" className="lab-btn lab-btn-secondary">
                Open the labs
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-10 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-lg font-bold tracking-tight">SeekhoML</p>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">
              Learn core machine learning by seeing it, playing with it, and
              running it yourself.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-col gap-2 text-sm font-medium">
            <Link href="/" className="inline-flex min-h-11 items-center text-muted hover:text-foreground">
              Home
            </Link>
            <Link href="/#models" className="inline-flex min-h-11 items-center text-muted hover:text-foreground">
              Models
            </Link>
            <Link href={FEEDBACK_URL} className="inline-flex min-h-11 items-center text-muted hover:text-foreground">
              Feedback
            </Link>
            <Link href={GITHUB_URL} className="inline-flex min-h-11 items-center text-muted hover:text-foreground">
              GitHub
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
