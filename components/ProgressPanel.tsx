"use client";
import { useQuizProgress } from "@/lib/quizProgress";

export default function ProgressPanel() {
  const { answered, total } = useQuizProgress();
  const pct = total ? Math.min(100, (answered / total) * 100) : 0;
  return (
    <section className="rounded-2xl border-[3px] border-ink bg-ink p-4 text-paper">
      <h2 className="mb-3 font-mono text-sm font-bold tracking-wide text-lime">YOUR PROGRESS</h2>
      <div className="h-3 overflow-hidden rounded-full bg-paper/20">
        <div
          className="h-full rounded-full bg-lime transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-2 font-mono text-sm">{answered} / {total}</div>
    </section>
  );
}