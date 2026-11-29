type Props = {
  rows: string[];
  palette: Record<string, string>;
  scale?: number;
  className?: string;
};

export default function PixelSprite({ rows, palette, scale = 4, className }: Props) {
  const h = rows.length;
  const w = rows[0].length;
  return (
    <svg
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      className={className}
      aria-hidden
    >
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          palette[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={palette[c]} /> : null
        )
      )}
    </svg>
  );
}