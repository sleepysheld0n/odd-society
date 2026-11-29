"use client";
import { useEffect, useState } from "react";
import { RANKS, rankForXp } from "@/lib/ranks";
import { useMember } from "@/lib/useMember";
import { useQuizProgress } from "@/lib/quizProgress";

// ---------- Geometry (SVG units) ----------
const W = 284;
const FLOORS = RANKS.length; // 10
const FLOOR_H = 56;
const ROOF_H = 56;
const GROUND_H = 14;
const H = ROOF_H + FLOORS * FLOOR_H + GROUND_H;
const ROOM_X = 8;
const ROOM_W = 224;
const SHAFT_X = 238;

// Top edge of a floor (floor 10 is at the top, floor 1 at the bottom)
const floorTop = (level: number) => ROOF_H + (FLOORS - level) * FLOOR_H;

const C = {
  frame: "#3A3745",
  slab: "#2B2A33",
  walls: ["#C9BEA8", "#BDB197"],
  glass: "#DDF58A",
  sky: "#CFE8F5",
  wood: "#7A5C3A",
  screen: "#BFEFFF",
  ink: "#11120F",
  lime: "#C6F34A",
  sun: "#F2D34F",
  paper: "#F4F1E6",
  chair: "#4A4852",
};
const SHIRTS = ["#E58A2B", "#5B8DEF", "#E5533D", "#8E6BD8", "#2FA37A", "#F2D34F"];

// A tiny worker: H = hair, S = skin, B = shirt
const WORKER = [".HHH.", "HSSSH", ".SSS.", "BBBBB", "BBBBB"];

// Draws a letter-grid sprite inside the tower SVG
function Px({
  rows, palette, x, y, s = 3,
}: { rows: string[]; palette: Record<string, string>; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {rows.flatMap((row, ry) =>
        [...row].map((c, rx) =>
          palette[c] ? (
            <rect key={`${rx}-${ry}`} x={rx * s} y={ry * s} width={s} height={s} fill={palette[c]} />
          ) : null
        )
      )}
    </g>
  );
}

// A plant, a painting or a bookshelf, depending on the floor
function Extra({ kind, x, y }: { kind: number; x: number; y: number }) {
  if (kind === 0) {
    return (
      <g>
        <rect x={x + 6} y={y + 40} width={10} height={6} fill="#B05A3C" />
        <rect x={x + 7} y={y + 26} width={8} height={14} fill="#2FA37A" />
        <rect x={x + 9} y={y + 21} width={4} height={5} fill="#2FA37A" />
      </g>
    );
  }
  if (kind === 1) {
    return (
      <g>
        <rect x={x} y={y + 10} width={28} height={20} fill={C.sun} stroke={C.frame} strokeWidth={2} />
        <rect x={x + 6} y={y + 15} width={16} height={10} fill="#E5533D" />
      </g>
    );
  }
  return (
    <g>
      <rect x={x} y={y + 14} width={30} height={3} fill={C.wood} />
      <rect x={x} y={y + 30} width={30} height={3} fill={C.wood} />
      <rect x={x + 3} y={y + 6} width={4} height={8} fill="#E5533D" />
      <rect x={x + 9} y={y + 8} width={4} height={6} fill="#5B8DEF" />
      <rect x={x + 15} y={y + 5} width={4} height={9} fill="#2FA37A" />
      <rect x={x + 5} y={y + 22} width={5} height={8} fill="#8E6BD8" />
      <rect x={x + 13} y={y + 24} width={4} height={6} fill={C.sun} />
    </g>
  );
}

type Rank = (typeof RANKS)[number];

