import type { ReactNode } from "react";

export interface CardProps {
  title?: string;
  children: ReactNode;
}

export function Card({ title, children }: CardProps) {
  return (
    <section className="lab-card">
      {title ? <h2 className="lab-card-title">{title}</h2> : null}
      {children}
    </section>
  );
}
