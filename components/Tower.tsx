"use client";
import { RANKS, rankForXp } from "@/lib/ranks";
import { useMember } from "@/lib/useMember";
import { useQuizProgress } from "@/lib/quizProgress";

const ROW = 44; // px: must match h-11 below
const GAP = 6;  // px: must match gap-1.5 below

export default function Tower() {
  const member = useMember();
  const progress = useQuizProgress();
  const level = rankForXp(member?.total_xp ?? 0).level;
  const floors = [...RANKS].reverse(); // top floor first

  // How far up toward the next floor the car has climbed (0 to 1)
  const rise = level < RANKS.length && progress.total > 0 ? progress.correct / progress.total : 0;
  const carTop = (RANKS.length - level - rise) * (ROW + GAP);

  return (
    <aside className="rounded-2xl border-[3px] border-ink bg-ink p-3 shadow-hard">
      <div className="mb-2 text-center font-pixel text-xs tracking-widest text-lime">THE TOWER</div>

      <div className="relative pr-8">
        <ul className="flex flex-col gap-1.5">
          {floors.map((f) => {
            const locked = f.level > level;
            const here = f.level === level;
            return (
              <li key={f.level} className="h-11">
                <button
                  title={locked ? `Requires ${f.title} · ${f.xp} XP` : f.title}
                  className={`flex h-full w-full items-center justify-between rounded-md border-2 px-3 text-left
                    font-mono text-xs transition-transform
                    ${locked
                      ? "cursor-not-allowed border-mute bg-ink text-mute"
                      : "border-lime bg-paper text-ink hover:-translate-x-1"}
                    ${here ? "ring-2 ring-sun" : ""}`}
                >
                  <span className="truncate">{String(f.level).padStart(2, "0")} · {f.floor}</span>
                  <span className="shrink-0">{locked ? "🔒" : here ? "◀ YOU" : ""}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* The elevator shaft */}
        <div className="absolute inset-y-0 right-0 w-6 border-x-2 border-dashed border-mute">
          <div
            className="absolute inset-x-0 transition-[top] duration-700 ease-in-out"
            style={{ top: carTop, height: ROW }}
          >
            {/* key={answered} restarts the shake animation on every wrong answer */}
            <div
              key={progress.answered}
              className={`mx-auto mt-1 h-9 w-4 border-2 border-lime bg-lime ${
                progress.lastWrong ? "animate-shake" : ""
              }`}
            >
              <div className="m-0.5 h-2 bg-ink" />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}