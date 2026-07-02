import { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetGameLive,
  useGetGamePredictions,
  useGetRunnerConfigMatrix,
  useGetLeverageTiers,
  useGetPutAwayProfile,
  useGetEntropyScore,
  useGetBatterPitchProfile,
  useGetGamePlanDeviation,
} from "@workspace/api-client-react";
import type {
  LivePitch,
  PutAwayPitchEntry,
  BlendedPitchEntry,
  BatterPitchTypeEntry,
  GamePlanDeviationRow,
} from "@workspace/api-client-react";
import { ArrowLeft, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import BasesDiamond from "@/components/BasesDiamond";
import StrikeZone from "@/components/StrikeZone";
import PredictionPanels from "@/components/PredictionPanels";
import { getPitchColor } from "@/lib/pitchColors";
import { Card } from "@/components/ui/card";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

function computeRunnerConfig(onFirst: boolean, onSecond: boolean, onThird: boolean): string {
  const parts: string[] = [];
  if (onFirst) parts.push("1b");
  if (onSecond) parts.push("2b");
  if (onThird) parts.push("3b");
  if (parts.length === 0) return "empty";
  if (parts.length === 3) return "loaded";
  return parts.join("_");
}

function runnerConfigLabel(rc: string): string {
  const map: Record<string, string> = {
    empty: "Bases Empty",
    "1b": "Runner on 1st",
    "2b": "Runner on 2nd",
    "3b": "Runner on 3rd",
    "1b_2b": "Runners on 1st & 2nd",
    "1b_3b": "Runners on 1st & 3rd",
    "2b_3b": "Runners on 2nd & 3rd",
    loaded: "Bases Loaded",
  };
  return map[rc] ?? rc;
}

function computeTier(balls: number, strikes: number): "hitter" | "pitcher" | "neutral" {
  if ((balls === 3 && strikes <= 1) || (balls === 2 && strikes === 0)) return "hitter";
  if (balls <= 1 && strikes === 2) return "pitcher";
  return "neutral";
}

// ---------------------------------------------------------------------------
// Small sub-components
// ---------------------------------------------------------------------------

function CountDots({
  label, count, max, activeColor,
}: { label: string; count: number; max: number; activeColor: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">{label}</div>
      <div className="flex gap-1">
        {Array.from({ length: max }).map((_, i) => (
          <div
            key={i}
            className={cn("w-3 h-3 rounded-full border", i < count ? "border-transparent" : "border-muted-foreground/30 bg-transparent")}
            style={i < count ? { backgroundColor: activeColor } : {}}
          />
        ))}
      </div>
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="flex flex-col items-center">
      <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">{label}</div>
      <div className="text-sm font-bold font-mono">{value ?? "—"}</div>
    </div>
  );
}

function EntropyPill({ label, score }: { label: string; score: number }) {
  const colors: Record<string, string> = {
    Predictable: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    Moderate: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    Unpredictable: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  };
  const cls = colors[label] ?? colors.Moderate;
  return (
    <span className={cn("text-[10px] font-mono font-semibold px-2 py-0.5 rounded border", cls)}>
      Entropy {score.toFixed(1)}% · {label}
    </span>
  );
}

function ConfidenceBadge({ confidence }: { confidence: string }) {
  const colors: Record<string, string> = {
    High: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    Medium: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    Low: "bg-slate-500/20 text-slate-400 border-slate-500/30",
  };
  return (
    <span className={cn("text-[11px] font-mono font-semibold px-2 py-0.5 rounded border", colors[confidence] ?? colors.Low)}>
      {confidence} confidence
    </span>
  );
}

// ---------------------------------------------------------------------------
// Next Pitch Prediction Card (main blended card)
// ---------------------------------------------------------------------------

function NextPitchCard({ top, blended }: { top: BlendedPitchEntry; blended: BlendedPitchEntry[] }) {
  const second = blended[1];
  const third = blended[2];
  const color = getPitchColor(top.pitch_type);

  return (
    <Card className="p-5 bg-card border-border">
      <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase mb-3">
        Next Pitch Prediction
      </div>
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-black font-mono tracking-tight" style={{ color }}>
              {top.pitch_type}
            </span>
            <span className="text-3xl font-bold font-mono tabular-nums text-foreground">
              {top.pct.toFixed(1)}%
            </span>
          </div>
          <div className="text-sm text-muted-foreground mt-0.5">{top.pitch_name}</div>
          <div className="mt-2">
            <ConfidenceBadge confidence={top.confidence} />
          </div>
        </div>
        <div className="text-right space-y-1.5 min-w-[90px]">
          {second && (
            <div className="text-xs font-mono flex items-center justify-end gap-2">
              <span className="text-muted-foreground">2.</span>
              <span className="font-bold" style={{ color: getPitchColor(second.pitch_type) }}>
                {second.pitch_type}
              </span>
              <span className="text-foreground/70">{second.pct.toFixed(1)}%</span>
            </div>
          )}
          {third && (
            <div className="text-xs font-mono flex items-center justify-end gap-2">
              <span className="text-muted-foreground">3.</span>
              <span className="font-bold" style={{ color: getPitchColor(third.pitch_type) }}>
                {third.pitch_type}
              </span>
              <span className="text-foreground/70">{third.pct.toFixed(1)}%</span>
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 p-3 bg-muted/30 rounded-md border border-border/50">
        <p className="text-xs text-muted-foreground leading-relaxed">{top.why_short}</p>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Why This Prediction panel
// ---------------------------------------------------------------------------

function WhyPanel({ top, separation }: { top: BlendedPitchEntry; separation: number }) {
  const { components } = top;
  const rows = [
    { label: "Baseline", key: "baseline" as const },
    { label: "Count", key: "count" as const },
    { label: "Previous Pitch", key: "prev_pitch" as const },
    { label: "Previous 2 Pitches", key: "prev2_pitch" as const },
  ];

  return (
    <Card className="p-4 bg-card border-border">
      <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase mb-3">
        Why This Prediction?
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Component</th>
              <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Usage</th>
              <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Weight</th>
              <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Sample</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {rows.map(({ label, key }) => {
              const c = components[key];
              if (c.weight === 0) return null;
              return (
                <tr key={key} className="hover:bg-muted/20 transition-colors">
                  <td className="py-2 font-medium text-foreground/80">{label}</td>
                  <td className="py-2 text-right font-mono">{c.pct > 0 ? `${c.pct.toFixed(1)}%` : "—"}</td>
                  <td className="py-2 text-right font-mono text-muted-foreground">{c.weight.toFixed(0)}%</td>
                  <td className="py-2 text-right font-mono text-muted-foreground/70">
                    {c.n > 0 ? `n=${c.n.toLocaleString()}` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-border/50 text-xs text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground/60">vs baseline: </span>
          <span className={top.pp_vs_baseline >= 0 ? "text-emerald-400" : "text-rose-400"}>
            {top.pp_vs_baseline >= 0 ? "+" : ""}{top.pp_vs_baseline.toFixed(1)} pp
          </span>
        </span>
        <span>
          <span className="font-semibold text-foreground/60">gap vs #2: </span>
          <span className="font-mono">{separation.toFixed(1)} pp</span>
        </span>
        <span>
          <span className="font-semibold text-foreground/60">confidence: </span>
          <span className="font-mono">{top.confidence_score.toFixed(2)}</span>
        </span>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Batter Weakness panel
// ---------------------------------------------------------------------------

function BatterWeaknessPanel({
  profile,
  topPitchType,
  batterName,
}: {
  profile: BatterPitchTypeEntry[];
  topPitchType: string;
  batterName?: string | null;
}) {
  const topEntry = profile.find((p) => p.pitch_type === topPitchType);

  return (
    <Card className="p-4 bg-card border-border">
      <div className="flex items-baseline justify-between mb-3">
        <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
          Batter vs Pitch Type
        </div>
        {batterName && (
          <div className="text-[10px] text-muted-foreground/60">{batterName}</div>
        )}
      </div>

      {topEntry && (
        <div className="mb-3 p-2.5 bg-primary/5 border border-primary/20 rounded-md">
          <p className="text-xs text-muted-foreground leading-relaxed">
            <span className="font-semibold text-foreground/80">Matchup note: </span>
            {topEntry.n < 20 ? (
              "Low sample — not enough data to draw conclusions."
            ) : (
              <>
                {batterName ?? "Batter"} has{" "}
                {topEntry.whiff_rate != null ? (
                  <span className="font-mono font-semibold">{topEntry.whiff_rate.toFixed(0)}% whiff</span>
                ) : "unknown whiff"}{" "}
                {topEntry.woba != null ? (
                  <>and <span className="font-mono font-semibold">.{Math.round(topEntry.woba * 1000)}</span> wOBA</>
                ) : ""}{" "}
                vs {topEntry.pitch_name}s this season.
              </>
            )}
          </p>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Pitch</th>
              <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">n</th>
              <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Whiff%</th>
              <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">wOBA</th>
              <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">RV/100</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {profile.map((p) => {
              const isTop = p.pitch_type === topPitchType;
              return (
                <tr key={p.pitch_type} className={cn("hover:bg-muted/20 transition-colors", isTop && "bg-primary/5")}>
                  <td className="py-1.5 pr-3">
                    <span className="font-bold" style={{ color: getPitchColor(p.pitch_type) }}>
                      {p.pitch_type}
                    </span>
                    <span className="text-muted-foreground ml-1.5 hidden sm:inline">{p.pitch_name}</span>
                  </td>
                  <td className="py-1.5 text-right font-mono text-muted-foreground/60">
                    {p.n < 10 ? <span className="text-amber-500/70">Low</span> : p.n}
                  </td>
                  <td className="py-1.5 text-right font-mono">
                    {p.n < 10 ? "—" : p.whiff_rate != null ? `${p.whiff_rate.toFixed(0)}%` : "—"}
                  </td>
                  <td className="py-1.5 text-right font-mono">
                    {p.n < 10 ? "—" : p.woba != null ? `.${Math.round(p.woba * 1000).toString().padStart(3, "0")}` : "—"}
                  </td>
                  <td className="py-1.5 text-right font-mono">
                    {p.n < 10 ? "—" : p.run_value_per_100 != null ? (
                      <span className={p.run_value_per_100 > 0 ? "text-rose-400" : "text-emerald-400"}>
                        {p.run_value_per_100 > 0 ? "+" : ""}{p.run_value_per_100.toFixed(1)}
                      </span>
                    ) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Game Plan Deviation panel
// ---------------------------------------------------------------------------

function GamePlanDeviationPanel({
  rows,
  headline,
  totalToday,
  waiting,
}: {
  rows: GamePlanDeviationRow[];
  headline: string | null;
  totalToday: number;
  waiting: boolean;
}) {
  return (
    <Card className="p-4 bg-card border-border">
      <div className="flex items-baseline justify-between mb-3">
        <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
          Game Plan Deviation
        </div>
        {totalToday > 0 && (
          <div className="text-[10px] font-mono text-muted-foreground/60">
            {totalToday} pitches today
          </div>
        )}
      </div>

      {waiting ? (
        <p className="text-xs text-muted-foreground/60 text-center py-3">
          Waiting for more pitches before reading game plan.
        </p>
      ) : (
        <>
          {headline && (
            <div className="mb-3 p-2.5 bg-muted/30 border border-border/50 rounded-md">
              <p className="text-xs font-medium text-foreground/80">Today's plan: {headline}</p>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Pitch</th>
                  <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Today</th>
                  <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Season</th>
                  <th className="text-right pb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {rows.map((r) => {
                  const flagged = Math.abs(r.pp_diff) >= 8;
                  return (
                    <tr key={r.pitch_type} className="hover:bg-muted/20 transition-colors">
                      <td className="py-1.5 pr-3">
                        <span className="font-bold" style={{ color: getPitchColor(r.pitch_type) }}>
                          {r.pitch_type}
                        </span>
                        <span className="text-muted-foreground ml-1.5 hidden sm:inline">{r.pitch_name}</span>
                      </td>
                      <td className="py-1.5 text-right font-mono">
                        {r.today_n > 0 ? `${r.today_pct.toFixed(0)}%` : "—"}
                      </td>
                      <td className="py-1.5 text-right font-mono text-muted-foreground">
                        {r.season_pct.toFixed(0)}%
                      </td>
                      <td className="py-1.5 text-right font-mono">
                        <span className={cn(
                          flagged ? "font-bold" : "",
                          r.pp_diff > 0 ? "text-emerald-400" : r.pp_diff < 0 ? "text-rose-400" : "text-muted-foreground"
                        )}>
                          {r.pp_diff > 0 ? "+" : ""}{r.pp_diff.toFixed(0)} pp
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Runner Config card
// ---------------------------------------------------------------------------

function RunnerConfigCard({
  runnerConfig, pitches, n,
}: {
  runnerConfig: string;
  pitches: { pitch_type: string; pitch_name: string; pct: number; n: number }[];
  n: number;
}) {
  return (
    <Card className="p-4 bg-card border-border">
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">Runner Config</div>
          <div className="text-[11px] font-semibold text-foreground mt-0.5">{runnerConfigLabel(runnerConfig)}</div>
        </div>
        {n > 0 && (
          <div className="text-[10px] font-mono text-muted-foreground/60">n={n.toLocaleString()}</div>
        )}
      </div>
      {pitches.length === 0 ? (
        <div className="text-xs text-muted-foreground/60 text-center py-4">No data for this configuration</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
          {pitches.map((p) => (
            <div key={p.pitch_type} className="space-y-0.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold" style={{ color: getPitchColor(p.pitch_type) }}>{p.pitch_type}</span>
                <span className="font-mono text-foreground/80">{p.pct.toFixed(1)}%</span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${p.pct}%`, backgroundColor: getPitchColor(p.pitch_type) }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Put-Away Profile card
// ---------------------------------------------------------------------------

function PutAwayProfileCard({ pitches, totalN }: { pitches: PutAwayPitchEntry[]; totalN: number }) {
  return (
    <Card className="p-4 bg-card border-border">
      <div className="flex items-baseline justify-between mb-3">
        <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">Put-Away Profile</div>
        <div className="text-[10px] font-mono text-muted-foreground/60">2-strike · n={totalN.toLocaleString()}</div>
      </div>
      {pitches.length === 0 ? (
        <div className="text-xs text-muted-foreground/60 text-center py-4">No data available</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left pb-2 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Pitch</th>
                <th className="text-right pb-2 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Usage</th>
                <th className="text-right pb-2 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Whiff%</th>
                <th className="text-right pb-2 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">CSW%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {pitches.map((p) => (
                <tr key={p.pitch_type} className="hover:bg-muted/20 transition-colors">
                  <td className="py-2 pr-3">
                    <span className="font-bold" style={{ color: getPitchColor(p.pitch_type) }}>{p.pitch_type}</span>
                    <span className="text-muted-foreground ml-1.5">{p.pitch_name}</span>
                  </td>
                  <td className="py-2 text-right font-mono">{p.usage_pct.toFixed(1)}%</td>
                  <td className="py-2 text-right font-mono">{p.whiff_pct != null ? `${p.whiff_pct.toFixed(1)}%` : "—"}</td>
                  <td className="py-2 text-right font-mono">{p.csw_pct != null ? `${p.csw_pct.toFixed(1)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function LiveGame() {
  const params = useParams<{ gamePk: string }>();
  const [, navigate] = useLocation();
  const gamePk = params.gamePk ?? "";

  const [rawModelsOpen, setRawModelsOpen] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: game, isLoading, refetch: refetchGame } = useGetGameLive(gamePk as any);

  const pitcherId = game?.pitcher_id ?? 0;
  const batterId = (game as any)?.batter_id ?? null;
  const count = game ? `${game.balls}-${game.strikes}` : "0-0";

  // Linger: keep last at-bat pitches visible for 7s after at-bat resets
  const [displayedPitches, setDisplayedPitches] = useState<LivePitch[]>([]);
  const lingerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const pitches = game?.current_at_bat_pitches ?? [];
    if (pitches.length > 0) {
      if (lingerTimer.current) clearTimeout(lingerTimer.current);
      setDisplayedPitches(pitches);
    } else if (displayedPitches.length > 0) {
      lingerTimer.current = setTimeout(() => setDisplayedPitches([]), 7000);
    }
    return () => { if (lingerTimer.current) clearTimeout(lingerTimer.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.current_at_bat_pitches]);

  const currentPitches = game?.current_at_bat_pitches ?? [];

  const prevPitch = (() => {
    if (currentPitches.length === 0) return undefined;
    const last = currentPitches[currentPitches.length - 1];
    if (!last.pitch_type || !last.description) return undefined;
    return `${last.pitch_type} | ${last.description}`;
  })();

  const prev2Pitch = (() => {
    if (currentPitches.length < 2) return undefined;
    const older = currentPitches[currentPitches.length - 2];
    const newer = currentPitches[currentPitches.length - 1];
    if (!older.pitch_type || !older.description || !newer.pitch_type || !newer.description) return undefined;
    return `${older.pitch_type} | ${older.description} \u2192 ${newer.pitch_type} | ${newer.description}`;
  })();

  const batterHand = game?.batter_stand as "L" | "R" | undefined;

  const {
    data: predictions,
    isLoading: isLoadingPredictions,
    refetch: refetchPredictions,
  } = useGetGamePredictions(
    gamePk as any,
    {
      pitcher_id: pitcherId,
      count,
      prev_pitch: prevPitch,
      prev2_pitch: prev2Pitch,
      ...(batterHand ? { batter_hand: batterHand } : {}),
    },
    { query: { enabled: !!game && !!pitcherId } as any }
  );

  // Analytics hooks
  const analyticsEnabled = !!pitcherId && !!game;
  const analyticsParams = {
    pitcher_id: pitcherId,
    batter_hand: (batterHand ?? "ALL") as "L" | "R" | "ALL",
    season: 2026,
  };

  const { data: runnerConfigMatrix } = useGetRunnerConfigMatrix(analyticsParams, { enabled: analyticsEnabled } as any);
  const { data: leverageTiers } = useGetLeverageTiers(analyticsParams, { enabled: analyticsEnabled } as any);
  const { data: putawayProfile } = useGetPutAwayProfile(analyticsParams, { enabled: analyticsEnabled } as any);
  const { data: entropyScore } = useGetEntropyScore(analyticsParams, { enabled: analyticsEnabled } as any);

  const { data: batterProfile } = useGetBatterPitchProfile(
    batterId,
    2026,
    game?.batter_name ?? undefined,
    { enabled: !!batterId && !!game } as any,
  );

  const todayMix = (game as any)?.pitcher_game_pitch_mix ?? null;
  const { data: gamePlanDeviation } = useGetGamePlanDeviation(
    gamePk,
    pitcherId,
    todayMix,
    { enabled: analyticsEnabled } as any,
  );

  // Derived state
  const runnerConfig = game
    ? computeRunnerConfig(game.on_first ?? false, game.on_second ?? false, game.on_third ?? false)
    : "empty";

  const currentTier = game ? computeTier(game.balls, game.strikes) : "neutral";
  const currentTierData = leverageTiers?.find((t) => t.tier === currentTier);
  const leverageModel = currentTierData?.pitches.map((p) => ({
    pitch_type: p.pitch_type, pitch_name: p.pitch_name, pct: p.pct,
  }));
  const leverageModelN = currentTierData?.total_n ?? 0;

  const currentRunnerConfigData = runnerConfigMatrix?.find((rc) => rc.runner_config === runnerConfig);

  const blendedModel = predictions?.blended_model;
  const topPrediction = predictions?.top_prediction;
  const separationPp = predictions?.separation_pp ?? 0;

  useEffect(() => {
    const interval = setInterval(() => {
      refetchGame();
      refetchPredictions();
    }, 5000);
    return () => clearInterval(interval);
  }, [refetchGame, refetchPredictions]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!game) {
    return (
      <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        <p className="text-muted-foreground">Game data unavailable.</p>
        <button onClick={() => navigate("/live")} className="mt-4 text-sm text-primary underline-offset-4 hover:underline">
          Back to games
        </button>
      </div>
    );
  }

  const isUpcoming = game.status === "Preview" || game.status === "Pre-Game" || game.status === "Scheduled";

  return (
    <div className="flex-1 p-4 overflow-y-auto space-y-4 max-w-4xl mx-auto w-full pb-12">
      <button
        onClick={() => navigate("/live")}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Today's Games
      </button>

      {isUpcoming ? (
        <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border rounded-lg bg-card/30">
          <p className="text-lg font-medium mb-1">Game hasn't started</p>
          <p className="text-sm text-muted-foreground">Check back when the game begins for live pitch tracking.</p>
        </div>
      ) : (
        <>
          {/* 1. Game state header */}
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-1">
              <div className="text-2xl font-bold font-mono tabular-nums">
                {game.away_team} <span className="text-muted-foreground text-lg">vs</span> {game.home_team}
              </div>
              <div className="flex items-center gap-2">
                {gamePk === "test" && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    Demo
                  </span>
                )}
                <div className="text-xs font-mono text-muted-foreground bg-muted px-2 py-1 rounded">
                  {game.status}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6 mt-3">
              <div className="text-3xl font-bold font-mono tabular-nums">{game.away_score} – {game.home_score}</div>
              <div className="flex flex-col gap-0.5 text-sm font-mono">
                <span className="font-semibold">
                  {game.inning_half === "Top" ? "▲" : "▼"} {ordinal(game.inning)}
                </span>
                <div className="flex gap-1.5 items-center text-xs text-muted-foreground">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className={cn("w-2 h-2 rounded-full border", i < game.outs ? "bg-amber-400 border-amber-500" : "border-muted-foreground/40")}
                    />
                  ))}
                  <span className="ml-1">{game.outs} out{game.outs !== 1 ? "s" : ""}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Count / bases / pitcher-batter info */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border border-border rounded-lg p-3 flex flex-col items-center justify-center gap-3">
              <CountDots label="Balls" count={game.balls} max={4} activeColor="hsl(140 70% 50%)" />
              <CountDots label="Strikes" count={game.strikes} max={3} activeColor="hsl(10 90% 60%)" />
            </div>
            <div className="bg-card border border-border rounded-lg p-3 flex items-center justify-center">
              <BasesDiamond onFirst={game.on_first} onSecond={game.on_second} onThird={game.on_third} />
            </div>
            <div className="col-span-2 bg-card border border-border rounded-lg p-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">Pitcher</div>
                  <div className="font-semibold text-sm truncate">{game.pitcher_name ?? "—"}</div>
                  {entropyScore && (
                    <div className="mt-1">
                      <EntropyPill label={entropyScore.label} score={entropyScore.conditional_entropy} />
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">Batter</div>
                  <div className="font-semibold text-sm truncate">{game.batter_name ?? "—"}</div>
                </div>
              </div>
              <div className="border-t border-border pt-2">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono mb-1.5">Season Stats</div>
                <div className="flex flex-wrap gap-4">
                  <StatItem label="ERA" value={game.pitcher_season_era?.toFixed(2)} />
                  <StatItem label="IP" value={game.pitcher_season_ip?.toFixed(1)} />
                  <StatItem label="K" value={game.pitcher_season_k} />
                  <StatItem label="BB" value={game.pitcher_season_bb} />
                  <StatItem label="WHIP" value={game.pitcher_season_whip?.toFixed(2)} />
                </div>
              </div>
              <div className="border-t border-border pt-2">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono mb-1.5">This Game</div>
                <div className="flex flex-wrap gap-4">
                  <StatItem label="Pitches" value={game.pitcher_game_pitches} />
                  <StatItem label="K" value={game.pitcher_game_k} />
                  <StatItem label="BB" value={game.pitcher_game_bb} />
                  <StatItem label="H" value={game.pitcher_game_h} />
                  <StatItem label="ER" value={game.pitcher_game_er} />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Current at-bat strike zone */}
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase mb-4">Current At-Bat</div>
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <StrikeZone pitches={displayedPitches} />
              <div className="flex-1 min-w-0">
                {displayedPitches.length === 0 ? (
                  <p className="text-xs text-muted-foreground/60 pt-4">No pitches yet in this at-bat</p>
                ) : (
                  <div className="space-y-1.5">
                    {displayedPitches.map((p, idx) => (
                      <div key={idx} className="flex items-center gap-3 text-xs font-mono">
                        <span className="text-muted-foreground w-4">{p.pitch_number}.</span>
                        <span className="font-bold w-8">{p.pitch_type ?? "?"}</span>
                        <span className="text-muted-foreground truncate">{p.description ?? "—"}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4. Next Pitch Prediction card */}
          {isLoadingPredictions ? (
            <Card className="p-5 bg-card border-border animate-pulse">
              <div className="h-3 bg-muted rounded w-40 mb-4" />
              <div className="h-10 bg-muted rounded w-32 mb-2" />
              <div className="h-4 bg-muted rounded w-24" />
            </Card>
          ) : topPrediction && blendedModel ? (
            <NextPitchCard top={topPrediction} blended={blendedModel} />
          ) : null}

          {/* 5. Why This Prediction panel */}
          {topPrediction && blendedModel && !isLoadingPredictions && (
            <WhyPanel top={topPrediction} separation={separationPp} />
          )}

          {/* 6. Batter Weakness panel */}
          {batterProfile && batterProfile.pitch_type_profile.length > 0 && topPrediction && (
            <BatterWeaknessPanel
              profile={batterProfile.pitch_type_profile}
              topPitchType={topPrediction.pitch_type}
              batterName={batterProfile.batter_name ?? game.batter_name}
            />
          )}

          {/* 7. Game Plan Deviation panel */}
          {gamePlanDeviation && (
            <GamePlanDeviationPanel
              rows={gamePlanDeviation.rows}
              headline={gamePlanDeviation.headline}
              totalToday={gamePlanDeviation.total_today}
              waiting={gamePlanDeviation.waiting}
            />
          )}

          {/* 8. Collapsible raw model outputs */}
          <div className="border border-border rounded-lg overflow-hidden">
            <button
              className="w-full flex items-center justify-between px-4 py-3 bg-card hover:bg-muted/30 transition-colors text-left"
              onClick={() => setRawModelsOpen((v) => !v)}
            >
              <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                Model Components
              </span>
              {rawModelsOpen ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
            {rawModelsOpen && (
              <div className="p-4 bg-card space-y-4">
                <PredictionPanels
                  countModel={predictions?.count_model ?? []}
                  countModelN={predictions?.count_model_n ?? 0}
                  prevPitchModel={predictions?.prev_pitch_model ?? []}
                  prevPitchModelN={predictions?.prev_pitch_model_n ?? 0}
                  prevPitchEmpty={currentPitches.length === 0}
                  prev2PitchModel={predictions?.prev2_pitch_model ?? []}
                  prev2PitchModelN={predictions?.prev2_pitch_model_n ?? 0}
                  prev2PitchEmpty={currentPitches.length < 2}
                  leverageModel={leverageModel}
                  leverageModelN={leverageModelN}
                  leverageTier={currentTier}
                  isLoading={isLoadingPredictions}
                  batterHand={batterHand}
                />

                {runnerConfigMatrix && (
                  <RunnerConfigCard
                    runnerConfig={runnerConfig}
                    pitches={currentRunnerConfigData?.pitches ?? []}
                    n={currentRunnerConfigData?.n ?? 0}
                  />
                )}

                {putawayProfile && (
                  <PutAwayProfileCard pitches={putawayProfile.pitches} totalN={putawayProfile.total_n} />
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
