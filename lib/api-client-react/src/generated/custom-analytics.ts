import { useQuery } from "@tanstack/react-query";
import type { UseQueryOptions, UseQueryResult, QueryKey } from "@tanstack/react-query";
import { customFetch } from "../custom-fetch";
import type {
  RunnerConfigRow,
  LeverageTierRow,
  PutAwayProfile,
  EntropyScore,
  AnalyticsParams,
  BatterPitchProfile,
  GamePlanDeviation,
  TodayPitchMixEntry,
} from "./api.schemas";

function buildParams(params: AnalyticsParams): string {
  const p = new URLSearchParams();
  p.set("pitcher_id", String(params.pitcher_id));
  if (params.batter_hand && params.batter_hand !== "ALL") {
    p.set("batter_hand", params.batter_hand);
  }
  if (params.season) {
    p.set("season", String(params.season));
  }
  return p.toString();
}

// ---------------------------------------------------------------------------
// Runner Config Matrix
// ---------------------------------------------------------------------------

export const getRunnerConfigMatrix = (params: AnalyticsParams): Promise<RunnerConfigRow[]> =>
  customFetch<RunnerConfigRow[]>(`/api/runner-config-matrix?${buildParams(params)}`);

export const getGetRunnerConfigMatrixQueryKey = (params: AnalyticsParams): QueryKey =>
  ["runner-config-matrix", params] as const;

export function useGetRunnerConfigMatrix<TData = RunnerConfigRow[], TError = unknown>(
  params: AnalyticsParams,
  options?: UseQueryOptions<RunnerConfigRow[], TError, TData>,
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryKey = getGetRunnerConfigMatrixQueryKey(params);
  const query = useQuery<RunnerConfigRow[], TError, TData>({
    queryKey,
    queryFn: ({ signal }) =>
      customFetch<RunnerConfigRow[]>(`/api/runner-config-matrix?${buildParams(params)}`, { signal }),
    enabled: !!params.pitcher_id,
    ...options,
  });
  return Object.assign(query, { queryKey });
}

// ---------------------------------------------------------------------------
// Leverage Tiers
// ---------------------------------------------------------------------------

export const getLeverageTiers = (params: AnalyticsParams): Promise<LeverageTierRow[]> =>
  customFetch<LeverageTierRow[]>(`/api/leverage-tiers?${buildParams(params)}`);

export const getGetLeverageTiersQueryKey = (params: AnalyticsParams): QueryKey =>
  ["leverage-tiers", params] as const;

export function useGetLeverageTiers<TData = LeverageTierRow[], TError = unknown>(
  params: AnalyticsParams,
  options?: UseQueryOptions<LeverageTierRow[], TError, TData>,
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryKey = getGetLeverageTiersQueryKey(params);
  const query = useQuery<LeverageTierRow[], TError, TData>({
    queryKey,
    queryFn: ({ signal }) =>
      customFetch<LeverageTierRow[]>(`/api/leverage-tiers?${buildParams(params)}`, { signal }),
    enabled: !!params.pitcher_id,
    ...options,
  });
  return Object.assign(query, { queryKey });
}

// ---------------------------------------------------------------------------
// Put-Away Profile
// ---------------------------------------------------------------------------

export const getPutAwayProfile = (params: AnalyticsParams): Promise<PutAwayProfile> =>
  customFetch<PutAwayProfile>(`/api/putaway-profile?${buildParams(params)}`);

export const getGetPutAwayProfileQueryKey = (params: AnalyticsParams): QueryKey =>
  ["putaway-profile", params] as const;

export function useGetPutAwayProfile<TData = PutAwayProfile, TError = unknown>(
  params: AnalyticsParams,
  options?: UseQueryOptions<PutAwayProfile, TError, TData>,
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryKey = getGetPutAwayProfileQueryKey(params);
  const query = useQuery<PutAwayProfile, TError, TData>({
    queryKey,
    queryFn: ({ signal }) =>
      customFetch<PutAwayProfile>(`/api/putaway-profile?${buildParams(params)}`, { signal }),
    enabled: !!params.pitcher_id,
    ...options,
  });
  return Object.assign(query, { queryKey });
}

// ---------------------------------------------------------------------------
// Entropy Score
// ---------------------------------------------------------------------------

export const getEntropyScore = (params: AnalyticsParams): Promise<EntropyScore> =>
  customFetch<EntropyScore>(`/api/entropy-score?${buildParams(params)}`);

