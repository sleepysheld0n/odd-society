import { Suspense } from "react";
import { notFound } from "next/navigation";
import PixelPanel from "@/components/ui/PixelPanel";
import { getProfileByMemberId } from "@/lib/profile";
import { RANKS, rankForXp } from "@/lib/ranks";

async function Badge({ params }: { params: Promise<{ memberId: string }> }) {
  const { memberId } = await params;
  const data = await getProfileByMemberId(decodeURIComponent(memberId).toUpperCase());
  if (!data) notFound();

  const { profile: p, stats, recent, achievements } = data;
  const rank = rankForXp(p.total_xp);
  const next = RANKS[rank.level]; // 0-based array, so this is the NEXT rank
  const pct = next ? Math.min(1, (p.total_xp - rank.xp) / (next.xp - rank.xp)) : 1;
  const filled = Math.round(pct * 12);
  const joined = new Date(p.joined_at).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
  });

  const tiles = [
    ["QUIZZES FILED", stats.quizzes],
    ["CORRECT ANSWERS", stats.correct],
    ["ACCURACY", `${stats.accuracy}%`],
    ["FASTEST CORRECT", stats.fastestMs !== null ? `${(stats.fastestMs / 1000).toFixed(1)}s` : "—"],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      {/* The ID badge */}
      <div className="h-fit -rotate-1 overflow-hidden rounded-2xl border-[3px] border-ink bg-paper shadow-hard">
        <div className="bg-ink px-4 py-2 text-center font-pixel text-xs tracking-widest text-lime">
          ODD SOCIETY® · EMPLOYEE ID
        </div>
        <div className="flex flex-col items-center gap-3 p-5">
          <div className="grid h-24 w-24 place-items-center border-[3px] border-ink bg-lime font-pixel text-5xl">
            {p.username.charAt(0).toUpperCase()}
          </div>
          <div className="font-pixel text-2xl">{p.username}</div>
          <div className="text-center">
            <div className="font-bold">{rank.title}</div>
            <div className="font-mono text-xs text-mute">Floor {rank.level} · {rank.floor}</div>
          </div>
          <span className="rounded-md border-2 border-ink bg-sun px-2 py-1 font-mono text-xs">
            {p.member_id}
          </span>

          <div className="w-full">
            <div className="flex gap-1">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className={`h-3 flex-1 border-2 border-ink ${i < filled ? "bg-lime" : "bg-paper"}`} />
              ))}
            </div>
            <div className="mt-1 text-center font-mono text-xs">
              {next ? `${p.total_xp} / ${next.xp} XP → ${next.title}` : `${p.total_xp} XP · maximum seniority`}
            </div>
          </div>

          {/* decorative barcode, derived from the Member ID */}
          <div className="flex h-8 items-stretch gap-[2px]">
            {Array.from(p.member_id).flatMap((c, i) => [
              <div key={`a${i}`} className="bg-ink" style={{ width: (c.charCodeAt(0) % 3) + 1 }} />,
              <div key={`b${i}`} style={{ width: ((c.charCodeAt(0) >> 2) % 2) + 1 }} />,
            ])}
          </div>
          <div className="font-mono text-xs text-mute">On file since {joined}</div>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map(([label, value]) => (
            <div key={label} className="rounded-xl border-[3px] border-ink bg-paper p-3 shadow-hard-sm">
              <div className="font-mono text-[10px] text-mute">{label}</div>
              <div className="font-pixel text-2xl">{value}</div>
            </div>
          ))}
        </div>

        <PixelPanel title="Recent filings">
          {recent.length === 0 ? (
            <p className="font-mono text-sm text-mute">Nothing on file yet. The cabinet is empty and slightly ominous.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {recent.map((r, i) => (
                <li key={i} className="flex items-center justify-between rounded-md border-2 border-ink bg-white/40 px-3 py-2 font-mono text-xs">
                  <span>{r.date ?? "—"}</span>
                  <span>{r.score} pts</span>
                  <span className="font-bold">+{r.xp} XP</span>
                </li>
              ))}
            </ul>
          )}
        </PixelPanel>

                <PixelPanel
          title={`Achievements · ${achievements.filter((a) => a.unlockedAt).length}/${achievements.length}`}
        >
          <ul className="grid gap-3 sm:grid-cols-2">
            {achievements.map((a) => (
              <li
                key={a.key}
                className={`flex gap-3 rounded-xl border-[3px] border-ink p-3 ${
                  a.unlockedAt ? "bg-sun shadow-hard-sm" : "bg-paper opacity-60 grayscale"
                }`}
              >
                <div className="grid h-12 w-12 shrink-0 place-items-center border-2 border-ink bg-paper text-2xl">
                  {a.icon}
                </div>
                <div>
                  <div className="font-pixel">{a.name}</div>
                  <div className="text-xs">{a.description}</div>
                  {a.unlockedAt && (
                    <div className="mt-1 font-mono text-[10px] text-mute">
                      Unlocked{" "}
                      {new Date(a.unlockedAt).toLocaleDateString("en-GB", {
                        day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
                      })}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </PixelPanel>
      </div>
    </div>
  );
}

export default function MemberPage({ params }: { params: Promise<{ memberId: string }> }) {
  return (
    <Suspense
      fallback={
        <PixelPanel>
          <p className="font-mono text-sm">Pulling the file from the cabinet…</p>
        </PixelPanel>
      }
    >
      <Badge params={params} />
    </Suspense>
  );
}