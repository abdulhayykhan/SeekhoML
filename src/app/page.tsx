import { STEP_ACCENTS, STEP_ORDER } from "@/lib/design-tokens";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-foreground">
        SeekhoML
      </h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        Learn core machine learning by seeing it, playing with it, and training
        it yourself.
      </p>
      <div
        className="mt-8 flex items-center gap-2"
        aria-label="Five lab steps"
      >
        {STEP_ORDER.map((step) => (
          <span
            key={step}
            className="h-2 w-2 rounded-full"
            style={{ background: STEP_ACCENTS[step].color }}
          />
        ))}
      </div>
    </main>
  );
}
