import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rankForXp } from "@/lib/ranks";
import { todayIST } from "@/lib/dates";
import { awardAchievements } from "@/lib/achievements";

const PERFECT_BONUS = 100;
const COMPLETION_XP = 20;

export async function POST(request: Request) {
  try {
    return await finish(request);
  } catch (e) {
    console.error("finish route crashed:", e);
    return NextResponse.json(
      { error: "The records department had a problem. Try again." },
      { status: 500 }
    );
  }
}

async function finish(request: Request) {
  const body = await request.json().catch(() => null);
  const quizId = body?.quizId;
  if (typeof quizId !== "string") {
    return NextResponse.json({ error: "Malformed memo." }, { status: 400 });
  }

  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No employee record found." }, { status: 401 });
  }
  const userId = user.id;
  const admin = createAdminClient();

  // Only today's quiz can pay out
  const { data: quiz } = await admin
    .from("quizzes").select("publish_date").eq("id", quizId).maybeSingle();
  if (quiz?.publish_date !== todayIST()) {
    return NextResponse.json({ error: "That mission is closed." }, { status: 400 });
  }

  // The XP ledger's sum is the member's true total
  async function totalXp() {
    const { data } = await admin.from("xp_events").select("amount").eq("user_id", userId);
    return (data ?? []).reduce((sum, e) => sum + e.amount, 0);
  }

  const { data: attempt } = await admin
    .from("attempts")
    .select("id, score, xp_awarded, finished_at")
    .eq("user_id", userId)
    .eq("quiz_id", quizId)
    .maybeSingle();
  if (!attempt) {
    return NextResponse.json({ error: "No file found for this quiz." }, { status: 400 });
  }

  const { count: total } = await admin
    .from("quiz_questions")
    .select("*", { count: "exact", head: true })
    .eq("quiz_id", quizId);

  const { data: answers } = await admin
    .from("attempt_answers")
    .select("correct, points, time_ms")
    .eq("attempt_id", attempt.id);

  const answered = answers?.length ?? 0;
  const correctCount = answers?.filter((a) => a.correct).length ?? 0;
  if (!total || answered < total) {
    return NextResponse.json({ error: "Unanswered questions remain." }, { status: 400 });
  }

  // Already finished? Never pay out twice: return the stored result.
  if (attempt.finished_at) {
    const xpNow = await totalXp();
    const rank = rankForXp(xpNow);
    return NextResponse.json({
      points: attempt.score, xp: attempt.xp_awarded, correctCount, total,
      totalXp: xpNow,
      rank: { level: rank.level, title: rank.title, floor: rank.floor },
      promoted: false,
      achievements: [],
    });
  }

  const answerPoints = (answers ?? []).reduce((sum, a) => sum + (a.points ?? 0), 0);
  const points = answerPoints + (correctCount === total ? PERFECT_BONUS : 0);
  const xp = Math.round(points / 5) + COMPLETION_XP;

  // Claim the finish: only one request can flip finished_at from null
  const { data: claimed } = await admin
    .from("attempts")
    .update({ score: points, xp_awarded: xp, finished_at: new Date().toISOString() })
    .eq("id", attempt.id)
    .is("finished_at", null)
    .select("id");
  const firstTime = (claimed?.length ?? 0) > 0;

  if (firstTime) {
    await admin.from("xp_events").insert({
      user_id: userId, amount: xp, source: "quiz", source_id: attempt.id,
    });
  }

  const newTotal = await totalXp();
  await admin.from("profiles").update({ total_xp: newTotal }).eq("id", userId);

  const after = rankForXp(newTotal);
  const before = rankForXp(newTotal - (firstTime ? xp : 0));

  // Only the finish that actually paid out XP can award badges
  const achievements = firstTime
    ? await awardAchievements({
        userId,
        correctCount,
        total,
        totalXp: newTotal,
        answers: answers ?? [],
      })
    : [];

  return NextResponse.json({
    points, xp, correctCount, total, totalXp: newTotal,
    rank: { level: after.level, title: after.title, floor: after.floor },
    promoted: firstTime && after.level > before.level,
    achievements,
  });
}
  