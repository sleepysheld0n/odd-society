import PixelPanel from "@/components/ui/PixelPanel";
import { RANKS, DEMO_USER } from "@/lib/ranks";

export default function ProgressPanel() {
  const current = RANKS[DEMO_USER.level - 1];
  const next = RANKS[DEMO_USER.level];
  const pct = (DEMO_USER.xp - current.xp) / (next.xp - current.xp);
  const SEGMENTS = 12;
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
        {DEMO_USER.xp} / {next.xp} XP → {next.title}
      </div>
    </PixelPanel>
  );
}