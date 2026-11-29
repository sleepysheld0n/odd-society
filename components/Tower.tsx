"use client";
import { useEffect, useState } from "react";
import { RANKS, rankForXp } from "@/lib/ranks";
import { useMember } from "@/lib/useMember";
import { useQuizProgress } from "@/lib/quizProgress";

// ---------- Geometry (SVG units) ----------
const FLOORS = 5;
const FLOOR_H = 100;
const ROOF_H = 62;
const BODY_H = FLOORS * FLOOR_H;
const GROUND_Y = ROOF_H + BODY_H;
const GROUND_H = 16;
const H = GROUND_Y + GROUND_H;
const ROOF_Y = ROOF_H - 12;   // top of the roof slab
const FRONT_R = 278;          // right edge of the front face
const DX = 16;                // depth of the building's side face
const DY = 7;
const W = FRONT_R + DX + 6;
const SHAFT_X = 238;
const SHAFT_W = 38;

// Each room is a box in one-point perspective
const RX = 8;                 // room left
const RW = 224;               // room width
const RH = FLOOR_H - 8;       // room height
const INSET = 28;             // how far the back wall is inset from the sides
const BACK_T = 12;            // back wall top (from room top)
const BACK_B = 64;            // back wall bottom (from room top)

// Top edge of floor n (n = 1 is the ground floor, 5 is the penthouse)
const floorTop = (n: number) => ROOF_H + (FLOORS - n) * FLOOR_H;

const FLOOR_DEFS = [
  { n: 1, name: "NEW RECRUITS", ranks: [1, 2] },
  { n: 2, name: "ASSOCIATES", ranks: [3, 4] },
  { n: 3, name: "SENIOR MEMBERS", ranks: [5, 6] },
  { n: 4, name: "DIRECTORS", ranks: [7, 8] },
  { n: 5, name: "CEO", ranks: [9, 10] },
];

const C = {
  frame: "#3A3745",
  slab: "#2B2A33",
  slabTop: "#6A657A",
  wood: "#7A5C3A",
  woodDark: "#5A4228",
  deskTop: "#A98558",
  chair: "#4A4852",
  ink: "#11120F",
  lime: "#C6F34A",
  sun: "#F2D34F",
  lamp: "#FFF3B0",
  paper: "#F4F1E6",
  alarm: "#E5533D",
};

type Theme = {
  wall: string; side: string; ceil: string; floor: string; floor2: string;
  accent: string; screen: string; deco: "board" | "frame" | "map" | "glass";
};
const THEMES: Theme[] = [
  { wall: "#D2C3A5", side: "#BDAE90", ceil: "#E3D8C3", floor: "#A58660", floor2: "#8E6F4B", accent: "#E5533D", screen: "#9BE8FF", deco: "board" },
  { wall: "#B7C9C4", side: "#A1B5AF", ceil: "#CFDDD8", floor: "#9C7C58", floor2: "#85674A", accent: "#2FA37A", screen: "#B9F2A8", deco: "board" },
  { wall: "#C8B9D3", side: "#B4A4C0", ceil: "#DDD2E4", floor: "#8E7050", floor2: "#765A40", accent: "#8E6BD8", screen: "#C9D7FF", deco: "frame" },
  { wall: "#BFA78C", side: "#AA9277", ceil: "#D6C4AE", floor: "#7F5F40", floor2: "#684C32", accent: "#F2D34F", screen: "#FFE9A0", deco: "map" },
  { wall: "#D6EE8A", side: "#C3DD74", ceil: "#E8F7B3", floor: "#6E7A4E", floor2: "#5A663F", accent: "#F2D34F", screen: "#FFFFFF", deco: "glass" },
];

// What stands in each room. d = depth (0 back wall ... 1 front edge), u = position across (0 left ... 1 right)
type Item =
  | { k: "desk"; d: number; u: number; wide?: boolean; mystery?: boolean }
  | { k: "plant"; d: number; u: number; big?: boolean }
  | { k: "shelf"; d: number; u: number }
  | { k: "sofa"; d: number; u: number }
  | { k: "boxes"; d: number; u: number }
  | { k: "table"; d: number; u: number };

