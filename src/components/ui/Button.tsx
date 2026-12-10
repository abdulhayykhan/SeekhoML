import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";

import { STEP_ACCENTS, type StepId } from "@/lib/design-tokens";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  accent?: StepId;
  children: ReactNode;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "lab-btn-primary",
  secondary: "lab-btn-secondary",
  ghost: "lab-btn-ghost",
};

export function Button({
  variant = "primary",
  accent = "dekho",
  children,
  style,
  ...rest
}: ButtonProps) {
  const accentStyle: CSSProperties = {
    "--btn-accent": STEP_ACCENTS[accent].color,
    ...style,
  } as CSSProperties;

  return (
    <button
      type="button"
      data-accent={accent}
      className={`lab-btn ${VARIANT_CLASS[variant]}`}
      style={accentStyle}
      {...rest}
    >
      {children}
    </button>
  );
}