function Floor({
  rank, locked, current, selected, onSelect,
}: {
  rank: Rank;
  locked: boolean;
  current: boolean;
  selected: boolean;
  onSelect: (level: number) => void;
}) {
  const top = floorTop(rank.level);
  const rx = ROOM_X;
  const ry = top + 4;
  const label = `${String(rank.level).padStart(2, "0")} ${rank.floor.toUpperCase()}`;
  const tagW = label.length * 5.6 + 12;
  // Busy low floors, quiet executive ones
  const desks = rank.level <= 3 ? [30, 84, 138] : rank.level <= 6 ? [56, 128] : [80];
  const big = desks.length === 1;
  const deskW = big ? 64 : 44;

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`Floor ${rank.level}, ${rank.floor}${locked ? ", locked" : ""}`}
      className="group cursor-pointer outline-none"
      onClick={() => onSelect(rank.level)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(rank.level);
        }
      }}
    >
      <title>
        {locked ? `Requires ${rank.title} · ${rank.xp} XP` : `${rank.floor} · ${rank.title}`}
      </title>

      {/* The room itself (dimmed to grey when locked) */}
      <g style={locked ? { filter: "grayscale(1) brightness(0.55)" } : undefined}>
        <rect x={rx} y={ry} width={ROOM_W} height={52} fill={current ? C.glass : C.walls[rank.level % 2]} />
        <rect x={rx + 6} y={ry + 8} width={22} height={24} fill={C.sky} stroke={C.frame} strokeWidth={2} />
        <path d={`M${rx + 17} ${ry + 8}v24M${rx + 6} ${ry + 20}h22`} stroke={C.frame} strokeWidth={1.5} />
        <rect x={rx} y={ry + 46} width={ROOM_W} height={6} fill={C.slab} />

        <Extra kind={rank.level % 3} x={rx + 190} y={ry} />

        {desks.map((dx, i) => {
          const x = rx + dx;
          return (
            <g key={i}>
              <rect x={x + 4} y={ry + 24} width={9} height={14} fill={C.chair} />
              {!locked && (
                <g className="animate-bob" style={{ animationDelay: `${(rank.level * 0.37 + i * 0.5) % 1.2}s` }}>
                  <Px
                    rows={WORKER}
                    palette={{ H: C.ink, S: "#F1CBA4", B: SHIRTS[(rank.level + i) % SHIRTS.length] }}
                    x={x + 3}
                    y={ry + 21}
                  />
                </g>
              )}
              <rect x={x} y={ry + 34} width={deskW} height={5} fill={C.wood} />
              <rect x={x + 3} y={ry + 39} width={3} height={7} fill={C.wood} />
              <rect x={x + deskW - 6} y={ry + 39} width={3} height={7} fill={C.wood} />
              <rect x={x + deskW - 22} y={ry + 21} width={15} height={11} fill={C.slab} />
              <rect x={x + deskW - 20} y={ry + 23} width={11} height={7} fill={C.screen} />
              <rect x={x + deskW - 16} y={ry + 32} width={3} height={2} fill={C.slab} />
            </g>
          );
        })}
      </g>

      {/* Name tag */}
      <rect x={rx + 34} y={top + 7} width={tagW} height={12} rx={2} fill={C.ink} />
      <text x={rx + 40} y={top + 16} fill={C.paper} fontSize={8.5} fontWeight={700} className="font-mono">
        {label}
      </text>

      {locked && (
        <g transform={`translate(${rx + ROOM_W / 2 - 8} ${top + 18})`}>
          <path d="M3 8V5a5 5 0 0 1 10 0v3" fill="none" stroke="#E5A83A" strokeWidth={2.5} />
          <rect x={0} y={8} width={16} height={12} fill="#E5A83A" stroke={C.ink} strokeWidth={1.5} />
        </g>
      )}

      {current && (
        <g>
          <rect x={rx + 3} y={top + 38} width={26} height={11} rx={2} fill={C.lime} stroke={C.ink} strokeWidth={1.5} />
          <text x={rx + 7} y={top + 47} fill={C.ink} fontSize={8.5} fontWeight={700} className="font-mono">
            YOU
          </text>
        </g>
      )}

      {/* Outline for current/selected, and the hover highlight */}
      {current && (
        <rect x={rx} y={ry} width={ROOM_W} height={52} fill="none" stroke={C.lime} strokeWidth={3} />
      )}
      {selected && (
        <rect
          x={rx + 1.5} y={ry + 1.5} width={ROOM_W - 3} height={49}
          fill="none" stroke={C.sun} strokeWidth={2.5} strokeDasharray="5 3"
        />
      )}
      <rect
        x={rx} y={ry} width={ROOM_W} height={52}
        strokeWidth={3}
        className="fill-transparent stroke-transparent group-hover:fill-white/25 group-focus-visible:stroke-yellow-300"
      />
    </g>
  );
}

