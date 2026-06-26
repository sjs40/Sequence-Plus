import { getPitchColor } from "@/lib/pitchColors";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Pitch {
  pitch_type?: string | null;
  description?: string | null;
  px?: number | null;
  pz?: number | null;
  pitch_number: number;
}

interface StrikeZoneProps {
  pitches: Pitch[];
}

const SZ_WIDTH = 200;
const SZ_HEIGHT = 220;

const PLATE_WIDTH = 17 / 12;
const SZ_TOP = 3.5;
const SZ_BOT = 1.5;

function toSvgX(px: number): number {
  const pxRange = 2.0;
  return SZ_WIDTH / 2 + (px / pxRange) * (SZ_WIDTH * 0.38);
}

function toSvgY(pz: number): number {
  const totalRange = SZ_TOP - SZ_BOT + 0.5;
  return SZ_HEIGHT - ((pz - SZ_BOT + 0.25) / totalRange) * (SZ_HEIGHT * 0.9) - SZ_HEIGHT * 0.05;
}

const szLeft = toSvgX(-PLATE_WIDTH / 2);
const szRight = toSvgX(PLATE_WIDTH / 2);
const szTop = toSvgY(SZ_TOP);
const szBot = toSvgY(SZ_BOT);
const szW = szRight - szLeft;
const szH = szBot - szTop;

export default function StrikeZone({ pitches }: StrikeZoneProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-[10px] text-muted-foreground font-mono tracking-wider uppercase">Strike Zone</div>
      <svg
        width={SZ_WIDTH}
        height={SZ_HEIGHT}
        viewBox={`0 0 ${SZ_WIDTH} ${SZ_HEIGHT}`}
        className="rounded bg-card border border-border"
      >
        <rect
          x={szLeft}
          y={szTop}
          width={szW}
          height={szH}
          fill="none"
          stroke="hsl(215 20% 40%)"
          strokeWidth={1.5}
        />
        {[1, 2].map((i) => (
          <line
            key={`v${i}`}
            x1={szLeft + (szW * i) / 3}
            y1={szTop}
            x2={szLeft + (szW * i) / 3}
            y2={szBot}
            stroke="hsl(215 15% 30%)"
            strokeWidth={0.5}
          />
        ))}
        {[1, 2].map((i) => (
          <line
            key={`h${i}`}
            x1={szLeft}
            y1={szTop + (szH * i) / 3}
            x2={szRight}
            y2={szTop + (szH * i) / 3}
            stroke="hsl(215 15% 30%)"
            strokeWidth={0.5}
          />
        ))}

        {pitches.map((pitch, idx) => {
          if (pitch.px == null || pitch.pz == null) return null;
          const cx = toSvgX(pitch.px);
          const cy = toSvgY(pitch.pz);
          const color = getPitchColor(pitch.pitch_type ?? "");
          return (
            <Tooltip key={idx}>
              <TooltipTrigger asChild>
                <circle
                  cx={cx}
                  cy={cy}
                  r={8}
                  fill={color}
                  fillOpacity={0.85}
                  stroke="white"
                  strokeWidth={1}
                  className="cursor-pointer"
                />
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                <div className="font-bold">{pitch.pitch_type ?? "?"}</div>
                <div className="text-muted-foreground">{pitch.description ?? ""}</div>
              </TooltipContent>
            </Tooltip>
          );
        })}

        {pitches.map((pitch, idx) => {
          if (pitch.px == null || pitch.pz == null) return null;
          const cx = toSvgX(pitch.px);
          const cy = toSvgY(pitch.pz);
          return (
            <text
              key={`label-${idx}`}
              x={cx}
              y={cy + 4}
              textAnchor="middle"
              fontSize={7}
              fill="white"
              fontWeight="bold"
              style={{ pointerEvents: "none" }}
            >
              {pitch.pitch_type ?? "?"}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
