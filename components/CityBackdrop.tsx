"use client";
import { useEffect, useRef } from "react";

const BASE = 900;   // ground line of the scene
const CELL_W = 14;  // window grid
const CELL_H = 18;
const SIDE = 10;    // how far each building's side face sticks out

// Repeatable "random" numbers: the server and the browser must draw the same city
function rand(n: number) {
  let x = Math.imul(n + 1, 374761393) + 668265263;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

type Building = { x: number; w: number; h: number; antenna: boolean; tank: boolean };
type LayerDef = {
  depth: number;   // parallax strength: how far this layer shifts with the mouse
  front: string;
  side: string;
  top: string;
  dark: string;    // unlit window colour
  lit: string;     // lit window colour
  chance: number;  // how many windows are lit (0 to 1)
  city: Building[];
};

function makeCity(seed: number, minW: number, maxW: number, minH: number, maxH: number): Building[] {
  const city: Building[] = [];
  let x = -160;
  for (let i = 0; x < 1760; i++) {
    const w = Math.round(minW + rand(seed + i * 5) * (maxW - minW));
    const h = Math.round(minH + rand(seed + i * 5 + 1) * (maxH - minH));
    city.push({
      x, w, h,
      antenna: rand(seed + i * 5 + 2) > 0.7,
      tank: rand(seed + i * 5 + 3) > 0.75,
    });
    x += w + SIDE + 2 + Math.round(rand(seed + i * 5 + 4) * 18);
  }
  return city;
}

// Far to near. Tweak the colours, heights and "chance" to taste.
const LAYERS: LayerDef[] = [
  { depth: 5,  front: "#DAD5CB", side: "#C7C1BC", top: "#E6E2D8", dark: "#CBC5BC", lit: "#F6E7A5", chance: 0.05, city: makeCity(11, 70, 120, 200, 440) },
  { depth: 12, front: "#C6BFBA", side: "#B0A8A8", top: "#D3CDC8", dark: "#B3ABA8", lit: "#F2D34F", chance: 0.09, city: makeCity(23, 70, 130, 170, 380) },
  { depth: 24, front: "#A59DA5", side: "#8C8392", top: "#B5AEB5", dark: "#8F8793", lit: "#F2D34F", chance: 0.13, city: makeCity(37, 80, 140, 130, 320) },
  { depth: 40, front: "#7E7787", side: "#645D6E", top: "#8F8898", dark: "#6A6375", lit: "#F2D34F", chance: 0.17, city: makeCity(51, 90, 150, 90, 230) },
];

function Layer({ li, layer }: { li: number; layer: LayerDef }) {
  return (
    <g
      style={{
        transform: `translateX(calc(var(--mx, 0) * ${layer.depth}px))`,
        transition: "transform 450ms ease-out",
      }}
    >
      <defs>
        <pattern id={`win-${li}`} width={CELL_W} height={CELL_H} patternUnits="userSpaceOnUse">
          <rect x="4" y="5" width="6" height="9" fill={layer.dark} />
        </pattern>
      </defs>

      {layer.city.map((b, i) => {
        const y = BASE - b.h;
        // The window grid is snapped to whole cells so no window gets cut in half
        const c0 = Math.ceil((b.x + 4) / CELL_W);
        const c1 = Math.floor((b.x + b.w - 4) / CELL_W);
        const r0 = Math.ceil((y + 10) / CELL_H);
        const r1 = BASE / CELL_H;

        const lit: { c: number; r: number; blink: boolean }[] = [];
        for (let c = c0; c < c1; c++) {
          for (let r = r0; r < r1; r++) {
            const n = rand(li * 100003 + c * 131 + r * 7919);
            if (n < layer.chance) lit.push({ c, r, blink: n < layer.chance * 0.3 });
          }
        }

        return (
          <g key={i}>
            {/* front, side and roof faces: this is what makes it look solid */}
            <rect x={b.x} y={y} width={b.w} height={b.h} fill={layer.front} />
            <polygon
              points={`${b.x + b.w},${y} ${b.x + b.w + SIDE},${y - 5} ${b.x + b.w + SIDE},${BASE} ${b.x + b.w},${BASE}`}
              fill={layer.side}
            />
            <polygon
              points={`${b.x},${y} ${b.x + b.w},${y} ${b.x + b.w + SIDE},${y - 5} ${b.x + SIDE},${y - 5}`}
              fill={layer.top}
            />
            {b.antenna && <rect x={b.x + Math.floor(b.w / 2)} y={y - 22} width={2} height={18} fill={layer.side} />}
            {b.tank && <rect x={b.x + 8} y={y - 12} width={14} height={8} fill={layer.side} />}

            {/* unlit windows (one cheap pattern), then the lit ones on top */}
            {c1 > c0 && r1 > r0 && (
              <rect
                x={c0 * CELL_W} y={r0 * CELL_H}
                width={(c1 - c0) * CELL_W} height={(r1 - r0) * CELL_H}
                fill={`url(#win-${li})`}
              />
            )}
            {lit.map(({ c, r, blink }) => (
              <rect
                key={`${c}-${r}`}
                x={c * CELL_W + 4} y={r * CELL_H + 5} width={6} height={9}
                fill={layer.lit}
                className={blink ? "twinkle" : undefined}
                style={blink ? { animationDelay: `${-(c * 7 + r * 3) % 9}s` } : undefined}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
}

// Stepped bands of haze: distant layers fade into the sky without a smooth gradient
function Haze() {
  return (
    <g fill="#E9E6D9">
      <rect x="-200" y="500" width="2000" height="400" opacity="0.07" />
      <rect x="-200" y="600" width="2000" height="300" opacity="0.07" />
      <rect x="-200" y="700" width="2000" height="200" opacity="0.07" />
      <rect x="-200" y="800" width="2000" height="100" opacity="0.07" />
    </g>
  );
}

function Cloud({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="animate-drift" style={{ animationDelay: `${-delay}s` }}>
        <rect x="50" y="-12" width="44" height="12" fill="#FBF9F1" />
        <rect x="20" y="0" width="110" height="16" fill="#FBF9F1" />
        <rect x="0" y="16" width="160" height="16" fill="#F6F3E8" />
        <rect x="0" y="32" width="160" height="12" fill="#E5E0D2" />
        <rect x="14" y="44" width="124" height="6" fill="#D2CDBE" />
      </g>
    </g>
  );
}

// An elevated railway with a tiny train crossing the bottom of the scene
function Track() {
  const pillars = Array.from({ length: 24 }, (_, i) => i * 90 - 100);
  return (
    <g style={{ transform: "translateX(calc(var(--mx, 0) * 55px))", transition: "transform 450ms ease-out" }}>
      <g fill="#4F4A5E">
        <rect x="-300" y="812" width="2200" height="8" />
        {pillars.map((x) => (
          <rect key={x} x={x} y="820" width="8" height="80" />
        ))}
      </g>
      <g className="animate-train">
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${i * 46} 0)`}>
            <rect x="0" y="788" width="42" height="24" fill="#EDE9DC" />
            <rect x="0" y="806" width="42" height="6" fill="#B8B2A4" />
            {[0, 1, 2].map((w) => (
              <rect key={w} x={5 + w * 12} y="794" width="8" height="8" fill="#F2D34F" />
            ))}
          </g>
        ))}
      </g>
    </g>
  );
}

export default function CityBackdrop() {
  const ref = useRef<SVGSVGElement>(null);

  // Parallax: the mouse position nudges each layer by a different amount
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      el.style.setProperty("--mx", String((e.clientX / window.innerWidth - 0.5) * -2));
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <svg
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
    >
      <Cloud x={90} y={170} s={1.3} delay={0} />
      <Cloud x={560} y={110} s={1} delay={9} />
      <Cloud x={1020} y={210} s={1.5} delay={17} />
      <Cloud x={1360} y={120} s={1} delay={26} />

      <Layer li={0} layer={LAYERS[0]} />
      <Haze />
      <Layer li={1} layer={LAYERS[1]} />
      <Haze />
      <Layer li={2} layer={LAYERS[2]} />
      <Haze />
      <Layer li={3} layer={LAYERS[3]} />

      <Track />

      {/* cloud bank in front of everything, like the base of your reference */}
      <Cloud x={-60} y={800} s={1.6} delay={4} />
      <Cloud x={260} y={830} s={1.4} delay={12} />
      <Cloud x={560} y={810} s={1.8} delay={20} />
      <Cloud x={900} y={835} s={1.5} delay={7} />
      <Cloud x={1220} y={805} s={1.7} delay={15} />
      <Cloud x={1500} y={830} s={1.4} delay={24} />
    </svg>
  );
}