const LAYOUTS: Item[][] = [
  // 1 NEW RECRUITS: crowded, with moving boxes
  [
    { k: "desk", d: 0.12, u: 0.2 }, { k: "desk", d: 0.12, u: 0.5 }, { k: "desk", d: 0.12, u: 0.8 },
    { k: "boxes", d: 0.72, u: 0.1 }, { k: "plant", d: 0.78, u: 0.93 },
  ],
  // 2 ASSOCIATES: two desks and a meeting table
  [
    { k: "desk", d: 0.14, u: 0.25 }, { k: "desk", d: 0.14, u: 0.62 }, { k: "shelf", d: 0.1, u: 0.9 },
    { k: "table", d: 0.66, u: 0.5 }, { k: "plant", d: 0.8, u: 0.06 },
  ],
  // 3 SENIOR MEMBERS: books and a rug
  [
    { k: "desk", d: 0.14, u: 0.22 }, { k: "desk", d: 0.14, u: 0.52 }, { k: "shelf", d: 0.1, u: 0.88 },
    { k: "table", d: 0.7, u: 0.55 }, { k: "plant", d: 0.8, u: 0.06 },
  ],
  // 4 DIRECTORS: one big desk and a sofa
  [
    { k: "desk", d: 0.14, u: 0.5, wide: true }, { k: "sofa", d: 0.62, u: 0.22 },
    { k: "plant", d: 0.78, u: 0.92, big: true }, { k: "plant", d: 0.1, u: 0.05 },
  ],
  // 5 CEO: glass penthouse, and nobody knows who sits there
  [
    { k: "desk", d: 0.16, u: 0.5, wide: true, mystery: true },
    { k: "plant", d: 0.7, u: 0.08, big: true }, { k: "plant", d: 0.7, u: 0.92, big: true },
  ],
];

const SHIRTS = ["#E58A2B", "#5B8DEF", "#E5533D", "#8E6BD8", "#2FA37A", "#F2D34F"];
const SKINS = ["#F1CBA4", "#D9A57A", "#B07C55", "#8A5A3C"];
const HAIRS = ["#11120F", "#5A3A22", "#C99A3A", "#8E3B2F"];

const WORKER = [".HHH.", "HSSSH", ".SSS.", "BBBBB", "BBBBB"];
const CROWN = ["Y.Y.Y", "YYYYY", "YYYYY"];
const CEO = ["..HH..", ".HHHH.", ".HHHH.", "..HH..", "HHHHHH", "HHHHHH"];
const SKYLINE = [[10, 16], [8, 26], [12, 14], [10, 22], [14, 30], [8, 18], [12, 24], [10, 16], [12, 20], [10, 28], [8, 14], [12, 22]];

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

// A small cloud puff for the base of the tower
function Puff({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="12" y="0" width="40" height="10" fill="#FBF9F1" />
      <rect x="0" y="10" width="70" height="10" fill="#F6F3E8" />
      <rect x="0" y="20" width="70" height="6" fill="#DAD5C6" />
    </g>
  );
}

// Where something stands on a room's floor: further back = higher up, smaller
function place(top: number, d: number, u: number) {
  const ry = top + 4;
  const backL = RX + INSET;
  const backW = RW - INSET * 2;
  return {
    x: backL + (RX - backL) * d + u * (backW + (RW - backW) * d),
    y: ry + BACK_B + (RH - BACK_B) * d,
    s: 0.75 + 0.25 * d,
  };
}

