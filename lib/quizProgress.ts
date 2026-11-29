"use client";
import { useSyncExternalStore } from "react";

type Progress = {
  answered: number;
  correct: number;
  total: number;
  points: number;
  lastWrong: boolean;
};

const EMPTY: Progress = { answered: 0, correct: 0, total: 7, points: 0, lastWrong: false };

let state: Progress = EMPTY;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

// Called by the quiz panel after each graded answer
export function recordAnswer(correct: boolean, total: number, points = 0) {
  state = {
    answered: state.answered + 1,
    correct: state.correct + (correct ? 1 : 0),
    total,
    points: state.points + points,
    lastWrong: !correct,
  };
  emit();
}

// Overwrite the displayed score (used to add the perfect-score bonus once the quiz is finished)
export function setPoints(points: number) {
  state = { ...state, points };
  emit();
}
// After a promotion: the elevator restarts from the new floor,
// but the progress bar and score stay on screen
export function settleElevator() {
  state = { ...state, correct: 0, lastWrong: false };
  emit();
}

export function resetQuizProgress() {
  state = EMPTY;
  emit();
}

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