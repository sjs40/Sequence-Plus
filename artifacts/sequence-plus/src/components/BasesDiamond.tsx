interface BasesDiamondProps {
  onFirst: boolean;
  onSecond: boolean;
  onThird: boolean;
}

const SIZE = 72;
const CENTER_X = SIZE / 2;
const CENTER_Y = SIZE / 2;
const DIST = 22;

const bases = {
  first: { x: CENTER_X + DIST, y: CENTER_Y, label: "1B" },
  second: { x: CENTER_X, y: CENTER_Y - DIST, label: "2B" },
  third: { x: CENTER_X - DIST, y: CENTER_Y, label: "3B" },
  home: { x: CENTER_X, y: CENTER_Y + DIST, label: "H" },
};

const DIAMOND_POINTS = [
  `${bases.home.x},${bases.home.y}`,
  `${bases.first.x},${bases.first.y}`,
  `${bases.second.x},${bases.second.y}`,
  `${bases.third.x},${bases.third.y}`,
].join(" ");

export default function BasesDiamond({ onFirst, onSecond, onThird }: BasesDiamondProps) {
  const occupied = { first: onFirst, second: onSecond, third: onThird, home: false };

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-[10px] text-muted-foreground font-mono tracking-wider uppercase">Runners</div>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <polygon
          points={DIAMOND_POINTS}
          fill="none"
          stroke="hsl(215 20% 35%)"
          strokeWidth={1.5}
        />
        {(["second", "third", "first"] as const).map((base) => (
          <rect
            key={base}
            x={bases[base].x - 7}
            y={bases[base].y - 7}
            width={14}
            height={14}
            rx={2}
            transform={`rotate(45, ${bases[base].x}, ${bases[base].y})`}
            fill={occupied[base] ? "hsl(40 100% 55%)" : "hsl(215 20% 18%)"}
            stroke={occupied[base] ? "hsl(40 100% 70%)" : "hsl(215 20% 35%)"}
            strokeWidth={1.5}
          />
        ))}
        <polygon
          points={`${bases.home.x},${bases.home.y - 6} ${bases.home.x + 5},${bases.home.y + 2} ${bases.home.x},${bases.home.y + 5} ${bases.home.x - 5},${bases.home.y + 2}`}
          fill="hsl(215 20% 25%)"
          stroke="hsl(215 20% 40%)"
          strokeWidth={1}
        />
      </svg>
    </div>
  );
}
