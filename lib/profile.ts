import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function getProfileByMemberId(memberId: string) {
  const admin = createAdminClient();

  const { data: profile } = await admin
    .from("profiles")
    .select("id, member_id, username, total_xp, joined_at")
    .eq("member_id", memberId)
    .maybeSingle();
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

  return {
    profile,
    stats: {
      quizzes: finished.length,
      correct,
      accuracy: answers.length ? Math.round((100 * correct) / answers.length) : 0,
      fastestMs,
    },
    recent: finished.slice(0, 5).map((a) => ({
      date: a.quizzes?.publish_date as string | undefined,
      score: a.score as number,
      xp: a.xp_awarded as number,
    })),
  };
}