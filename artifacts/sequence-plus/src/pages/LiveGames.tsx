import { useEffect } from "react";
import { useLocation } from "wouter";
import { useGetGamesToday } from "@workspace/api-client-react";
import type { GameSummary } from "@workspace/api-client-react";
import { Loader2, Radio, Clock, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

function formatEasternTime(isoString: string): string {
  try {
    return (
      new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "America/New_York",
      }).format(new Date(isoString)) + " ET"
    );
  } catch {
    return isoString;
  }
}

function OutDots({ outs }: { outs: number }) {
  return (
    <div className="flex gap-1 items-center">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={cn(
            "w-2 h-2 rounded-full border",
            i < outs
              ? "bg-amber-400 border-amber-500"
              : "bg-transparent border-muted-foreground/40"
          )}
        />
      ))}
    </div>
  );
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

export default function LiveGames() {
  const { data: games = [], isLoading, refetch } = useGetGamesToday();

  useEffect(() => {
    const interval = setInterval(() => refetch(), 60_000);
    return () => clearInterval(interval);
  }, [refetch]);

  const liveGames = games.filter((g) => g.status === "live");
  const upcomingGames = games.filter((g) => g.status === "upcoming");
  const finalGames = games.filter((g) => g.status === "final");

  return (
    <div className="flex-1 p-6 overflow-y-auto max-w-3xl mx-auto w-full">
      <div className="flex items-center gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-red-500 animate-pulse" />
          <h1 className="text-xl font-bold tracking-tight">Live Games</h1>
        </div>
        {isLoading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
      </div>

      {!isLoading && games.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-lg bg-card/30">
          <Clock className="w-10 h-10 text-muted-foreground mb-3" />
          <p className="text-muted-foreground font-medium">No games scheduled for today</p>
        </div>
      )}

      {liveGames.length > 0 && (
        <section className="mb-6 space-y-2">
          <div className="text-[10px] font-semibold tracking-widest text-red-500 uppercase flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            Live
          </div>
          {liveGames.map((game) => (
            <GameCard key={game.game_pk} game={game} />
          ))}
        </section>
      )}

      {upcomingGames.length > 0 && (
        <section className="mb-6 space-y-2">
          <div className="text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
            Upcoming
          </div>
          {upcomingGames.map((game) => (
            <GameCard key={game.game_pk} game={game} />
          ))}
        </section>
      )}

      {finalGames.length > 0 && (
        <section className="mb-6 space-y-2">
          <div className="text-[10px] font-semibold tracking-widest text-muted-foreground uppercase flex items-center gap-1.5">
            <CheckCircle2 className="w-3 h-3" />
            Final
          </div>
          {finalGames.map((game) => (
            <GameCard key={game.game_pk} game={game} />
          ))}
        </section>
      )}
    </div>
  );
}

function GameCard({ game }: { game: GameSummary }) {
  const [, navigate] = useLocation();

  const isLive = game.status === "live";
  const isFinal = game.status === "final";
  const isUpcoming = game.status === "upcoming";
  const isClickable = isLive || isFinal;

  function handleClick() {
    if (isClickable) {
      navigate(`/live/${game.game_pk}`);
    }
  }

  return (
    <div
      onClick={handleClick}
      className={cn(
        "border rounded-lg p-4 transition-all",
        isLive &&
          "bg-card border-red-500/30 hover:border-red-500/60 cursor-pointer hover:bg-card/80",
        isFinal &&
          "bg-card border-border hover:border-muted-foreground/30 cursor-pointer hover:bg-card/80 opacity-60",
        isUpcoming && "bg-card border-border"
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="font-medium text-sm truncate">
              {game.away_abbr} @ {game.home_abbr}
            </div>
            {isLive && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs font-mono text-red-400 font-bold">
                  {game.inning_half === "Top" ? "▲" : "▼"}{" "}
                  {game.inning != null ? ordinal(game.inning) : ""}
                </span>
                {game.outs != null && <OutDots outs={game.outs} />}
              </div>
            )}
            {isFinal && (
              <span className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-widest shrink-0">
                Final
              </span>
            )}
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {game.away_team} vs {game.home_team}
          </div>
        </div>

        <div className="shrink-0 text-right">
          {(isLive || isFinal) && game.away_score != null && game.home_score != null ? (
            <div className="font-mono font-bold text-lg tabular-nums">
              {game.away_score} - {game.home_score}
            </div>
          ) : isUpcoming && game.start_time ? (
            <div className="font-mono text-sm text-muted-foreground">
              {formatEasternTime(game.start_time)}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
