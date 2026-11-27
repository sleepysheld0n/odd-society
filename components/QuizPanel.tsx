"use client";
import { useEffect, useRef, useState } from "react";
import PixelPanel from "@/components/ui/PixelPanel";
import ChunkyButton from "@/components/ui/ChunkyButton";
import CountUp from "@/components/ui/CountUp";
import { createClient } from "@/lib/supabase/client";
import { refreshMember } from "@/lib/useMember";

const TIME_LIMIT_MS = 30000;

type Question = { id: string; prompt: string; options: string[] };
type Result = { correct: boolean; correctAnswer: string; explanation: string; points: number };
type Finish = {
  points: number; xp: number; correctCount: number; total: number; totalXp: number;
  rank: { level: number; title: string; floor: string }; promoted: boolean;
};

export default function QuizPanel() {
  const [quizId, setQuizId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [score, setScore] = useState(0);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [msLeft, setMsLeft] = useState(TIME_LIMIT_MS);
  const shownAt = useRef(0);

  // 1. Load the quiz
  useEffect(() => {
    createClient()
      .from("quizzes")
      .select("id, publish_date, quiz_questions(position, questions(id, prompt, options))")
      .order("publish_date", { ascending: false })
      .limit(1)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setError(error?.message ?? "No quiz found.");
          return;
        }
        const list = [...data.quiz_questions]
          .sort((a: { position: number }, b: { position: number }) => a.position - b.position)
          .map((qq: { questions: Question }) => qq.questions);
        setQuizId(data.id);
        setQuestions(list);
        shownAt.current = Date.now();
        setMsLeft(TIME_LIMIT_MS);
      });
  }, []);

  // 2. The countdown: recalculated from the clock, so it can't drift
  useEffect(() => {
    if (!questions || result || finish) return;
    const id = setInterval(() => {
      setMsLeft(Math.max(0, TIME_LIMIT_MS - (Date.now() - shownAt.current)));
    }, 200);
    return () => clearInterval(id);
  }, [questions, index, result, finish]);

  // 3. Time's up: lock in whatever is selected (or nothing)
  useEffect(() => {
    if (msLeft > 0 || !q || result || submitting || finish) return;
    void submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [msLeft]);

  const q = questions?.[index];
  const isLast = questions ? index === questions.length - 1 : false;

  async function submit() {
    if (!quizId || !q || submitting || result) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId,
          questionId: q.id,
          answer: picked === null ? "" : q.options[picked],
          timeMs: Date.now() - shownAt.current,
        }),
      });
      const data = await res.json().catch(() => null);
     if (!res.ok || !data) {
        setError(data?.error ?? "Memo rejected.");
        return;
      }
      setResult(data);
      setScore((s) => s + data.points);
    } finally {
      setSubmitting(false);
    }
  }

  async function finishQuiz() {
    if (!quizId) return;
    setFinishing(true);
    try {
      const res = await fetch("/api/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId }),
      });
      const data = await res.json().catch(() => null);
     if (!res.ok || !data) {
        setError(data?.error ?? "Memo rejected.");
        return;
      }
      setFinish(data);
      await refreshMember();
    } finally {
      setFinishing(false);
    }
  }

  function next() {
    setIndex(index + 1);
    setPicked(null);
    setResult(null);
    shownAt.current = Date.now();
    setMsLeft(TIME_LIMIT_MS);
  }

  function optionStyle(option: string, i: number) {
    if (!result) return picked === i ? "bg-lime" : "bg-paper";
    if (option === result.correctAnswer) return "bg-lime";
    if (i === picked) return "bg-reject text-paper animate-shake";
    return "bg-paper opacity-60";
  }

  // ---------- Screens ----------
  if (error) {
    return <PixelPanel><p className="font-mono text-sm text-reject">Filing error: {error}</p></PixelPanel>;
  }
  if (!questions || !q) {
    return <PixelPanel><p className="font-mono text-sm">Reticulating spreadsheets…</p></PixelPanel>;
  }

  if (finish) {
    return (
      <PixelPanel className="bg-white/40">
        <div className="mb-2 font-mono text-xs">MISSION 042 · COMPLETE</div>
        <h1 className="mb-5 text-3xl font-extrabold leading-tight">
          Performance review: {finish.correctCount}/{finish.total}
        </h1>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border-[3px] border-ink bg-paper p-3 shadow-hard-sm">
            <div className="font-mono text-xs text-mute">POINTS</div>
            <div className="font-pixel text-3xl"><CountUp to={finish.points} /></div>
          </div>
          <div className="rounded-xl border-[3px] border-ink bg-paper p-3 shadow-hard-sm">
            <div className="font-mono text-xs text-mute">XP EARNED</div>
            <div className="font-pixel text-3xl">+<CountUp to={finish.xp} /></div>
          </div>
          <div className="rounded-xl border-[3px] border-ink bg-paper p-3 shadow-hard-sm">
            <div className="font-mono text-xs text-mute">TOTAL XP</div>
            <div className="font-pixel text-3xl"><CountUp to={finish.totalXp} /></div>
          </div>
        </div>

        {finish.promoted && (
          <div className="mb-5 rounded-xl border-[3px] border-ink bg-sun p-4">
            <div className="inline-block -rotate-2 animate-stamp border-[3px] border-ink bg-lime px-3 py-1 font-pixel text-2xl tracking-widest [animation-delay:900ms]">
              PROMOTED
            </div>
            <p className="mt-3 font-bold">
              You are now {finish.rank.title}, Floor {finish.rank.level}: {finish.rank.floor}.
            </p>
          </div>
        )}

        <p className="font-mono text-xs text-mute">
          Your file has been stamped, filed and ignored with great care.
        </p>
      </PixelPanel>
    );
  }

  const seconds = Math.ceil(msLeft / 1000);
  const urgent = msLeft <= 10000 && !result;

  return (
    <PixelPanel className="bg-white/40">
      <div className="mb-4 flex items-center justify-between font-mono text-xs">
        <span>MISSION 042 · QUESTION {index + 1}/{questions.length}</span>
        <span
          className={`rounded-md border-2 border-ink px-2 py-0.5 ${
            urgent ? "animate-pulse bg-reject text-paper" : "bg-sun"
          }`}
        >
          ⏱ 0:{String(seconds).padStart(2, "0")}
        </span>
      </div>

      <h1 className="mb-5 text-2xl font-extrabold leading-tight lg:text-3xl">{q.prompt}</h1>

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        {q.options.map((o, i) => (
          <button
            key={o}
            disabled={result !== null}
            onClick={() => setPicked(i)}
            className={`rounded-xl border-[3px] border-ink p-3 text-left font-bold shadow-hard-sm transition-transform
              enabled:hover:-translate-y-0.5 ${optionStyle(o, i)}`}
          >
            <span className="mr-2 font-pixel">{"ABCD"[i]}</span>{o}
          </button>
        ))}
      </div>

      {result && (
        <div className="mb-5 rounded-xl border-[3px] border-ink bg-white/60 p-4">
          <div
            className={`inline-block -rotate-3 animate-stamp border-[3px] px-3 py-1 font-pixel text-xl tracking-widest
              ${result.correct ? "border-ink bg-lime text-ink" : "border-reject text-reject"}`}
          >
            {result.correct ? "CORRECT" : "REJECTED"}
          </div>
          <p className="mt-3 text-sm font-semibold">{result.explanation}</p>
          <p className="mt-1 font-mono text-xs text-mute">
            +{result.points} pts
            {result.correct && result.points > 100 ? ` (incl. +${result.points - 100} speed)` : ""}
            {" "}· session total {score}
          </p>
        </div>
      )}

      {!result ? (
        <ChunkyButton disabled={picked === null || submitting} onClick={submit}>
          {submitting ? "FILING…" : "SUBMIT"}
        </ChunkyButton>
      ) : isLast ? (
        <ChunkyButton disabled={finishing} onClick={finishQuiz}>
          {finishing ? "TALLYING…" : "SEE RESULTS"}
        </ChunkyButton>
      ) : (
        <ChunkyButton onClick={next}>NEXT →</ChunkyButton>
      )}
    </PixelPanel>
  );
}