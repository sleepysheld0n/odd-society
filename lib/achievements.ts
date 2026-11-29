import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { rankForXp } from "@/lib/ranks";

type Ctx = {
  userId: string;
  correctCount: number;
  total: number;
  totalXp: number;
  answers: { correct: boolean; time_ms: number | null }[];
};
type Full = Ctx & { quizzesFinished: number; level: number };

const correctWithin = (c: Full, test: (ms: number) => boolean) =>
  c.answers.some((a) => a.correct && a.time_ms !== null && test(a.time_ms));

// achievement key -> "did this finish earn it?"
const RULES: Record<string, (c: Full) => boolean> = {
  "first-day": (c) => c.quizzesFinished >= 1,
  "perfect-employee": (c) => c.correctCount === c.total,
  "quick-thinker": (c) => correctWithin(c, (ms) => ms < 3000),
  "knowledge-machine": (c) => c.quizzesFinished >= 10,
  "first-promotion": (c) => c.level >= 2,
  "corporate-climber": (c) => c.level >= 5,
  "executive-material": (c) => c.level >= 7,
  "certified-know-it-all": (c) => c.totalXp >= 1000,
  "professional-overthinker": (c) => correctWithin(c, (ms) => ms > 25000),
  "lucky-guess": (c) => correctWithin(c, (ms) => ms < 1000),
  "questionable-intelligence": (c) => c.correctCount <= 1,
  "the-final-floor": (c) => c.level >= 10,
};

// Returns ONLY the achievements unlocked just now
export async function awardAchievements(ctx: Ctx) {
  const admin = createAdminClient();

  const { count } = await admin
    .from("attempts")
    .select("*", { count: "exact", head: true })
    .eq("user_id", ctx.userId)
    .not("finished_at", "is", null);

  const full: Full = {
    ...ctx,
    quizzesFinished: count ?? 0,
    level: rankForXp(ctx.totalXp).level,
  };

  const earned = Object.entries(RULES)
    .filter(([, rule]) => rule(full))
    .map(([key]) => key);
  if (!earned.length) return [];

  const { data: have } = await admin
    .from("user_achievements")
    .select("achievement_key")
    .eq("user_id", ctx.userId);
  const owned = new Set((have ?? []).map((r) => r.achievement_key));
  const fresh = earned.filter((key) => !owned.has(key));
  if (!fresh.length) return [];

  const { error } = await admin.from("user_achievements").upsert(
    fresh.map((key) => ({ user_id: ctx.userId, achievement_key: key })),
    { onConflict: "user_id,achievement_key", ignoreDuplicates: true }
  );
  if (error) {
    console.error("Could not file achievements:", error.message);
    return [];
  }

  const { data: defs } = await admin
    .from("achievements")
    .select("key, name, description, icon")
    .in("key", fresh);
  return defs ?? [];
}