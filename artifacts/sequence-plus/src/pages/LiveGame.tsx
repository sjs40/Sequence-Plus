import { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetGameLive,
  useGetGamePredictions,
  useGetRunnerConfigMatrix,
  useGetLeverageTiers,
  useGetPutAwayProfile,
  useGetEntropyScore,
} from "@workspace/api-client-react";
import type { LivePitch, PutAwayPitchEntry } from "@workspace/api-client-react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import BasesDiamond from "@/components/BasesDiamond";
import StrikeZone from "@/components/StrikeZone";
import PredictionPanels from "@/components/PredictionPanels";
import { getPitchColor } from "@/lib/pitchColors";
import { Card } from "@/components/ui/card";

function CountDots({
  label,
  count,
  max,
  activeColor,
}: {
  label: string;
  count: number;
  max: number;
  activeColor: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
        {label}
      </div>
      <div className="flex gap-1">
        {Array.from({ length: max }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "w-3 h-3 rounded-full border",
              i < count ? "border-transparent" : "border-muted-foreground/30 bg-transparent"
            )}
            style={i < count ? { backgroundColor: activeColor } : {}}
          />
        ))}
      </div>
    </div>
  );
}

function StatItem({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">
        {label}
      </div>
      <div className="text-sm font-bold font-mono">{value ?? "—"}</div>
    </div>
  );
}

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

