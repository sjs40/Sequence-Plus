import { Card } from "@/components/ui/card";
import { getPitchColor } from "@/lib/pitchColors";

interface PredictionEntry {
  pitch_type: string;
  pitch_name: string;
  pct: number;
}

interface PredictionPanelsProps {
  countModel: PredictionEntry[];
  prevPitchModel: PredictionEntry[];
  prev2PitchModel: PredictionEntry[];
  isLoading?: boolean;
}

function PredictionCard({ title, predictions }: { title: string; predictions: PredictionEntry[] }) {
  return (
    <Card className="p-4 bg-card border-border flex-1 min-w-0">
      <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase mb-3">{title}</div>
      {predictions.length === 0 ? (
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

export default function PredictionPanels({
  countModel,
  prevPitchModel,
  prev2PitchModel,
  isLoading,
}: PredictionPanelsProps) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Pitch Predictions</div>
      <div className="flex gap-3 flex-col sm:flex-row">
        {isLoading ? (
          <>
            {["Count Model", "Prev Pitch Model", "Prev 2 Pitches Model"].map((title) => (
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
            <PredictionCard title="Count Model" predictions={countModel} />
            <PredictionCard title="Prev Pitch Model" predictions={prevPitchModel} />
            <PredictionCard title="Prev 2 Pitches Model" predictions={prev2PitchModel} />
          </>
        )}
      </div>
    </div>
  );
}