export const getGetEntropyScoreQueryKey = (params: AnalyticsParams): QueryKey =>
  ["entropy-score", params] as const;

export function useGetEntropyScore<TData = EntropyScore, TError = unknown>(
  params: AnalyticsParams,
  options?: UseQueryOptions<EntropyScore, TError, TData>,
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryKey = getGetEntropyScoreQueryKey(params);
  const query = useQuery<EntropyScore, TError, TData>({
    queryKey,
    queryFn: ({ signal }) =>
      customFetch<EntropyScore>(`/api/entropy-score?${buildParams(params)}`, { signal }),
    enabled: !!params.pitcher_id,
    ...options,
  });
  return Object.assign(query, { queryKey });
}

// ---------------------------------------------------------------------------
// Batter Pitch Profile
// ---------------------------------------------------------------------------

export const getBatterPitchProfile = (
  batterId: number,
  season: number,
  batterName?: string,
): Promise<BatterPitchProfile> => {
  const p = new URLSearchParams({ season: String(season) });
  if (batterName) p.set("batter_name", batterName);
  return customFetch<BatterPitchProfile>(`/api/batters/${batterId}/pitch-profile?${p.toString()}`);
};

export const getGetBatterPitchProfileQueryKey = (batterId: number, season: number): QueryKey =>
  ["batter-pitch-profile", batterId, season] as const;

export function useGetBatterPitchProfile<TData = BatterPitchProfile, TError = unknown>(
  batterId: number | null | undefined,
  season: number,
  batterName?: string,
  options?: UseQueryOptions<BatterPitchProfile, TError, TData>,
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryKey = getGetBatterPitchProfileQueryKey(batterId ?? 0, season);
  const query = useQuery<BatterPitchProfile, TError, TData>({
    queryKey,
    queryFn: ({ signal }) => {
      const p = new URLSearchParams({ season: String(season) });
      if (batterName) p.set("batter_name", batterName);
      return customFetch<BatterPitchProfile>(
        `/api/batters/${batterId}/pitch-profile?${p.toString()}`,
        { signal },
      );
    },
    enabled: !!batterId,
    ...options,
  });
  return Object.assign(query, { queryKey });
}

// ---------------------------------------------------------------------------
// Game Plan Deviation
// ---------------------------------------------------------------------------

export const getGamePlanDeviation = (
  gamePk: string | number,
  pitcherId: number,
  todayMix?: TodayPitchMixEntry[],
): Promise<GamePlanDeviation> => {
  const isTest = String(gamePk) === "test";
  if (isTest) {
    return customFetch<GamePlanDeviation>(
      `/api/games/test/game-plan-deviation?pitcher_id=${pitcherId}`,
    );
  }
  const p = new URLSearchParams({ pitcher_id: String(pitcherId) });
  if (todayMix && todayMix.length > 0) {
    p.set("today_mix", JSON.stringify(todayMix));
  }
  return customFetch<GamePlanDeviation>(`/api/games/${gamePk}/game-plan-deviation?${p.toString()}`);
};

export const getGetGamePlanDeviationQueryKey = (
  gamePk: string | number,
  pitcherId: number,
): QueryKey => ["game-plan-deviation", gamePk, pitcherId] as const;

export function useGetGamePlanDeviation<TData = GamePlanDeviation, TError = unknown>(
  gamePk: string | number,
  pitcherId: number | null | undefined,
  todayMix?: TodayPitchMixEntry[] | null,
  options?: UseQueryOptions<GamePlanDeviation, TError, TData>,
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryKey = getGetGamePlanDeviationQueryKey(gamePk, pitcherId ?? 0);
  const query = useQuery<GamePlanDeviation, TError, TData>({
    queryKey,
    queryFn: ({ signal }) => {
      const isTest = String(gamePk) === "test";
      if (isTest) {
        return customFetch<GamePlanDeviation>(
          `/api/games/test/game-plan-deviation?pitcher_id=${pitcherId}`,
          { signal },
        );
      }
      const p = new URLSearchParams({ pitcher_id: String(pitcherId) });
      if (todayMix && todayMix.length > 0) {
        p.set("today_mix", JSON.stringify(todayMix));
      }
      return customFetch<GamePlanDeviation>(
        `/api/games/${gamePk}/game-plan-deviation?${p.toString()}`,
        { signal },
      );
    },
    enabled: !!pitcherId,
    ...options,
  });
  return Object.assign(query, { queryKey });
}
