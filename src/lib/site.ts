/**
 * Shared public site constants, Phase 7 launch.
 *
 * One source for the live URL, the repository, and the feedback route,
 * so metadata, the sitemap, robots, the home footer, and the About
 * page can never disagree about where SeekhoML lives. The feedback
 * route is the repository issue tracker, an existing public channel,
 * not an invented form or address.
 */

export const SITE_NAME = "SeekhoML";

export const SITE_URL = "https://seekhoml.vercel.app";

export const SITE_DESCRIPTION =
  "Learn core machine learning by seeing it, playing with it, and training it yourself.";

export const GITHUB_URL = "https://github.com/abdulhayykhan/SeekhoML";

export const FEEDBACK_URL = `${GITHUB_URL}/issues`;

export const ABOUT_PATH = "/about";

/** Model lab slugs, in home model map order. */
export const MODEL_PATHS = [
  "/models/linear",
  "/models/logistic",
  "/models/decision-tree",
  "/models/knn",
  "/models/kmeans",
] as const;

/** Foundations mini-lab slugs, in home order. */
export const FOUNDATION_PATHS = [
  "/foundations/train-test-split",
  "/foundations/overfitting-underfitting",
  "/foundations/bias-variance",
  "/foundations/loss-curve",
] as const;