function RunnerConfigCard({
  runnerConfig,
  pitches,
  n,
}: {
  runnerConfig: string;
  pitches: { pitch_type: string; pitch_name: string; pct: number; n: number }[];
  n: number;
}) {
  return (
    <Card className="p-4 bg-card border-border">
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
            Runner Config
          </div>
          <div className="text-[11px] font-semibold text-foreground mt-0.5">
            {runnerConfigLabel(runnerConfig)}
          </div>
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
                <span className="font-bold" style={{ color: getPitchColor(p.pitch_type) }}>
                  {p.pitch_type}
                </span>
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

function PutAwayProfileCard({ pitches, totalN }: { pitches: PutAwayPitchEntry[]; totalN: number }) {
  return (
    <Card className="p-4 bg-card border-border">
      <div className="flex items-baseline justify-between mb-3">
        <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
          Put-Away Profile
        </div>
        <div className="text-[10px] font-mono text-muted-foreground/60">
          2-strike · n={totalN.toLocaleString()}
        </div>
      </div>
      {pitches.length === 0 ? (
        <div className="text-xs text-muted-foreground/60 text-center py-4">No data available</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left pb-2 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">
                  Pitch
                </th>
                <th className="text-right pb-2 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">
                  Usage
                </th>
                <th className="text-right pb-2 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">
                  Whiff%
                </th>
                <th className="text-right pb-2 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">
                  CSW%
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {pitches.map((p) => (
                <tr key={p.pitch_type} className="hover:bg-muted/20 transition-colors">
                  <td className="py-2 pr-3">
                    <span className="font-bold" style={{ color: getPitchColor(p.pitch_type) }}>
                      {p.pitch_type}
                    </span>
                    <span className="text-muted-foreground ml-1.5">{p.pitch_name}</span>
                  </td>
                  <td className="py-2 text-right font-mono">{p.usage_pct.toFixed(1)}%</td>
                  <td className="py-2 text-right font-mono">
                    {p.whiff_pct != null ? `${p.whiff_pct.toFixed(1)}%` : "—"}
                  </td>
                  <td className="py-2 text-right font-mono">
                    {p.csw_pct != null ? `${p.csw_pct.toFixed(1)}%` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function LiveGame() {
  const params = useParams<{ gamePk: string }>();
  const [, navigate] = useLocation();
  const gamePk = params.gamePk ?? "";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: game, isLoading, refetch: refetchGame } = useGetGameLive(gamePk as any);

  const pitcherId = game?.pitcher_id ?? 0;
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
    return () => {
      if (lingerTimer.current) clearTimeout(lingerTimer.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.current_at_bat_pitches]);

  // Predictions use real current at-bat pitches (not lingered display)
  const currentPitches = game?.current_at_bat_pitches ?? [];

  const prevPitch = (() => {
    if (currentPitches.length === 0) return undefined;
    const last = currentPitches[currentPitches.length - 1];
    if (!last.pitch_type || !last.description) return undefined;
    return `${last.pitch_type} | ${last.description}`;
  })();

  const prev2Pitch = (() => {
    if (currentPitches.length < 2) return undefined;
    const olderPitch = currentPitches[currentPitches.length - 2];
    const newerPitch = currentPitches[currentPitches.length - 1];
    if (
      !olderPitch.pitch_type ||
      !olderPitch.description ||
      !newerPitch.pitch_type ||
      !newerPitch.description
    )
      return undefined;
    return `${olderPitch.pitch_type} | ${olderPitch.description} \u2192 ${newerPitch.pitch_type} | ${newerPitch.description}`;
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

  // Analytics hooks — pitcher-season level, re-fetch when pitcher or hand changes
  const analyticsEnabled = !!pitcherId && !!game;
  const analyticsParams = {
    pitcher_id: pitcherId,
    batter_hand: (batterHand ?? "ALL") as "L" | "R" | "ALL",
    season: 2026,
  };

  const { data: runnerConfigMatrix } = useGetRunnerConfigMatrix(analyticsParams, {
    enabled: analyticsEnabled,
  } as any);

  const { data: leverageTiers } = useGetLeverageTiers(analyticsParams, {
    enabled: analyticsEnabled,
  } as any);

  const { data: putawayProfile } = useGetPutAwayProfile(analyticsParams, {
    enabled: analyticsEnabled,
  } as any);

  const { data: entropyScore } = useGetEntropyScore(analyticsParams, {
    enabled: analyticsEnabled,
  } as any);

  // Derive current state context
  const runnerConfig = game
    ? computeRunnerConfig(game.on_first ?? false, game.on_second ?? false, game.on_third ?? false)
    : "empty";

  const currentTier = game ? computeTier(game.balls, game.strikes) : "neutral";
  const currentTierData = leverageTiers?.find((t) => t.tier === currentTier);
  const leverageModel = currentTierData?.pitches.map((p) => ({
    pitch_type: p.pitch_type,
    pitch_name: p.pitch_name,
    pct: p.pct,
  }));
  const leverageModelN = currentTierData?.total_n ?? 0;

  const currentRunnerConfigData = runnerConfigMatrix?.find((rc) => rc.runner_config === runnerConfig);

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
        <button
          onClick={() => navigate("/live")}
          className="mt-4 text-sm text-primary underline-offset-4 hover:underline"
        >
          Back to games
        </button>
      </div>
    );
  }

  const isUpcoming =
    game.status === "Preview" ||
    game.status === "Pre-Game" ||
    game.status === "Scheduled";

  return (
    <div className="flex-1 p-4 overflow-y-auto space-y-5 max-w-4xl mx-auto w-full pb-12">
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
          <p className="text-sm text-muted-foreground">
            Check back when the game begins for live pitch tracking.
          </p>
        </div>
      ) : (
        <>
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-1">
              <div className="text-2xl font-bold font-mono tabular-nums">
                {game.away_team}{" "}
                <span className="text-muted-foreground text-lg">vs</span>{" "}
                {game.home_team}
              </div>
              <div className="text-xs font-mono text-muted-foreground bg-muted px-2 py-1 rounded">
                {game.status}
              </div>
            </div>
            <div className="flex items-center gap-6 mt-3">
              <div className="text-3xl font-bold font-mono tabular-nums">
                {game.away_score} – {game.home_score}
              </div>
              <div className="flex flex-col gap-0.5 text-sm font-mono">
                <span className="font-semibold">
                  {game.inning_half === "Top" ? "▲" : "▼"} {ordinal(game.inning)}
                </span>
                <div className="flex gap-1.5 items-center text-xs text-muted-foreground">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className={cn(
                        "w-2 h-2 rounded-full border",
                        i < game.outs
                          ? "bg-amber-400 border-amber-500"
                          : "border-muted-foreground/40"
                      )}
                    />
                  ))}
                  <span className="ml-1">
                    {game.outs} out{game.outs !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border border-border rounded-lg p-3 flex flex-col items-center justify-center gap-3">
              <CountDots
                label="Balls"
                count={game.balls}
                max={4}
                activeColor="hsl(140 70% 50%)"
              />
              <CountDots
                label="Strikes"
                count={game.strikes}
                max={3}
                activeColor="hsl(10 90% 60%)"
              />
            </div>

            <div className="bg-card border border-border rounded-lg p-3 flex items-center justify-center">
              <BasesDiamond
                onFirst={game.on_first}
                onSecond={game.on_second}
                onThird={game.on_third}
              />
            </div>

            <div className="col-span-2 bg-card border border-border rounded-lg p-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">
                    Pitcher
                  </div>
                  <div className="font-semibold text-sm truncate">
                    {game.pitcher_name ?? "—"}
                  </div>
                  {entropyScore && (
                    <div className="mt-1">
                      <EntropyPill
                        label={entropyScore.label}
                        score={entropyScore.conditional_entropy}
                      />
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">
                    Batter
                  </div>
                  <div className="font-semibold text-sm truncate">
                    {game.batter_name ?? "—"}
                  </div>
                </div>
              </div>
              <div className="border-t border-border pt-2">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono mb-1.5">
                  Season Stats
                </div>
                <div className="flex flex-wrap gap-4">
                  <StatItem label="ERA" value={game.pitcher_season_era?.toFixed(2)} />
                  <StatItem label="IP" value={game.pitcher_season_ip?.toFixed(1)} />
                  <StatItem label="K" value={game.pitcher_season_k} />
                  <StatItem label="BB" value={game.pitcher_season_bb} />
                  <StatItem label="WHIP" value={game.pitcher_season_whip?.toFixed(2)} />
                </div>
              </div>
              <div className="border-t border-border pt-2">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono mb-1.5">
                  This Game
                </div>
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

          <div className="bg-card border border-border rounded-lg p-4">
            <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase mb-4">
              Current At-Bat
            </div>
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <StrikeZone pitches={displayedPitches} />
              <div className="flex-1 min-w-0">
                {displayedPitches.length === 0 ? (
                  <p className="text-xs text-muted-foreground/60 pt-4">
                    No pitches yet in this at-bat
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {displayedPitches.map((p, idx) => (
                      <div key={idx} className="flex items-center gap-3 text-xs font-mono">
                        <span className="text-muted-foreground w-4">{p.pitch_number}.</span>
                        <span className="font-bold w-8">{p.pitch_type ?? "?"}</span>
                        <span className="text-muted-foreground truncate">
                          {p.description ?? "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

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
            <PutAwayProfileCard
              pitches={putawayProfile.pitches}
              totalN={putawayProfile.total_n}
            />
          )}
        </>
      )}
    </div>
  );
}
