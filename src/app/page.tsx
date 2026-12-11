/**
 * SeekhoML home page, Phase 1 Step 1.1b, server component in audit
 * fix pass group 6.
 *
 * A SaaS style landing page: top navigation, hero, a continue or start
 * action, How it works, features, the model map with progress per model,
 * foundations mini-labs, Why SeekhoML is different, a free to use note,
 * FAQ, and a footer. Static copy renders on the server. The progress
 * dependent parts and the FAQ toggles are small client islands in
 * src/components/home/HomeProgress.tsx, and the fade-up animation is
 * plain CSS in globals.css, so this page downloads no Framer Motion.
 * Progress is read after mount in the island, showing a neutral
 * loading placeholder that reserves the progress panel space until
 * then, so saved progress never flashes as zero.
 */

import type { CSSProperties } from "react";
import Link from "next/link";

import { STEP_ACCENTS } from "@/lib/design-tokens";
import { FEATURES, HERO_FACTS, HOW_IT_WORKS } from "@/lib/home/landing";
import { ABOUT_PATH, FEEDBACK_URL, GITHUB_URL } from "@/lib/site";
import { Logo } from "@/components/Logo";
import {
  FaqList,
  FoundationsCards,
  HeroPrimaryLink,
  HomeProgressProvider,
  ModelMapCards,
  ProgressSections,
} from "@/components/home/HomeProgress";

const NAV_LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Models", href: "#models" },
  { label: "Why SeekhoML", href: "#why-seekhoml" },
  { label: "FAQ", href: "#faq" },
  { label: "About", href: ABOUT_PATH },
];

export default function Home() {
  return (
    <HomeProgressProvider>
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
        <header
          className="fade-up-load pt-16 text-center sm:pt-20"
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
            <HeroPrimaryLink />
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
        </header>

        <ProgressSections />

        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="mt-20 fade-up"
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
              <article
                key={step.id}
                aria-labelledby={`how-${step.id}-title`}
                className="lab-card fade-up flex flex-col border-t-4"
                style={{ borderTopColor: step.color }}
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
              </article>
            ))}
          </div>
        </section>

        <section
          id="features"
          aria-labelledby="features-heading"
          className="mt-20 fade-up"
        >
          <h2 id="features-heading" className="text-2xl font-bold sm:text-3xl">
            Features
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Everything a lab gives you, built around doing the work yourself.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature, index) => (
              <article
                key={feature.title}
                aria-labelledby={`feature-${index}`}
                className="lab-card fade-up flex flex-col"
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
              </article>
            ))}
          </div>
        </section>

        <section
          id="models"
          aria-labelledby="models-heading"
          className="mt-20 fade-up"
        >
          <h2 id="models-heading" className="text-2xl font-bold sm:text-3xl">
            Model map
          </h2>
          <p className="mt-2 text-muted">
            Every model follows the same five steps, from watching it work to
            testing what you learned.
          </p>
          <ModelMapCards />
        </section>

        <section
          id="foundations"
          aria-labelledby="foundations-heading"
          className="mt-20 fade-up"
        >
          <h2 id="foundations-heading" className="text-2xl font-bold sm:text-3xl">
            Foundations
          </h2>
          <p className="mt-2 text-muted">
            Four short mini-labs that build the ideas every model uses.
          </p>
          <FoundationsCards />
        </section>

        <section
          id="why-seekhoml"
          aria-labelledby="why-seekhoml-heading"
          className="mt-20 fade-up"
        >
          <h2 id="why-seekhoml-heading" className="text-2xl font-bold sm:text-3xl">
            Why SeekhoML is different
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Reading or watching shows you the idea. SeekhoML lets you operate
            the model yourself.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            <article className="lab-card fade-up">
              <h3 className="text-base font-semibold leading-6">
                Operate it, do not just read it
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Reading about a model or watching a video shows you the idea.
                In a SeekhoML lab you operate the model yourself, so the idea
                becomes something you have done.
              </p>
            </article>
            <article className="lab-card fade-up">
              <h3 className="text-base font-semibold leading-6">
                The same five steps for every model
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Every model follows Dekho, Khelo, Samjho, Train Karo, and
                Test Karo, so once you learn the shape of one lab, the next
                one feels familiar.
              </p>
            </article>
            <article className="lab-card fade-up">
              <h3 className="text-base font-semibold leading-6">
                Real numbers from live state
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                The charts, formulas, and scores come from the model running
                in your browser right now, not from a pre-recorded animation.
              </p>
            </article>
          </div>
        </section>

        <section
          id="free"
          aria-labelledby="free-heading"
          className="lab-glass mt-20 text-center"
          style={{
            borderColor: STEP_ACCENTS.dekho.color,
            borderWidth: "2px",
          }}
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
        </section>

        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="mt-20 fade-up"
        >
          <h2 id="faq-heading" className="text-2xl font-bold sm:text-3xl">
            Frequently asked questions
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Short, direct answers about using SeekhoML.
          </p>
          <FaqList />
        </section>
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
    </HomeProgressProvider>
  );
}
