"use client";
import PixelSprite from "@/components/ui/PixelSprite";
import { TROPHY } from "@/lib/sprites";
import { useQuizProgress } from "@/lib/quizProgress";

export default function ScorePanel() {
  const { points } = useQuizProgress();
  return (
    <section className="rounded-2xl border-[3px] border-ink bg-ink p-4 text-paper">
      <h2 className="mb-2 font-mono text-sm font-bold tracking-wide text-lime">SCORE</h2>
      <div className="flex items-center gap-3">
        <PixelSprite rows={TROPHY.rows} palette={TROPHY.palette} scale={4} />
        <span className="font-mono text-3xl font-bold">{points}</span>
      </div>
    </section>
  );
}