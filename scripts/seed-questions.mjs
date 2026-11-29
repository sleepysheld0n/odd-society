import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "node:fs";

const PER_QUIZ = 7;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false } }
);

const todayIST = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

function addDays(isoDate, n) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function fail(message, error) {
  console.error(`✖ ${message}`, error ?? "");
  process.exit(1);
}

// 1. Read and sanity-check the bank
// Every .json file in /content is part of the bank
const files = readdirSync("content").filter((f) => f.endsWith(".json")).sort();
const bank = files.flatMap((f) => JSON.parse(readFileSync(`content/${f}`, "utf8")));

const seen = new Set();
for (const q of bank) {
  if (seen.has(q.slug)) fail(`Duplicate slug: ${q.slug}`);
  seen.add(q.slug);
}
for (const q of bank) {
  const ok =
    q.slug && q.prompt && q.explanation &&
    Array.isArray(q.options) && q.options.length >= 2 &&
    q.options.includes(q.answer);
  if (!ok) fail(`Bad question entry: ${q.slug ?? q.prompt ?? "(no slug)"}`);
}

// 2. Save the questions (re-running is safe: slugs are matched, not duplicated)
const { data: saved, error: qErr } = await supabase
  .from("questions")
  .upsert(
    bank.map((q) => ({
      slug: q.slug,
      type: "multiple_choice",
      prompt: q.prompt,
      options: q.options,
      explanation: q.explanation,
      difficulty: q.difficulty ?? 1,
      status: "approved",
    })),
    { onConflict: "slug" }
  )
  .select("id, slug");
if (qErr) fail("Could not save questions.", qErr);

const idBySlug = Object.fromEntries(saved.map((r) => [r.slug, r.id]));

// 3. Save the hidden answer key
const { error: aErr } = await supabase
  .from("question_answers")
  .upsert(
    bank.map((q) => ({ question_id: idBySlug[q.slug], correct_answer: q.answer })),
    { onConflict: "question_id" }
  );
if (aErr) fail("Could not save answers.", aErr);

// 4. Which questions are not on any quiz yet?
const { data: used, error: uErr } = await supabase.from("quiz_questions").select("question_id");
if (uErr) fail("Could not read the schedule.", uErr);
const usedIds = new Set(used.map((r) => r.question_id));
const unscheduled = bank.map((q) => idBySlug[q.slug]).filter((id) => !usedIds.has(id));

// 5. First free date: the day after the latest quiz, but never in the past
const { data: latest } = await supabase
  .from("quizzes")
  .select("publish_date")
  .order("publish_date", { ascending: false })
  .limit(1)
  .maybeSingle();

let date = latest ? addDays(latest.publish_date, 1) : todayIST();
if (date < todayIST()) date = todayIST();

// 6. Append new quizzes. Nothing is ever deleted or rescheduled.
const created = [];
for (let i = 0; i + PER_QUIZ <= unscheduled.length; i += PER_QUIZ) {
  const { data: quiz, error: zErr } = await supabase
    .from("quizzes")
    .insert({ publish_date: date, kind: "daily" })
    .select("id")
    .single();
  if (zErr) fail(`Could not create the quiz for ${date}.`, zErr);

  const rows = unscheduled
    .slice(i, i + PER_QUIZ)
    .map((question_id, k) => ({ quiz_id: quiz.id, question_id, position: k + 1 }));
  const { error: lErr } = await supabase.from("quiz_questions").insert(rows);
  if (lErr) fail(`Could not fill the quiz for ${date}.`, lErr);

  created.push(date);
  date = addDays(date, 1);
}

console.log(`✔ ${bank.length} questions saved.`);
console.log(
  created.length
    ? `✔ Scheduled ${created.length} new quiz(zes): ${created.join(", ")}`
    : "• No new quizzes (need 7 unscheduled questions per quiz)."
);
const leftover = unscheduled.length % PER_QUIZ;
if (leftover) console.log(`• ${leftover} question(s) waiting for enough company.`);