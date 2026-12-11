/**
 * Unknown slug 404 check, audit fix pass group 7.
 *
 * With Cache Components, the prerendered shell streams first and
 * fixes the status at 200, so notFound() inside the lab page
 * renders the branded 404 UI but cannot change the status. The
 * Next.js docs name Proxy as the place to check a slug before
 * streaming starts. This proxy runs only on model and foundations
 * lab paths: a known slug passes through untouched, an unknown
 * slug rewrites to an unmatched path, which returns the branded
 * not-found page with a real 404 status. The lab pages still call
 * notFound() as a second guard. The k-means alias passes through
 * so the permanent redirect in next.config.ts can run.
 */

import { NextResponse, type NextRequest } from "next/server";

const MODEL_SLUGS = new Set([
  "linear",
  "logistic",
  "decision-tree",
  "knn",
  "kmeans",
  "k-means",
]);

const FOUNDATION_SLUGS = new Set([
  "train-test-split",
  "overfitting-underfitting",
  "bias-variance",
  "loss-curve",
]);

export function proxy(request: NextRequest) {
  const [, section, slug] = request.nextUrl.pathname.split("/");
  const known =
    section === "models"
      ? MODEL_SLUGS.has(slug ?? "")
      : FOUNDATION_SLUGS.has(slug ?? "");
  if (known) {
    return NextResponse.next();
  }
  return NextResponse.rewrite(
    new URL("/seekhoml-not-found", request.url),
  );
}

export const config = {
  matcher: ["/models/:slug", "/foundations/:slug"],
};