// ---------- Furniture (drawn around a foot-centre origin, extending upward) ----------
function Desk({
  x, y, s, wide, mystery, locked, screen, seed,
}: {
  x: number; y: number; s: number; wide?: boolean; mystery?: boolean;
  locked: boolean; screen: string; seed: number;
}) {
  const hw = wide ? 40 : 28;
  const dark = "#26252C";
  const pal = mystery
    ? { H: dark, S: dark, B: dark }
    : { H: HAIRS[seed % 4], S: SKINS[(seed + 1) % 4], B: SHIRTS[seed % SHIRTS.length] };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-hw - 2} y={-1} width={hw * 2 + 4} height={3} fill="#000" opacity={0.18} />
      {/* chair back, then the worker sitting behind the desk */}
      <rect x={-14} y={-34} width={18} height={18} fill={C.chair} />
      {!locked && (
        <g className="animate-bob" style={{ animationDelay: `${(seed * 0.37) % 1.2}s` }}>
          <Px rows={WORKER} palette={pal} x={-12} y={-38} s={3} />
          {mystery && (
            <text x={-8} y={-43} fill={C.lime} fontSize={11} fontWeight={700} className="font-mono">?</text>
          )}
        </g>
      )}
      {/* the desk: top face, front, legs and a back panel */}
      <polygon points={`${-hw + 4},-22 ${hw - 4},-22 ${hw},-16 ${-hw},-16`} fill={C.deskTop} />
      <rect x={-hw} y={-16} width={hw * 2} height={5} fill={C.wood} />
      <rect x={-hw + 2} y={-11} width={4} height={11} fill={C.woodDark} />
      <rect x={hw - 6} y={-11} width={4} height={11} fill={C.woodDark} />
      <rect x={-hw + 6} y={-11} width={hw * 2 - 12} height={7} fill={C.woodDark} opacity={0.55} />
      {/* monitor with a glowing screen */}
      <rect x={hw - 22} y={-40} width={20} height={15} fill={C.slab} />
      <rect x={hw - 20} y={-38} width={16} height={10} fill={locked ? "#1C1B22" : screen} />
      {!locked && <rect x={hw - 20} y={-38} width={16} height={3} fill="#fff" opacity={0.25} />}
      <rect x={hw - 14} y={-25} width={4} height={3} fill={C.slab} />
      {/* keyboard and mug (a little globe for the CEO) */}
      <rect x={-14} y={-20} width={16} height={2} fill="#D9D6CC" />
      <rect x={-hw + 4} y={-26} width={5} height={5} fill={C.paper} />
      {mystery && <rect x={-hw + 12} y={-34} width={10} height={10} fill="#5B8DEF" />}
    </g>
  );
}

function Plant({ x, y, s, big }: { x: number; y: number; s: number; big?: boolean }) {
  const k = s * (big ? 1.4 : 1);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x={-8} y={-1} width={16} height={3} fill="#000" opacity={0.18} />
      <polygon points="-7,0 7,0 5,-10 -5,-10" fill="#B05A3C" />
      <rect x={-6} y={-12} width={12} height={2} fill="#C97B55" />
      <rect x={-2} y={-30} width={4} height={18} fill="#1F7A56" />
      <rect x={-10} y={-26} width={9} height={6} fill="#2FA37A" />
      <rect x={1} y={-34} width={10} height={7} fill="#2FA37A" />
      <rect x={-8} y={-38} width={8} height={6} fill="#3DBE8E" />
    </g>
  );
}

function Shelf({ x, y, s }: { x: number; y: number; s: number }) {
  const books = ["#E5533D", "#5B8DEF", "#F2D34F", "#2FA37A", "#8E6BD8"];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-18} y={-1} width={36} height={3} fill="#000" opacity={0.18} />
      <rect x={-18} y={-46} width={36} height={46} fill={C.woodDark} />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x={-16} y={-44 + r * 14} width={32} height={12} fill="#3B2B1D" />
          {books.map((c, i) => {
            const bh = 7 + ((i + r) % 3) * 1.5;
            return (
              <rect key={i} x={-14 + i * 6 + (r % 2) * 2} y={-44 + r * 14 + 12 - bh} width={4} height={bh} fill={c} />
            );
          })}
        </g>
      ))}
    </g>
  );
}

function Sofa({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-32} y={-1} width={64} height={3} fill="#000" opacity={0.18} />
      <rect x={-26} y={-28} width={52} height={16} fill="#7A4B5E" />
      <rect x={-30} y={-18} width={8} height={16} fill="#8E5A70" />
      <rect x={22} y={-18} width={8} height={16} fill="#8E5A70" />
      <rect x={-22} y={-14} width={44} height={10} fill="#A66A82" />
      <rect x={-28} y={-2} width={3} height={3} fill={C.slab} />
      <rect x={25} y={-2} width={3} height={3} fill={C.slab} />
    </g>
  );
}

function Boxes({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-16} y={-1} width={32} height={3} fill="#000" opacity={0.18} />
      <rect x={-14} y={-16} width={28} height={16} fill="#C79A5B" />
      <rect x={-14} y={-16} width={28} height={3} fill="#D8B070" />
      <rect x={-2} y={-16} width={4} height={16} fill="#E6D3A8" />
      <rect x={-8} y={-27} width={18} height={11} fill="#D6AB6B" />
      <rect x={-1} y={-27} width={3} height={11} fill="#E6D3A8" />
    </g>
  );
}

