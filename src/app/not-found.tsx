/**
 * Branded 404 page, audit fix pass group 7.
 *
 * Unknown model and foundations slugs call notFound(), and any
 * unmatched route lands here too, so a wrong link returns a real
 * 404 status with the SeekhoML theme instead of a Coming soon page
 * with a 200 status. Valid lab routes are unaffected.
 */

import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";

import { Logo } from "@/components/Logo";
import { STEP_ACCENTS, STEP_ORDER } from "@/lib/design-tokens";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That SeekhoML page does not exist.",
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center bg-background px-6 py-12 text-foreground">
      <Link href="/" aria-label="SeekhoML home" className="inline-flex w-fit">
        <Logo size={40} />
      </Link>
      <section
        className="lab-glass mt-10 max-w-2xl"
        style={{ borderColor: STEP_ACCENTS.khelo.color, borderWidth: "2px" }}
      >
        <p
          className="font-mono text-6xl font-bold tracking-tight"
          style={{ color: STEP_ACCENTS.khelo.color }}
        >
          404
        </p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 text-lg leading-8 text-muted">
          That lab does not exist. Check the link, or start from the
          model map and pick one of the five model labs or four
          foundations mini-labs.
        </p>
        <ul aria-hidden="true" className="mt-6 flex gap-2">
          {STEP_ORDER.map((step) => (
            <li
              key={step}
              className="h-3 w-10 rounded-full border-2 border-black"
              style={{ backgroundColor: STEP_ACCENTS[step].color }}
            />
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="lab-btn lab-btn-primary"
            style={
              { "--btn-accent": STEP_ACCENTS.dekho.color } as CSSProperties
            }
          >
            Back to the model map
          </Link>
          <Link href="/models/linear" className="lab-btn lab-btn-secondary">
            Open the Linear Regression lab
          </Link>
        </div>
      </section>
    </main>
  );
}