export default function Tower() {
  const member = useMember();
  const progress = useQuizProgress();
  const [selected, setSelected] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  // Only animate the elevator after the first paint, so it doesn't "fall" on load
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 80);
    return () => clearTimeout(t);
  }, []);

  const xp = member?.total_xp ?? 0;
  const level = rankForXp(xp).level;
  const rise = level < FLOORS && progress.total > 0 ? progress.correct / progress.total : 0;
  const carY = floorTop(level) + 8 - rise * FLOOR_H;
  const sel = selected ? RANKS[selected - 1] : null;

  const pick = (lv: number) => setSelected((cur) => (cur === lv ? null : lv));

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        shapeRendering="crispEdges"
        role="group"
        aria-label="The ODD SOCIETY tower"
      >
        <defs>
          <clipPath id="shaft-clip">
            <rect x={SHAFT_X} y={ROOF_H} width={40} height={FLOORS * FLOOR_H} />
          </clipPath>
        </defs>

        {/* Ground and building frame */}
        <rect x={0} y={H - GROUND_H} width={W} height={GROUND_H} fill={C.frame} />
        <rect x={4} y={ROOF_H - 6} width={236} height={FLOORS * FLOOR_H + 6} fill={C.frame} />

        {/* Roof, antenna and flag */}
        <rect x={0} y={ROOF_H - 12} width={246} height={8} fill={C.slab} />
        <rect x={118} y={4} width={3} height={ROOF_H - 16} fill={C.slab} />
        <g className="animate-bob">
          <rect x={121} y={4} width={34} height={20} fill={C.ink} />
          <ellipse cx={138} cy={14} rx={11} ry={7} fill="none" stroke={C.paper} strokeWidth={1.5} />
          <path d="M127 14h22M138 7v14" stroke={C.paper} strokeWidth={1.5} />
        </g>

        {/* Floors, top to bottom */}
        {[...RANKS].reverse().map((r) => (
          <Floor
            key={r.level}
            rank={r}
            locked={r.level > level}
            current={r.level === level}
            selected={selected === r.level}
            onSelect={pick}
          />
        ))}

        {/* Elevator shaft and car */}
        <rect x={SHAFT_X} y={ROOF_H} width={40} height={FLOORS * FLOOR_H} fill={C.slab} />
        <path
          d={`M${SHAFT_X + 3} ${ROOF_H}V${ROOF_H + FLOORS * FLOOR_H}M${SHAFT_X + 37} ${ROOF_H}V${ROOF_H + FLOORS * FLOOR_H}`}
          stroke="#77796F" strokeWidth={1.5} strokeDasharray="4 4"
        />
        <g clipPath="url(#shaft-clip)">
          <g
            style={{
              transform: `translateY(${carY}px)`,
              transition: ready ? "transform 700ms ease-in-out" : "none",
            }}
          >
            {/* cable */}
            <rect x={SHAFT_X + 19} y={-H} width={2} height={H} fill="#77796F" />
            {/* car (shakes on a wrong answer) */}
            <g key={progress.answered} className={progress.lastWrong ? "animate-shake" : undefined}>
              <rect x={SHAFT_X + 6} y={0} width={28} height={FLOOR_H - 16} fill={C.lime} stroke={C.ink} strokeWidth={2} />
              <rect x={SHAFT_X + 12} y={6} width={16} height={14} fill={C.ink} />
            </g>
          </g>
        </g>
      </svg>

      {sel && (
        <section className="mt-3 rounded-2xl border-[3px] border-ink bg-ink p-4 font-mono text-paper">
          <div className="text-[11px] tracking-wide text-lime">
            FLOOR {String(sel.level).padStart(2, "0")} · {sel.floor.toUpperCase()}
          </div>
          <div className="mt-1 text-sm">
            Rank required: <b>{sel.title}</b> · {sel.xp.toLocaleString("en-IN")} XP
          </div>
          <div className="mt-1 text-xs text-paper/70">
            {sel.level === level
              ? "You work here."
              : sel.level < level
                ? "Unlocked. You have outgrown it."
                : `Locked. ${(sel.xp - xp).toLocaleString("en-IN")} XP to go.`}
          </div>
          <div className="mt-2 text-xs text-paper/70">
            Challenges: coming soon. The department is still locating the stairs.
          </div>
        </section>
      )}
    </div>
  );
}