function Table({ x, y, s, accent, screen }: { x: number; y: number; s: number; accent: string; screen: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-38} y={-1} width={76} height={3} fill="#000" opacity={0.18} />
      <polygon points="-30,-18 30,-18 36,-11 -36,-11" fill={C.deskTop} />
      <rect x={-36} y={-11} width={72} height={4} fill={C.wood} />
      <rect x={-32} y={-7} width={4} height={7} fill={C.woodDark} />
      <rect x={28} y={-7} width={4} height={7} fill={C.woodDark} />
      <rect x={-8} y={-27} width={12} height={9} fill={C.slab} />
      <rect x={-7} y={-26} width={10} height={6} fill={screen} />
      <rect x={-22} y={-23} width={4} height={5} fill={C.paper} />
      <rect x={14} y={-23} width={4} height={5} fill={C.paper} />
      <rect x={22} y={-23} width={4} height={5} fill={accent} />
    </g>
  );
}

// ---------- One room ----------
function Room({ idx, top, locked, current }: { idx: number; top: number; locked: boolean; current: boolean }) {
  const t = THEMES[idx];
  const ry = top + 4;
  const bl = RX + INSET;
  const br = RX + RW - INSET;
  const bt = ry + BACK_T;
  const bb = ry + BACK_B;
  const fy = ry + RH;
  const items = [...LAYOUTS[idx]].sort((a, b) => a.d - b.d); // back to front

  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  // Floorboards run towards the back wall; a few cross-seams make the depth readable
  const boards = Array.from({ length: 7 }, (_, i) => {
    const k = (i + 1) / 8;
    return `M${RX + k * RW} ${fy}L${bl + k * (br - bl)} ${bb}`;
  }).join("");
  const seams = [0.3, 0.6, 0.85]
    .map((d) => `M${lerp(bl, RX, d)} ${lerp(bb, fy, d)}H${lerp(br, RX + RW, d)}`)
    .join("");

  // A rug on some floors
  const rugOn = idx >= 1 && idx <= 3;
  const rug = [place(top, 0.45, 0.3), place(top, 0.45, 0.7), place(top, 0.95, 0.78), place(top, 0.95, 0.22)]
    .map((p) => `${p.x},${p.y}`)
    .join(" ");

  return (
    <g>
      {/* the room box: back wall, ceiling, side walls, floor */}
      <rect x={bl} y={bt} width={br - bl} height={bb - bt} fill={t.wall} />
      <polygon points={`${RX},${ry} ${RX + RW},${ry} ${br},${bt} ${bl},${bt}`} fill={t.ceil} />
      <polygon points={`${RX},${ry} ${bl},${bt} ${bl},${bb} ${RX},${fy}`} fill={t.side} />
      <polygon points={`${RX + RW},${ry} ${br},${bt} ${br},${bb} ${RX + RW},${fy}`} fill={t.side} />
      <polygon points={`${RX + RW},${ry} ${br},${bt} ${br},${bb} ${RX + RW},${fy}`} fill="#000" opacity={0.1} />
      <polygon points={`${RX},${fy} ${RX + RW},${fy} ${br},${bb} ${bl},${bb}`} fill={t.floor} />
      <path d={boards + seams} stroke={t.floor2} strokeWidth={1} fill="none" />
      <rect x={bl} y={bb - 3} width={br - bl} height={3} fill={t.floor2} />
      <rect x={bl} y={bt} width={br - bl} height={4} fill="#000" opacity={0.12} />
      <rect x={bl} y={bt} width={5} height={bb - bt} fill="#000" opacity={0.08} />

      {/* window(s) on the back wall */}
      {t.deco !== "glass" ? (
        <g>
          <rect x={bl + 10} y={bt + 8} width={36} height={26} fill="#CFE8F5" stroke={C.frame} strokeWidth={2} />
          <rect x={bl + 12} y={bt + 20} width={32} height={12} fill="#E8F4FA" />
          <rect x={bl + 14} y={bt + 24} width={5} height={8} fill="#9FB5C4" />
          <rect x={bl + 21} y={bt + 21} width={6} height={11} fill="#9FB5C4" />
          <rect x={bl + 29} y={bt + 25} width={5} height={7} fill="#9FB5C4" />
          <rect x={bl + 36} y={bt + 22} width={6} height={10} fill="#9FB5C4" />
          <path d={`M${bl + 28} ${bt + 8}v26`} stroke={C.frame} strokeWidth={1.5} />
        </g>
      ) : (
        <g>
          <rect x={bl + 6} y={bt + 6} width={br - bl - 12} height={bb - bt - 14} fill="#CFE8F5" stroke={C.frame} strokeWidth={2} />
          <rect x={bl + 8} y={bt + 26} width={br - bl - 16} height={bb - bt - 36} fill="#E8F4FA" />
          {(() => {
            let sx = bl + 16;
            return SKYLINE.map(([w, h], i) => {
              const bx = sx;
              sx += w;
              return <rect key={i} x={bx} y={bt + 42 - h} width={w} height={h} fill="#9FB5C4" />;
            });
          })()}
          <path
            d={`M${bl + 6 + (br - bl - 12) / 3} ${bt + 6}v${bb - bt - 14}M${bl + 6 + ((br - bl - 12) * 2) / 3} ${bt + 6}v${bb - bt - 14}`}
            stroke={C.frame}
            strokeWidth={1.5}
          />
        </g>
      )}

      {/* wall decoration on the right */}
      {t.deco === "board" && (
        <g>
          <rect x={br - 56} y={bt + 8} width={46} height={26} fill={C.paper} stroke={C.frame} strokeWidth={2} />
          <rect x={br - 50} y={bt + 13} width={14} height={8} fill="#F2D34F" />
          <rect x={br - 32} y={bt + 13} width={14} height={8} fill="#E58A9A" />
          <rect x={br - 50} y={bt + 24} width={34} height={2} fill="#B8B2A4" />
        </g>
      )}
      {t.deco === "frame" && (
        <g>
          <rect x={br - 50} y={bt + 6} width={34} height={26} fill={C.sun} stroke={C.frame} strokeWidth={2} />
          <rect x={br - 44} y={bt + 12} width={22} height={14} fill="#5B8DEF" />
          <rect x={br - 40} y={bt + 18} width={8} height={8} fill="#2FA37A" />
          <rect x={br - 32} y={bt + 15} width={8} height={11} fill="#1F7A56" />
        </g>
      )}
      {t.deco === "map" && (
        <g>
          <rect x={br - 60} y={bt + 6} width={50} height={28} fill="#3B5B6E" stroke={C.frame} strokeWidth={2} />
          {[[6, 8], [16, 16], [28, 10], [36, 20], [22, 22]].map(([mx, my], i) => (
            <rect key={i} x={br - 60 + mx} y={bt + 6 + my} width={3} height={3} fill={i % 2 ? C.sun : "#9BE8FF"} />
          ))}
        </g>
      )}

      {/* warm light and ceiling lamps, only when the floor is unlocked */}
      {!locked && (
        <g>
          <rect x={bl} y={bt} width={br - bl} height={bb - bt} fill="#FFE9A8" opacity={0.07} />
          <rect x={RX + 54} y={ry + 4} width={30} height={3} fill={C.lamp} />
          <rect x={RX + 140} y={ry + 4} width={30} height={3} fill={C.lamp} />
          <rect x={RX + 48} y={ry + 8} width={42} height={22} fill={C.lamp} opacity={0.1} />
          <rect x={RX + 134} y={ry + 8} width={42} height={22} fill={C.lamp} opacity={0.1} />
        </g>
      )}

      {rugOn && <polygon points={rug} fill={t.accent} opacity={0.35} />}

      {/* furniture, back to front */}
      {items.map((it, i) => {
        const { x, y, s } = place(top, it.d, it.u);
        switch (it.k) {
          case "desk":
            return (
              <Desk key={i} x={x} y={y} s={s} wide={it.wide} mystery={it.mystery}
                locked={locked} screen={t.screen} seed={idx * 3 + i} />
            );
          case "plant":
            return <Plant key={i} x={x} y={y} s={s} big={it.big} />;
          case "shelf":
            return <Shelf key={i} x={x} y={y} s={s} />;
          case "sofa":
            return <Sofa key={i} x={x} y={y} s={s} />;
          case "boxes":
            return <Boxes key={i} x={x} y={y} s={s} />;
          case "table":
            return <Table key={i} x={x} y={y} s={s} accent={t.accent} screen={t.screen} />;
          default:
            return null;
        }
      })}

      {/* lime glass on the floor you work on */}
      {current && (
        <g>
          <rect x={RX} y={ry} width={RW} height={RH} fill={C.lime} opacity={0.2} />
          <g fill="#fff" opacity={0.28}>
            <polygon points={`${RX + 60},${ry} ${RX + 78},${ry} ${RX + 40},${fy} ${RX + 22},${fy}`} />
            <polygon points={`${RX + 150},${ry} ${RX + 158},${ry} ${RX + 120},${fy} ${RX + 112},${fy}`} />
          </g>
        </g>
      )}
    </g>
  );
}

