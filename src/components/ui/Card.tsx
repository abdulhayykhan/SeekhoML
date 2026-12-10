import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

export interface CardProps {
  title?: string;
  children: ReactNode;
}

export function Card({ title, children }: CardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      className="lab-card"
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduceMotion ? undefined : { y: -2 }}
    >
      {title ? <h2 className="lab-card-title">{title}</h2> : null}
      {children}
    </motion.section>
  );
}
