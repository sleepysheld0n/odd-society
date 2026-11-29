"use client";
import PixelSprite from "@/components/ui/PixelSprite";
import { INTERN } from "@/lib/sprites";
import { RANKS, rankForXp } from "@/lib/ranks";
import { useMember } from "@/lib/useMember";

export default function CurrentFloor() {
  const member = useMember();
  const xp = member?.total_xp ?? 0;
  const rank = rankForXp(xp);
  const next = RANKS[rank.level]; // 0-based array, so this is the NEXT rank

  return (
    <section className="flex items-center gap-4 rounded-2xl border-[3px] border-ink bg-ink p-4 text-paper">
      <div className="shrink-0 rounded-lg bg-sun p-1">
        <PixelSprite rows={INTERN.rows} palette={INTERN.palette} scale={5} />
      </div>
      <div>
        <div className="font-mono text-[11px] tracking-wide">CURRENT FLOOR</div>
        <div className="font-pixel text-2xl leading-tight text-lime">{rank.title}</div>
        <div className="font-mono text-[11px] text-paper/70">
          {next ? `${xp} / ${next.xp} XP to ${next.title}` : "Maximum seniority."}
        </div>
      </div>
    </section>
  );
}