function Floor({
  def, unlocked, current, rankTitle, selected, onSelect,
}: {
  def: (typeof FLOOR_DEFS)[number];
  unlocked: boolean;
  current: boolean;
  rankTitle: string;
  selected: boolean;
  onSelect: (n: number) => void;
}) {
  const top = floorTop(def.n);
  const idx = def.n - 1;
  const ry = top + 4;
  const tagW = def.name.length * 5.6 + 12;
  const youLabel = `YOU · ${rankTitle.toUpperCase()}`;
  const youW = youLabel.length * 5.4 + 10;

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`Floor ${def.n}, ${def.name}${unlocked ? "" : ", locked"}`}
      className="group cursor-pointer outline-none"
      onClick={() => onSelect(def.n)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(def.n);
        }
      }}
    >
      <title>
        {unlocked
          ? `${def.name} · ranks ${def.ranks.join(" and ")}`
          : `Requires ${RANKS[def.ranks[0] - 1].title} · ${RANKS[def.ranks[0] - 1].xp} XP`}
      </title>

      {current && <rect x={RX - 3} y={ry - 3} width={RW + 6} height={RH + 6} fill={C.lime} opacity={0.35} />}

      {/* the room (dimmed to grey when locked) */}
      <g style={!unlocked ? { filter: "grayscale(1) brightness(0.5)" } : undefined}>
        <Room idx={idx} top={top} locked={!unlocked} current={current} />
      </g>

      {/* name tag, with a crown on the top floor */}
      <rect x={RX + 6} y={top + 7} width={tagW} height={13} rx={2} fill={C.ink} />
      <text x={RX + 12} y={top + 17} fill={C.paper} fontSize={8.5} fontWeight={700} className="font-mono">
        {def.name}
      </text>
      {def.n === FLOORS && <Px rows={CROWN} palette={{ Y: C.sun }} x={RX + 6 + tagW + 4} y={top + 9} s={2} />}

      {!unlocked && (
        <g transform={`translate(${RX + RW / 2 - 8} ${top + 36})`}>
          <path d="M3 8V5a5 5 0 0 1 10 0v3" fill="none" stroke="#E5A83A" strokeWidth={2.5} />
          <rect x={0} y={8} width={16} height={12} fill="#E5A83A" stroke={C.ink} strokeWidth={1.5} />
        </g>
      )}

      {current && (
        <g>
          <rect x={RX + RW - youW - 6} y={top + 7} width={youW} height={13} rx={2} fill={C.lime} stroke={C.ink} strokeWidth={1.5} />
          <text x={RX + RW - youW - 1} y={top + 17} fill={C.ink} fontSize={8} fontWeight={700} className="font-mono">
            {youLabel}
          </text>
          <rect x={RX} y={ry} width={RW} height={RH} fill="none" stroke={C.lime} strokeWidth={3} />
        </g>
      )}
      {selected && (
        <rect
          x={RX + 1.5} y={ry + 1.5} width={RW - 3} height={RH - 3}
          fill="none" stroke={C.sun} strokeWidth={2.5} strokeDasharray="5 3"
        />
      )}
      <rect
        x={RX} y={ry} width={RW} height={RH}
        strokeWidth={3}
        className="fill-transparent stroke-transparent group-hover:fill-white/20 group-focus-visible:stroke-yellow-300"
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
  const rank = rankForXp(xp);
  const level = rank.level;
  const currentFloor = Math.ceil(level / 2);
  const rise = level < RANKS.length && progress.total > 0 ? progress.correct / progress.total : 0;

  // Elevator car: climbs half a floor per rank, a bit with each correct answer
  const cx = SHAFT_X + 4;
  const cw = 24;
  const ch = 44;
  const carY = Math.max(ROOF_H + 2, GROUND_Y - ((level - 1 + rise) / 2) * FLOOR_H - ch - 8);

  const sel = selected ? FLOOR_DEFS[selected - 1] : null;
  const pick = (n: number) => setSelected((cur) => (cur === n ? null : n));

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
            <rect x={SHAFT_X} y={ROOF_H} width={SHAFT_W} height={BODY_H} />
          </clipPath>
          <pattern id="brick" width="8" height="6" patternUnits="userSpaceOnUse">
            <rect width="8" height="6" fill="#23222A" />
            <rect y="5" width="8" height="1" fill="#34323E" />
            <rect x="3" width="1" height="5" fill="#2C2B35" />
          </pattern>
        </defs>

        {/* ===== Side face (brick) with a lit window per rank ===== */}
        <polygon
          points={`${FRONT_R},${ROOF_Y} ${FRONT_R + DX},${ROOF_Y - DY} ${FRONT_R + DX},${GROUND_Y - DY} ${FRONT_R},${GROUND_Y}`}
          fill="url(#brick)"
        />
        {FLOOR_DEFS.map((f) => (
          <g key={f.n}>
            <rect x={FRONT_R + 4} y={floorTop(f.n) + 16} width={8} height={18} fill={level >= f.ranks[1] ? C.sun : "#34323E"} />
            <rect x={FRONT_R + 4} y={floorTop(f.n) + 58} width={8} height={18} fill={level >= f.ranks[0] ? C.sun : "#34323E"} />
          </g>
        ))}

        {/* ===== Ground ===== */}
        <rect x={0} y={GROUND_Y} width={FRONT_R} height={GROUND_H} fill={C.frame} />
        <rect x={0} y={GROUND_Y} width={FRONT_R} height={2} fill={C.slabTop} />
        <polygon
          points={`${FRONT_R},${GROUND_Y} ${FRONT_R + DX},${GROUND_Y - DY} ${FRONT_R + DX},${GROUND_Y + GROUND_H - DY} ${FRONT_R},${GROUND_Y + GROUND_H}`}
          fill={C.slab}
        />

        {/* ===== Front frame with an edge highlight ===== */}
        <rect x={4} y={ROOF_H - 6} width={FRONT_R - 4} height={BODY_H + 6} fill={C.frame} />
        <rect x={4} y={ROOF_H - 6} width={1.5} height={BODY_H + 6} fill="#5A566A" />

        {/* ===== Overhanging floor slabs: highlight on top, shadow below ===== */}
        {FLOOR_DEFS.map((f) => (
          <g key={f.n}>
            <rect x={0} y={floorTop(f.n)} width={FRONT_R} height={4} fill={C.slab} />
            <rect x={0} y={floorTop(f.n)} width={FRONT_R} height={1.5} fill={C.slabTop} />
          </g>
        ))}

        {/* ===== Roof: top face + front slab ===== */}
        <polygon
          points={`0,${ROOF_Y} ${FRONT_R},${ROOF_Y} ${FRONT_R + DX},${ROOF_Y - DY} ${DX},${ROOF_Y - DY}`}
          fill="#4B4759"
        />
        <rect x={0} y={ROOF_Y} width={FRONT_R} height={8} fill={C.slab} />
        <rect x={0} y={ROOF_Y} width={FRONT_R} height={1.5} fill={C.slabTop} />

        {/* ===== Glass dome above the CEO floor ===== */}
        <polygon
          points={`${RX + 8},${ROOF_Y} ${RX + 36},${ROOF_Y - 18} ${RX + 152},${ROOF_Y - 18} ${RX + 180},${ROOF_Y}`}
          fill="#DDF58A"
          opacity={0.55}
          stroke={C.frame}
          strokeWidth={2}
        />
        <path
          d={`M${RX + 70} ${ROOF_Y - 18}V${ROOF_Y}M${RX + 118} ${ROOF_Y - 18}V${ROOF_Y}`}
          stroke={C.frame}
          strokeWidth={1.5}
        />
        <polygon
          points={`${RX + 44},${ROOF_Y - 17} ${RX + 56},${ROOF_Y - 17} ${RX + 40},${ROOF_Y - 2} ${RX + 30},${ROOF_Y - 2}`}
          fill="#fff"
          opacity={0.35}
        />
        <g opacity={0.55}>
          <Px rows={CEO} palette={{ H: C.ink }} x={RX + 84} y={ROOF_Y - 14} s={2} />
        </g>

        {/* ===== Antenna and flag ===== */}
        <rect x={202} y={6} width={3} height={ROOF_Y - 8} fill={C.slab} />
        <rect x={201} y={3} width={5} height={4} fill={C.alarm} className="twinkle" />
        <g className="animate-bob">
          <rect x={205} y={8} width={34} height={20} fill={C.ink} />
          <ellipse cx={222} cy={18} rx={11} ry={7} fill="none" stroke={C.paper} strokeWidth={1.5} />
          <path d="M211 18h22M222 11v14" stroke={C.paper} strokeWidth={1.5} />
        </g>

        {/* ===== The five floors, top to bottom ===== */}
        {[...FLOOR_DEFS].reverse().map((f) => (
          <Floor
            key={f.n}
            def={f}
            unlocked={level >= f.ranks[0]}
            current={currentFloor === f.n}
            rankTitle={rank.title}
            selected={selected === f.n}
            onSelect={pick}
          />
        ))}

        {/* ===== Elevator shaft and car ===== */}
        <rect x={SHAFT_X} y={ROOF_H} width={SHAFT_W} height={BODY_H} fill="#1C1B22" />
        <path
          d={`M${SHAFT_X + 3} ${ROOF_H}V${ROOF_H + BODY_H}M${SHAFT_X + SHAFT_W - 3} ${ROOF_H}V${ROOF_H + BODY_H}`}
          stroke="#77796F"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
        {FLOOR_DEFS.map((f) => (
          <rect key={f.n} x={SHAFT_X + SHAFT_W - 5} y={floorTop(f.n) + 4} width={5} height={2} fill="#5A566A" />
        ))}
        <g clipPath="url(#shaft-clip)">
          <g
            style={{
              transform: `translateY(${carY}px)`,
              transition: ready ? "transform 700ms ease-in-out" : "none",
            }}
          >
            <rect x={cx + cw / 2 - 1} y={-H} width={2} height={H} fill="#77796F" />
            <g key={progress.answered} className={progress.lastWrong ? "animate-shake" : undefined}>
              {/* top face, side face, then the front: a little 3D box */}
              <polygon points={`${cx},0 ${cx + cw},0 ${cx + cw + 5},-2 ${cx + 5},-2`} fill="#E6FBA6" />
              <polygon
                points={`${cx + cw},0 ${cx + cw + 5},-2 ${cx + cw + 5},${ch - 2} ${cx + cw},${ch}`}
                fill="#8DB52A"
              />
              <rect x={cx} y={0} width={cw} height={ch} fill={C.lime} stroke={C.ink} strokeWidth={2} />
              <rect x={cx + 5} y={6} width={cw - 10} height={16} fill={C.ink} />
              <rect x={cx + 7} y={8} width={cw - 14} height={4} fill={C.lamp} opacity={0.6} />
            </g>
          </g>
        </g>

        {/* ===== Clouds around the base ===== */}
        <Puff x={-8} y={GROUND_Y - 8} s={1.2} />
        <Puff x={86} y={GROUND_Y - 2} s={1.4} />
        <Puff x={190} y={GROUND_Y - 6} s={1.2} />
        <Puff x={246} y={GROUND_Y} s={1} />
      </svg>

      {sel && (
        <section className="mt-3 rounded-2xl border-[3px] border-ink bg-ink p-4 font-mono text-paper">
          <div className="text-[11px] tracking-wide text-lime">
            FLOOR {sel.n} · {sel.name}
          </div>
          {sel.ranks.map((lv) => {
            const r = RANKS[lv - 1];
            return (
              <div key={lv} className="mt-1.5 text-xs">
                <b>{r.title}</b> ({r.floor}) · {r.xp.toLocaleString("en-IN")} XP ·{" "}
                <span className="text-paper/70">
                  {lv === level
                    ? "you are here"
                    : lv < level
                      ? "unlocked"
                      : `${(r.xp - xp).toLocaleString("en-IN")} XP to go`}
                </span>
              </div>
            );
          })}
          <div className="mt-2 text-xs text-paper/70">
            Challenges: coming soon. The department is still locating the stairs.
          </div>
        </section>
      )}
    </div>
  );
}