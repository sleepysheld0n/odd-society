"use client";
import { useState } from "react";
import PixelPanel from "@/components/ui/PixelPanel";
import ChunkyButton from "@/components/ui/ChunkyButton";

const DEMO = {
  prompt: "Which of these is a real, legally recognised unit of measurement?",
  options: ["The smoot", "The barleycorn", "The banana", "The dad-step"],
};

export default function QuizPanel() {
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <PixelPanel className="bg-white/40">
      <div className="mb-4 flex items-center justify-between font-mono text-xs">
        <span>MISSION 042 · QUESTION 1/7</span>
        <span className="rounded-md border-2 border-ink bg-sun px-2 py-0.5">⏱ 0:30</span>
      </div>

      <h1 className="mb-5 text-2xl font-extrabold leading-tight lg:text-3xl">{DEMO.prompt}</h1>

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        {DEMO.options.map((o, i) => (
          <button
            key={o}
            onClick={() => setPicked(i)}
            className={`rounded-xl border-[3px] border-ink p-3 text-left font-bold shadow-hard-sm transition-transform
              hover:-translate-y-0.5 ${picked === i ? "bg-lime" : "bg-paper"}`}
          >
            <span className="mr-2 font-pixel">{"ABCD"[i]}</span>{o}
          </button>
        ))}
      </div>

      <ChunkyButton disabled={picked === null}>SUBMIT</ChunkyButton>
    </PixelPanel>
  );
}