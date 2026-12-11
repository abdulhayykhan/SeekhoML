import { motion, useReducedMotion } from "framer-motion";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode, Ref } from "react";

import { STEP_ACCENTS, type StepId } from "@/lib/design-tokens";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    | "onDrag"
    | "onDragStart"
    | "onDragEnd"
    | "onAnimationStart"
    | "onAnimationEnd"
    | "onAnimationIteration"
  > {
  variant?: ButtonVariant;
  accent?: StepId;
  children: ReactNode;
  /** Focus target for callers that manage focus, Step 6.4. */
  ref?: Ref<HTMLButtonElement>;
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
  disabled,
  ref,
  ...rest
}: ButtonProps) {
  const reduceMotion = useReducedMotion();
  const accentStyle: CSSProperties = {
    "--btn-accent": STEP_ACCENTS[accent].color,
    ...style,
  } as CSSProperties;

  return (
    <motion.button
      ref={ref}
      type="button"
      data-accent={accent}
      className={`lab-btn ${VARIANT_CLASS[variant]}`}
      style={accentStyle}
      disabled={disabled}
      whileHover={reduceMotion || disabled ? undefined : { y: -2 }}
      whileTap={reduceMotion || disabled ? undefined : { y: 1, scale: 0.98 }}
      transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
