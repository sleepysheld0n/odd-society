import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function getProfileByMemberId(memberId: string) {
  const admin = createAdminClient();

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id, member_id, username, total_xp, joined_at")
    .eq("member_id", memberId)
    .maybeSingle();
  if (profileError) throw new Error(`Profile lookup failed: ${profileError.message}`);
  if (!profile) return null;

  // Every finished quiz, newest first (with the quiz's date)
  const { data: attempts } = await admin
    .from("attempts")
    .select("id, score, xp_awarded, finished_at, quizzes(publish_date)")
    .eq("user_id", profile.id)
    .not("finished_at", "is", null)
    .order("finished_at", { ascending: false });
  const finished = attempts ?? [];

  // Every answer from those quizzes
  const ids = finished.map((a) => a.id);
  const answers = ids.length
    ? (await admin.from("attempt_answers").select("correct, time_ms").in("attempt_id", ids)).data ?? []
    : [];

  const correct = answers.filter((a) => a.correct).length;
  let fastestMs: number | null = null;
  for (const a of answers) {
    if (a.correct && a.time_ms != null && (fastestMs === null || a.time_ms < fastestMs)) {
      fastestMs = a.time_ms;
    }
  }

  // Achievements: unlocked ones in full, locked hidden ones blanked out HERE on the server
  const [{ data: defs }, { data: unlocked }] = await Promise.all([
    admin
      .from("achievements")
      .select("key, name, description, icon, is_hidden")
      .order("sort"),
    admin
      .from("user_achievements")
      .select("achievement_key, unlocked_at")
      .eq("user_id", profile.id),
  ]);
  const unlockedAt = new Map(
    (unlocked ?? []).map((u) => [u.achievement_key, u.unlocked_at as string])
  );
  const achievements = (defs ?? []).map((d) => {
    const at = unlockedAt.get(d.key) ?? null;
    const secret = d.is_hidden && !at;
    return {
      key: d.key as string,
      name: secret ? "???" : (d.name as string),
      description: secret ? "Hidden. Keep exploring." : (d.description as string),
      icon: secret ? "❔" : (d.icon as string),
      unlockedAt: at,
    };
  });

  return {
    profile,
    stats: {
      quizzes: finished.length,
      correct,
      accuracy: answers.length ? Math.round((100 * correct) / answers.length) : 0,
      fastestMs,
    },
     recent: finished.slice(0, 5).map((a) => {
      // Same join quirk: a single row at runtime, typed as a list
      const joined = a.quizzes as unknown as
        | { publish_date: string }
        | { publish_date: string }[]
        | null;
      const quiz = Array.isArray(joined) ? joined[0] : joined;
      return {
        date: quiz?.publish_date,
        score: a.score as number,
        xp: a.xp_awarded as number,
      };
    }),
    achievements,
  };
}