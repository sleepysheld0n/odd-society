// [x, width, height] for each building, drawn upward from the bottom edge
const LAYERS: { fill: string; items: number[][] }[] = [
  {
    fill: "#D9D4C6",
    items: [[0,90,300],[90,70,380],[160,110,260],[270,80,420],[350,100,330],[450,70,390],[520,120,280],[640,80,430],[720,90,340],[810,110,400],[920,70,300],[990,100,440],[1090,90,350],[1180,120,280],[1300,80,410],[1380,100,330],[1480,120,390]],
  },
  {
    fill: "#C2BDAF",
    items: [[20,100,220],[120,80,300],[200,120,200],[320,90,320],[410,100,240],[510,80,290],[590,130,210],[720,90,330],[810,100,250],[910,120,300],[1030,80,220],[1110,100,340],[1210,90,260],[1300,120,210],[1420,100,310],[1520,80,240]],
  },
  {
    fill: "#A7A396",
    items: [[0,120,140],[130,90,200],[220,110,150],[340,80,230],[420,130,160],[560,90,210],[650,110,140],[760,100,220],[860,120,150],[980,90,240],[1070,110,170],[1180,100,210],[1280,130,150],[1410,90,230],[1500,100,160]],
  },
];

function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#F6F3E8">
      <rect x="50" y="-12" width="40" height="12" />
      <rect x="20" y="0" width="100" height="16" />
      <rect x="0" y="16" width="150" height="16" />
      <rect x="10" y="32" width="130" height="14" />
    </g>
  );
}

export default function CityBackdrop() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
    >
      <defs>
        <pattern id="windows" width="14" height="16" patternUnits="userSpaceOnUse">
          <rect x="4" y="4" width="5" height="7" fill="#FFFFFF" opacity="0.5" />
        </pattern>
      </defs>

      <Cloud x={90} y={310} s={1.3} />
      <Cloud x={560} y={260} s={1} />
      <Cloud x={1020} y={360} s={1.5} />
      <Cloud x={1360} y={290} s={1} />

      {LAYERS.map((layer, li) => (
        <g key={li}>
          {layer.items.map(([x, w, h], i) => (
            <g key={i}>
              <rect x={x} y={900 - h} width={w} height={h} fill={layer.fill} />
              <rect x={x} y={900 - h} width={w} height={h} fill="url(#windows)" opacity="0.18" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}