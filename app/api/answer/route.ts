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

  const { data: link } = await admin
    .from("quiz_questions")
    .select("position")
    .eq("quiz_id", quizId)
    .eq("question_id", questionId)
    .maybeSingle();
  if (!link) {
    return NextResponse.json({ error: "That question isn't on this quiz." }, { status: 400 });
  }

  const { data: attempt, error: attemptError } = await admin
    .from("attempts")
    .upsert({ user_id: user.id, quiz_id: quizId }, { onConflict: "user_id,quiz_id" })
    .select("id")
    .single();
  if (attemptError || !attempt) {
    return NextResponse.json({ error: "Could not open your file." }, { status: 500 });
  }

  const { data: key } = await admin
    .from("question_answers").select("correct_answer").eq("question_id", questionId).single();
  const { data: question } = await admin
    .from("questions").select("explanation").eq("id", questionId).single();
  if (!key || !question) {
    return NextResponse.json({ error: "Question file is missing." }, { status: 500 });
  }

  const { data: existing } = await admin
    .from("attempt_answers")
    .select("correct, points")
    .eq("attempt_id", attempt.id)
    .eq("question_id", questionId)
    .maybeSingle();

  // Time taken, clamped to 0..30s. A missing value counts as "no time left".
  const t = Number.isFinite(timeMs)
    ? Math.max(0, Math.min(Math.round(timeMs), TIME_LIMIT_MS))
    : TIME_LIMIT_MS;

  let correct: boolean;
  let points: number;
  if (existing) {
    // Never regrade: return what was stored the first time
    correct = existing.correct;
    points = existing.points;
  } else {
    correct = answer.trim().toLowerCase() === key.correct_answer.trim().toLowerCase();
    points = correct
      ? POINTS_CORRECT + Math.round(SPEED_BONUS_MAX * (1 - t / TIME_LIMIT_MS))
      : 0;
    const { error: insertError } = await admin.from("attempt_answers").insert({
      attempt_id: attempt.id,
      question_id: questionId,
      answer,
      correct,
      time_ms: t,
      points,
    });
    if (insertError) {
      return NextResponse.json({ error: "Could not file your answer." }, { status: 500 });
    }
  }

  return NextResponse.json({
    correct,
    correctAnswer: key.correct_answer,
    explanation: question.explanation,
    points,
  });
}