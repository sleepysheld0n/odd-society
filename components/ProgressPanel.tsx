"use client";
import PixelPanel from "@/components/ui/PixelPanel";
import { RANKS, rankForXp } from "@/lib/ranks";
import { useMember } from "@/lib/useMember";

export default function ProgressPanel() {
  const member = useMember();
  const xp = member?.total_xp ?? 0;
  const current = rankForXp(xp);
  const next = RANKS[current.level]; // the array is 0-based, so this is the NEXT rank
  const SEGMENTS = 12;
  const pct = next ? (xp - current.xp) / (next.xp - current.xp) : 1;
  const filled = Math.round(pct * SEGMENTS);

  return (
    <PixelPanel title="Employee status">
      <div className="font-pixel text-xl">{current.title}</div>
      <div className="mb-3 font-mono text-xs text-mute">Floor {current.level} · {current.floor}</div>
      <div className="flex gap-1">
        {Array.from({ length: SEGMENTS }).map((_, i) => (
          <div key={i} className={`h-4 flex-1 border-2 border-ink ${i < filled ? "bg-lime" : "bg-paper"}`} />
        ))}
      </div>
      <div className="mt-2 font-mono text-xs">
        {next ? `${xp} / ${next.xp} XP → ${next.title}` : `${xp} XP · maximum seniority`}
      </div>
    </PixelPanel>
  );
}