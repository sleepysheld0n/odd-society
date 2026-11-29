"use client";
import { useEffect, useRef, useState } from "react";
import PixelPanel from "@/components/ui/MissionFrame";
import ChunkyButton from "@/components/ui/ChunkyButton";
import CountUp from "@/components/ui/CountUp";
import { createClient } from "@/lib/supabase/client";
import { ensureMember, refreshMember } from "@/lib/useMember";
import { rankForXp } from "@/lib/ranks";
import { recordAnswer, resetQuizProgress, settleElevator } from "@/lib/quizProgress";
import PixelSprite from "@/components/ui/PixelSprite";
import { DUCK } from "@/lib/sprites";
import NextMission from "@/components/NextMission";
import { todayIST } from "@/lib/dates";

const TIME_LIMIT_MS = 30000;

type Question = { id: string; prompt: string; options: string[] };
type Result = { correct: boolean; correctAnswer: string; explanation: string; points: number };
type Finish = {
  points: number; xp: number; correctCount: number; total: number; totalXp: number;
  rank: { level: number; title: string; floor: string }; promoted: boolean;
  achievements: { key: string; name: string; description: string; icon: string }[];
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
  const [pendingFinish, setPendingFinish] = useState(false);
  const [msLeft, setMsLeft] = useState(TIME_LIMIT_MS);
  const [closed, setClosed] = useState(false);
  const shownAt = useRef(0);

  // 1. Load the quiz, then restore the member's progress on it (if any)
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
         const { data, error } = await supabase
        .from("quizzes")
        .select("id, publish_date, quiz_questions(position, questions(id, prompt, options))")
        .eq("publish_date", todayIST())
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        setError(error.message);
        return;
      }
    
      if (!data) {
        setClosed(true);
        return;
      }

        const list: Question[] = [...data.quiz_questions]
        .sort((a, b) => a.position - b.position)
        .map((qq) => {
          // Supabase types this join as a list, but it's a single row at runtime
          const joined = qq.questions as unknown as Question | Question[];
          return Array.isArray(joined) ? joined[0] : joined;
        });

      // Has this member already started or finished this quiz?
      const member = await ensureMember();
      if (cancelled) return;

            if (member) {
        const { data: attempt } = await supabase
          .from("attempts")
          .select("id, score, xp_awarded, finished_at")
          .eq("user_id", member.id)
          .eq("quiz_id", data.id)
          .maybeSingle();

        if (attempt) {
          const { data: answers } = await supabase
            .from("attempt_answers")
            .select("question_id, correct, points")
            .eq("attempt_id", attempt.id);
          const rows = answers ?? [];
          if (cancelled) return;

          // Rebuild the elevator, progress bar and score from the saved answers
          resetQuizProgress();
          rows.forEach((r) => recordAnswer(r.correct, list.length, r.points));
          setScore(rows.reduce((sum, r) => sum + r.points, 0));

          if (attempt.finished_at) {
            settleElevator();
            const rank = rankForXp(member.total_xp);
            setFinish({
              points: attempt.score,
              xp: attempt.xp_awarded,
              correctCount: rows.filter((r) => r.correct).length,
              total: list.length,
              totalXp: member.total_xp,
              rank: { level: rank.level, title: rank.title, floor: rank.floor },
              promoted: false,
              achievements: [],
            });
          } else if (rows.length > 0) {
            const answeredIds = new Set(rows.map((r) => r.question_id));
            const nextIndex = list.findIndex((item) => !answeredIds.has(item.id));
            if (nextIndex === -1) setPendingFinish(true);
            else setIndex(nextIndex);
          }
        }
      }

      setQuizId(data.id);
      setQuestions(list);
      shownAt.current = Date.now();
      setMsLeft(TIME_LIMIT_MS);
    }

    load();
    return () => { cancelled = true; };
  }, []);

  // 2. The countdown: recalculated from the clock, so it can't drift
  useEffect(() => {
    if (!questions || result || finish || pendingFinish) return;
    const id = setInterval(() => {
      setMsLeft(Math.max(0, TIME_LIMIT_MS - (Date.now() - shownAt.current)));
    }, 200);
    return () => clearInterval(id);
  }, [questions, index, result, finish, pendingFinish]);

  // 3. Time's up: lock in whatever is selected (or nothing)
  useEffect(() => {
    if (msLeft > 0 || !q || result || submitting || finish || pendingFinish) return;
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
      recordAnswer(data.correct, questions?.length ?? 7, data.points);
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
      if (data.promoted) settleElevator(); // the car now sits at your new floor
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
    if (closed) {
    return (
      <PixelPanel className="bg-white/40">
        <div className="mb-2 font-mono text-xs">OFFICE NOTICE</div>
        <h1 className="mb-3 text-2xl font-extrabold leading-tight">
          No mission has been filed for today.
        </h1>
        <p className="font-mono text-xs text-mute">
          Management is aware. Management is, as always, thinking about it.
        </p>
      </PixelPanel>
    );
  }
  if (!questions || !q) {
    return <PixelPanel><p className="font-mono text-sm">Reticulating spreadsheets…</p></PixelPanel>;
  }

    if (finish) {
    return (
      <PixelPanel className="bg-white/40">
        <div className="mb-2 font-mono text-xs">REVIEW COMPLETE</div>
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

        {finish.achievements.length > 0 && (
          <div className="mb-5">
            <div className="mb-2 font-pixel text-xs tracking-widest text-mute">NEW ACHIEVEMENTS</div>
            <div className="grid gap-3 sm:grid-cols-2">
              {finish.achievements.map((a, i) => (
                <div
                  key={a.key}
                  className="flex animate-stamp gap-3 rounded-xl border-[3px] border-ink bg-sun p-3 shadow-hard-sm"
                  style={{ animationDelay: `${1400 + i * 350}ms` }}
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center border-2 border-ink bg-paper text-2xl">
                    {a.icon}
                  </div>
                  <div>
                    <div className="font-pixel">{a.name}</div>
                    <div className="text-xs">{a.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="font-mono text-xs text-mute">
          Your file has been stamped, filed and ignored with great care.
        </p>
        <p className="mt-2 font-mono text-xs">
          Next mission files in <NextMission /> (midnight IST).
        </p>
      </PixelPanel>
    );
  }

  if (pendingFinish) {
    return (
      <PixelPanel className="bg-white/40">
        <div className="mb-2 font-mono text-xs">AWAITING REVIEW</div>
        <h1 className="mb-5 text-2xl font-extrabold leading-tight">
          All {questions.length} answers are on file.
        </h1>
        <ChunkyButton disabled={finishing} onClick={finishQuiz}>
          {finishing ? "TALLYING…" : "SEE RESULTS"}
        </ChunkyButton>
      </PixelPanel>
    );
  }

  const seconds = Math.ceil(msLeft / 1000);
  const urgent = msLeft <= 10000 && !result;
  const clock = `00:${String(seconds).padStart(2, "0")}`;

  return (
    <div className="overflow-hidden rounded-3xl border-[3px] border-ink bg-paper shadow-hard">
      <div className="flex items-center justify-between bg-ink px-5 py-3 font-mono">
        <span className="text-lg font-bold tracking-wide text-lime sm:text-xl">MISSION #042</span>
        <span
          className={`flex items-center gap-2 text-lg font-bold sm:text-xl ${
            urgent ? "animate-pulse text-reject" : "text-paper"
          }`}
        >
          <ClockIcon />
          {clock}
        </span>
      </div>

      <div className="px-5 pb-6 pt-4 sm:px-8">
        <div className="mb-2 text-center font-mono text-xs text-mute">
          QUESTION {index + 1} OF {questions.length}
        </div>
        <div className="mb-3 flex justify-center">
          <PixelSprite rows={DUCK.rows} palette={DUCK.palette} scale={5} />
        </div>
        <h1 className="mx-auto mb-6 max-w-xl text-center font-mono text-xl font-medium leading-snug sm:text-2xl lg:text-3xl">
          {q.prompt}
        </h1>

        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          {q.options.map((o, i) => (
            <button
              key={o}
              disabled={result !== null}
              onClick={() => setPicked(i)}
              className={`rounded-xl border-2 border-ink px-4 py-4 text-center font-mono text-sm font-medium
                transition-transform enabled:hover:-translate-y-0.5 sm:text-base ${optionStyle(o, i)}`}
            >
              {o}
            </button>
          ))}
        </div>

        {result && (
          <div className="mb-5 rounded-xl border-2 border-ink bg-white/60 p-4">
            <div
              className={`inline-block -rotate-3 animate-stamp border-[3px] px-3 py-1 font-pixel text-xl tracking-widest
                ${result.correct ? "border-ink bg-lime text-ink" : "border-reject text-reject"}`}
            >
              {result.correct ? "CORRECT" : "REJECTED"}
            </div>
            <p className="mt-3 font-mono text-sm">{result.explanation}</p>
            <p className="mt-1 font-mono text-xs text-mute">
              +{result.points} pts
              {result.correct && result.points > 100 ? ` (incl. +${result.points - 100} speed)` : ""}
            </p>
          </div>
        )}

        <div className="flex justify-center">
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
        </div>
      </div>
    </div>
  );
}

function ClockIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l3 2M9 2h6" />
    </svg>
  );
}