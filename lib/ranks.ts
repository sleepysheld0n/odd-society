export const RANKS = [
  { level: 1, title: "Intern", floor: "Mailroom", xp: 0 },
  { level: 2, title: "Junior Associate", floor: "Cubicle Farm", xp: 100 },
  { level: 3, title: "Associate", floor: "Open Plan Office", xp: 400 },
  { level: 4, title: "Specialist", floor: "Analytics Annex", xp: 1000 },
  { level: 5, title: "Senior Specialist", floor: "Research Wing", xp: 2200 },
  { level: 6, title: "Senior Member", floor: "Conference Level", xp: 4000 },
  { level: 7, title: "Executive", floor: "Executive Suite", xp: 7000 },
  { level: 8, title: "Director", floor: "Directors' Lounge", xp: 11500 },
  { level: 9, title: "Board Member", floor: "The Boardroom", xp: 18000 },
  { level: 10, title: "CEO", floor: "Penthouse", xp: 28000 },
];

// Highest rank whose XP requirement you've met
export function rankForXp(xp: number) {
  return [...RANKS].reverse().find((r) => xp >= r.xp) ?? RANKS[0];
}