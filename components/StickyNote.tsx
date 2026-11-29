"use client";
import { useEffect, useState } from "react";
import PixelSprite from "@/components/ui/PixelSprite";
import { DUCK } from "@/lib/sprites";

const FACTS = [
  "A group of flamingos is called a flamboyance.",
  "Sea otters hold hands while they sleep so they don't drift apart.",
  "The Eiffel Tower grows a few centimetres taller in summer, because heat expands the iron.",
  "Scotland's national animal is the unicorn.",
  "The Anglo-Zanzibar War of 1896 lasted less than an hour.",
  "The probability of a duck judging your answer is 100%.",
];

export default function StickyNote() {
  const [i, setI] = useState(0);

  // Pick a random fact once the page has loaded
  useEffect(() => {
    const t = setTimeout(() => setI(Math.floor(Math.random() * FACTS.length)), 0);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="relative rotate-3 rounded-sm border-2 border-ink bg-lime p-4 shadow-hard transition-transform hover:rotate-0">
      <span className="absolute -top-2 right-4 h-4 w-4 rounded-full border-2 border-ink bg-sun" />
      <div className="mb-1 font-mono text-sm font-bold">FUN FACT:</div>
      <p className="font-mono text-sm leading-snug">{FACTS[i]}</p>
      <div className="mt-2 flex justify-end">
        <PixelSprite rows={DUCK.rows} palette={DUCK.palette} scale={3} />
      </div>
    </div>
  );
}