"use client";

/**
 * One-time storage failure notice, audit fix pass group 2.
 *
 * Shown once when progress storage cannot be written, on the home
 * page and in labs, instead of swallowing the failure. The learner
 * can dismiss it and it does not come back in the same visit, so it
 * never turns into repeated spam on every step.
 */

import { useState } from "react";

export function ProgressStorageNotice() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) {
    return null;
  }
  return (
    <div
      role="status"
      className="lab-card mt-6 flex flex-col gap-3 border-2 sm:flex-row sm:items-center sm:justify-between"
      style={{ borderColor: "#fbbf24" }}
    >
      <p className="text-sm leading-6">
        <span className="font-semibold">
          Progress will not be saved in this browser.
        </span>{" "}
        You can keep learning, but steps, scores, and your streak may be
        lost when you leave. Private browsing or blocked site storage
        can cause this.
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="lab-btn lab-btn-secondary shrink-0"
      >
        Dismiss
      </button>
    </div>
  );
}
