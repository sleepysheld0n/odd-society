import { todayIST } from "@/lib/dates";
import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const POINTS_CORRECT = 100;
const SPEED_BONUS_MAX = 50;
const TIME_LIMIT_MS = 30000;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const { quizId, questionId, answer, timeMs } = body ?? {};
  if (typeof quizId !== "string" || typeof questionId !== "string" || typeof answer !== "string") {
    return NextResponse.json({ error: "Malformed memo." }, { status: 400 });
  }

  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No employee record found." }, { status: 401 });
  }

  const admin = createAdminClient();

  // Four independent lookups, run at the same time
    const [link, attempt, key, question, quiz] = await Promise.all([
    admin.from("quiz_questions").select("position")
      .eq("quiz_id", quizId).eq("question_id", questionId).maybeSingle(),
    admin.from("attempts")
      .upsert({ user_id: user.id, quiz_id: quizId }, { onConflict: "user_id,quiz_id" })
      .select("id").single(),
    admin.from("question_answers").select("correct_answer")
      .eq("question_id", questionId).single(),
    admin.from("questions").select("explanation").eq("id", questionId).single(),
    admin.from("quizzes").select("publish_date").eq("id", quizId).maybeSingle(),
  ]);

  if (quiz.data?.publish_date !== todayIST()) {
    return NextResponse.json({ error: "That mission is closed." }, { status: 400 });
  }

  if (!link.data) {
    return NextResponse.json({ error: "That question isn't on this quiz." }, { status: 400 });
  }
  if (attempt.error || !attempt.data) {
    return NextResponse.json({ error: "Could not open your file." }, { status: 500 });
  }
  if (!key.data || !question.data) {
    return NextResponse.json({ error: "Question file is missing." }, { status: 500 });
  }

  const t = Number.isFinite(timeMs)
    ? Math.max(0, Math.min(Math.round(timeMs), TIME_LIMIT_MS))
    : TIME_LIMIT_MS;

  let correct = answer.trim().toLowerCase() === key.data.correct_answer.trim().toLowerCase();
  let points = correct
    ? POINTS_CORRECT + Math.round(SPEED_BONUS_MAX * (1 - t / TIME_LIMIT_MS))
    : 0;

  const { error: insertError } = await admin.from("attempt_answers").insert({
    attempt_id: attempt.data.id,
    question_id: questionId,
    answer,
    correct,
    time_ms: t,
    points,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      // Already answered: never regrade, return what was stored the first time
      const { data: existing } = await admin
        .from("attempt_answers")
        .select("correct, points")
        .eq("attempt_id", attempt.data.id)
        .eq("question_id", questionId)
        .single();
      if (!existing) {
        return NextResponse.json({ error: "Could not read your file." }, { status: 500 });
      }
      correct = existing.correct;
      points = existing.points;
    } else {
      return NextResponse.json({ error: "Could not file your answer." }, { status: 500 });
    }
  }

  return NextResponse.json({
    correct,
    correctAnswer: key.data.correct_answer,
    explanation: question.data.explanation,
    points,
  });
}