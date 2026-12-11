"use client";

/**
 * FormulaPanelKatex, audit fix pass group 6.
 *
 * The only module that imports KaTeX and its CSS. FormulaPanel loads
 * it with React.lazy, so the KaTeX JavaScript, CSS, and fonts are
 * fetched only when a Samjho panel first mounts, never on the home
 * page, the About page, or the other four lab steps. The typeset
 * HTML is memoized on the latex string, so live value updates do
 * not re-run renderToString.
 */

import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

import {
  FormulaPanelView,
  type FormulaPanelProps,
} from "./FormulaPanelView";

export function FormulaPanelKatex(props: FormulaPanelProps) {
  const { latex } = props;
  const rendered = useMemo<string | null>(() => {
    try {
      return katex.renderToString(latex, {
        throwOnError: true,
        displayMode: true,
      });
    } catch {
      return null;
    }
  }, [latex]);
  return <FormulaPanelView {...props} rendered={rendered} />;
}
