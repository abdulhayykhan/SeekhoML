"use client";

/**
 * FormulaPanel, Phase 1 Step 1.3, lazy KaTeX in audit group 6.
 *
 * Shows the plain formula and live values immediately, then swaps
 * in the KaTeX typeset formula when the lazy KaTeX chunk loads.
 * KaTeX is only needed in the Samjho step, so no other route or
 * step pays for its JavaScript or CSS. When KaTeX cannot parse the
 * latex, the panel falls back to the plain text instead of
 * crashing or showing a broken formula.
 */

import { lazy, Suspense } from "react";

import {
  FormulaPanelView,
  type FormulaPanelProps,
} from "./FormulaPanelView";

export type { FormulaPanelProps, LiveValue } from "./FormulaPanelView";

const FormulaPanelKatex = lazy(() =>
  import("./FormulaPanelKatex").then((mod) => ({
    default: mod.FormulaPanelKatex,
  })),
);

export function FormulaPanel(props: FormulaPanelProps) {
  return (
    <Suspense fallback={<FormulaPanelView {...props} />}>
      <FormulaPanelKatex {...props} />
    </Suspense>
  );
}
