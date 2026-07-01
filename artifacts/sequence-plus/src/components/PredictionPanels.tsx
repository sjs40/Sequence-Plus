import { Card } from "@/components/ui/card";
import { getPitchColor } from "@/lib/pitchColors";

interface PredictionEntry {
  pitch_type: string;
  pitch_name: string;
  pct: number;
}

interface PredictionCardProps {
  title: string;
  subtitle?: string;
  predictions: PredictionEntry[];
  n: number;
  empty?: boolean;
  highlight?: boolean;
}

function PredictionCard({ title, subtitle, predictions, n, empty, highlight }: PredictionCardProps) {
  return (
    <Card
      className={`p-4 bg-card border-border flex-1 min-w-0 transition-colors ${highlight ? "border-primary/40 bg-primary/5" : ""}`}
    >
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
            {title}
          </div>
          {subtitle && (
            <div className="text-[9px] font-mono text-primary mt-0.5">{subtitle}</div>
          )}
        </div>
        {!empty && n > 0 && (
          <div className="text-[10px] font-mono text-muted-foreground/60">
            n={n.toLocaleString()}
          </div>
        )}
      </div>
      {empty ? (
        <div className="flex items-center justify-center h-24 text-xs text-muted-foreground/50 text-center leading-relaxed">
          Waiting for<br />first pitch
        </div>
      ) : predictions.length === 0 ? (
        <div className="flex items-center justify-center h-24 text-xs text-muted-foreground/60 text-center">
          No data available
        </div>
      ) : (
        <div className="space-y-2">
          {predictions.map((p) => (
            <div key={p.pitch_type} className="space-y-0.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold" style={{ color: getPitchColor(p.pitch_type) }}>
                  {p.pitch_type}
                </span>
                <span className="font-mono text-foreground/80">{p.pct.toFixed(1)}%</span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${p.pct}%`,
                    backgroundColor: getPitchColor(p.pitch_type),
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

interface PredictionPanelsProps {
  countModel: PredictionEntry[];
  countModelN: number;
  prevPitchModel: PredictionEntry[];
  prevPitchModelN: number;
  prevPitchEmpty: boolean;
  prev2PitchModel: PredictionEntry[];
  prev2PitchModelN: number;
  prev2PitchEmpty: boolean;
  leverageModel?: PredictionEntry[];
  leverageModelN?: number;
  leverageTier?: string;
  isLoading?: boolean;
  batterHand?: "L" | "R";
}

function tierLabel(tier: string | undefined): string {
  if (tier === "hitter") return "Hitter's Count";
  if (tier === "pitcher") return "Pitcher's Count";
  return "Neutral Count";
}

export default function PredictionPanels({
  countModel,
  countModelN,
  prevPitchModel,
  prevPitchModelN,
  prevPitchEmpty,
  prev2PitchModel,
  prev2PitchModelN,
  prev2PitchEmpty,
  leverageModel,
  leverageModelN,
  leverageTier,
  isLoading,
  batterHand,
}: PredictionPanelsProps) {
  const handLabel = batterHand === "L" ? "vs LHB" : batterHand === "R" ? "vs RHB" : null;
  const showLeverage = leverageModel !== undefined;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Pitch Predictions</div>
        {handLabel && (
          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
            {handLabel}
          </span>
        )}
      </div>
      <div className="flex gap-3 flex-col sm:flex-row">
        {isLoading ? (
          <>
            {["Count Model", "Prev Pitch Model", "Prev 2 Pitches Model", ...(showLeverage ? ["Count Leverage"] : [])].map((title) => (
              <Card key={title} className="p-4 bg-card border-border flex-1 min-w-0 animate-pulse">
                <div className="h-3 bg-muted rounded w-24 mb-3" />
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-4 bg-muted rounded" />
                  ))}
                </div>
              </Card>
            ))}
          </>
        ) : (
          <>
            <PredictionCard title="Count Model" predictions={countModel} n={countModelN} />
            <PredictionCard title="Prev Pitch Model" predictions={prevPitchModel} n={prevPitchModelN} empty={prevPitchEmpty} />
            <PredictionCard title="Prev 2 Pitches Model" predictions={prev2PitchModel} n={prev2PitchModelN} empty={prev2PitchEmpty} />
            {showLeverage && (
              <PredictionCard
                title="Count Leverage"
                subtitle={tierLabel(leverageTier)}
                predictions={leverageModel ?? []}
                n={leverageModelN ?? 0}
                highlight={true}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
