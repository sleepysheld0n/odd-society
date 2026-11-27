"use client";
import { RANKS, rankForXp } from "@/lib/ranks";
import { useMember } from "@/lib/useMember";

export default function Tower() {
  const member = useMember();
  const level = rankForXp(member?.total_xp ?? 0).level;
  const floors = [...RANKS].reverse(); // top floor first

  return (
    <aside className="rounded-2xl border-[3px] border-ink bg-ink p-3 shadow-hard">
      <div className="mb-2 text-center font-pixel text-xs tracking-widest text-lime">THE TOWER</div>
      <ul className="flex flex-col gap-1.5">
        {floors.map((f) => {
          const locked = f.level > level;
          const here = f.level === level;
          return (
            <li key={f.level}>
              <button
                title={locked ? `Requires ${f.title} · ${f.xp} XP` : f.title}
                className={`flex w-full items-center justify-between rounded-md border-2 px-3 py-2 text-left
                  font-mono text-xs transition-transform
                  ${locked
                    ? "cursor-not-allowed border-mute bg-ink text-mute"
                    : "border-lime bg-paper text-ink hover:-translate-x-1"}
                  ${here ? "ring-2 ring-sun" : ""}`}
              >
                <span>{String(f.level).padStart(2, "0")} · {f.floor}</span>
                <span>{locked ? "🔒" : here ? "◀ YOU" : ""}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}