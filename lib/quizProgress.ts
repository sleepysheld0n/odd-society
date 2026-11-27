"use client";
import { useSyncExternalStore } from "react";

type Progress = { answered: number; correct: number; total: number; lastWrong: boolean };

const EMPTY: Progress = { answered: 0, correct: 0, total: 7, lastWrong: false };

let state: Progress = EMPTY;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

// Called by the quiz panel after each graded answer
export function recordAnswer(correct: boolean, total: number) {
  state = {
    answered: state.answered + 1,
    correct: state.correct + (correct ? 1 : 0),
    total,
    lastWrong: !correct,
  };
  emit();
}

export function resetQuizProgress() {
  state = EMPTY;
  emit();
}

// Components call this to read the progress and re-render when it changes
export function useQuizProgress() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => state,
    () => EMPTY
  );
}