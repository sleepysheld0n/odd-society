"use client";
import { useEffect, useState } from "react";
import PixelSprite from "@/components/ui/PixelSprite";
import { MASCOT } from "@/lib/sprites";

const LINES = [
  "Think outside the spreadsheet.",
  "This meeting could have been a quiz.",
  "Please remain curious.",
  "Your answer has been noted and ignored.",
  "Synergy is just a word. Probably.",
];

export default function Mascot() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setI(Math.floor(Math.random() * LINES.length)), 0);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="mt-6 flex items-end gap-3">
      <div className="animate-bob">
        <PixelSprite rows={MASCOT.rows} palette={MASCOT.palette} scale={6} />
      </div>
      <div className="relative mb-3 rounded-2xl border-2 border-ink bg-paper px-4 py-2 font-mono text-sm">
        <span className="absolute -left-1.5 bottom-3 h-3 w-3 rotate-45 border-b-2 border-l-2 border-ink bg-paper" />
        {LINES[i]}
      </div>
    </div>
  );
}