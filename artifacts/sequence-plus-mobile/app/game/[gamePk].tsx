import {
  useGetGameLive,
  useGetGamePredictions,
} from "@workspace/api-client-react";
import type { LiveGameState, PredictionEntry } from "@workspace/api-client-react";
import { useLocalSearchParams, useNavigation } from "expo-router";
import React, { useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import colors from "@/constants/colors";
import { useColors } from "@/hooks/useColors";

function getPitchColor(pitchType: string | null | undefined): string {
  if (!pitchType) return colors.pitch.other;
  return colors.pitch[pitchType.toUpperCase()] ?? colors.pitch.other;
}

function CountDots({
  filled,
  total,
  activeColor,
}: {
  filled: number;
  total: number;
  activeColor: string;
}) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", gap: 5 }}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: i < filled ? activeColor : c.muted,
            borderWidth: 1,
            borderColor: i < filled ? activeColor : c.border,
          }}
        />
      ))}
    </View>
  );
}

function BasesDiamond({
  onFirst,
  onSecond,
  onThird,
}: {
  onFirst: boolean;
  onSecond: boolean;
  onThird: boolean;
}) {
  const c = useColors();
  const SIZE = 14;
  const active = c.primary;
  const inactive = c.muted;
  const border = c.border;

  const baseStyle = (occupied: boolean) => ({
    width: SIZE,
    height: SIZE,
    backgroundColor: occupied ? active : inactive,
    borderWidth: 1.5,
    borderColor: occupied ? active : border,
    transform: [{ rotate: "45deg" }],
  });

  return (
    <View style={styles.diamond}>
      <View style={{ alignItems: "center" }}>
        <View style={baseStyle(onSecond)} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", width: 48 }}>
        <View style={baseStyle(onThird)} />
        <View style={baseStyle(onFirst)} />
      </View>
      <View style={{ alignItems: "center" }}>
        <View style={[baseStyle(false), { backgroundColor: c.border, borderColor: c.border }]} />
      </View>
    </View>
  );
}

function PredictionBar({ entry }: { entry: PredictionEntry }) {
  const c = useColors();
  const pitchColor = getPitchColor(entry.pitch_type);
  const pct = Math.round(entry.pct * 100);

  return (
    <View style={styles.predRow}>
      <View style={[styles.pitchTag, { backgroundColor: `${pitchColor}22`, borderColor: `${pitchColor}55` }]}>
        <Text style={[styles.pitchTagText, { color: pitchColor, fontFamily: "Inter_600SemiBold" }]}>
          {entry.pitch_type}
        </Text>
      </View>
      <Text style={[styles.pitchName, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
        {entry.pitch_name}
      </Text>
      <View style={styles.barContainer}>
        <View
          style={[styles.barFill, { width: `${pct}%` as any, backgroundColor: pitchColor, opacity: 0.75 }]}
        />
      </View>
      <Text style={[styles.pctText, { color: c.foreground, fontFamily: "Inter_600SemiBold" }]}>
        {pct}%
      </Text>
    </View>
  );
}

function PredictionPanel({
  title,
  entries,
}: {
  title: string;
  entries: PredictionEntry[];
}) {
  const c = useColors();
  const top = entries.slice(0, 5);

  return (
    <View style={[styles.panel, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[styles.panelLabel, { color: c.mutedForeground, fontFamily: "Inter_500Medium" }]}>
        {title}
      </Text>
      {top.length === 0 ? (
        <Text style={[styles.noPredText, { color: c.mutedForeground }]}>No data</Text>
      ) : (
        top.map((e) => <PredictionBar key={e.pitch_type} entry={e} />)
      )}
    </View>
  );
}

function StatChip({ label, value }: { label: string; value: string | number | null | undefined }) {
  const c = useColors();
  if (value == null) return null;
  return (
    <View style={[styles.statChip, { backgroundColor: c.muted, borderRadius: c.radius }]}>
      <Text style={[styles.statValue, { color: c.foreground, fontFamily: "Inter_600SemiBold" }]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
        {label}
      </Text>
    </View>
  );
}

function buildPrevPitch(pitches: LiveGameState["current_at_bat_pitches"]): {
  prev_pitch?: string;
  prev2_pitch?: string;
} {
  if (!pitches || pitches.length === 0) return {};
  const fmt = (p: (typeof pitches)[0]) =>
    p.pitch_type && p.description ? `${p.pitch_type}|${p.description}` : undefined;

  const last = pitches[pitches.length - 1];
  const secondLast = pitches.length > 1 ? pitches[pitches.length - 2] : undefined;

  const prevStr = fmt(last);
  const prev2Str =
    secondLast && fmt(secondLast) && fmt(last)
      ? `${fmt(secondLast)} -> ${fmt(last)}`
      : undefined;

  return { prev_pitch: prevStr, prev2_pitch: prev2Str };
}

export default function GameScreen() {
  const { gamePk } = useLocalSearchParams<{ gamePk: string }>();
  const gamePkNum = parseInt(gamePk ?? "0", 10);
  const c = useColors();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const isLive = true;

  const { data: game, isLoading, isError, refetch } = useGetGameLive(gamePkNum, {
    query: {
      refetchInterval: (query) => {
        const status = (query.state.data as LiveGameState | undefined)?.status;
        return status === "Live" || status === "live" ? 5000 : false;
      },
    },
  });

  useEffect(() => {
    if (game) {
      navigation.setOptions({
        headerTitle: `${game.away_team} @ ${game.home_team}`,
      });
    }
  }, [game, navigation]);

  const countStr = game ? `${game.balls}-${game.strikes}` : undefined;
  const prevPitchParams = useMemo(
    () => (game ? buildPrevPitch(game.current_at_bat_pitches) : {}),
    [game]
  );

  const batterHand = game?.batter_stand as "L" | "R" | undefined;

  const { data: predictions } = useGetGamePredictions(
    gamePkNum,
    {
      pitcher_id: game?.pitcher_id ?? 0,
      count: countStr,
      prev_pitch: prevPitchParams.prev_pitch,
      prev2_pitch: prevPitchParams.prev2_pitch,
      ...(batterHand ? { batter_hand: batterHand } : {}),
    },
    {
      query: {
        enabled: !!game?.pitcher_id,
        refetchInterval: 5000,
      },
    }
  );

  const topPadding = Platform.OS === "web" ? 67 : 0;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: c.background }]}>
        <ActivityIndicator color={c.primary} size="large" />
      </View>
    );
  }

  if (isError || !game) {
    return (
      <View style={[styles.centered, { backgroundColor: c.background }]}>
        <Feather name="alert-circle" size={36} color={c.mutedForeground} />
        <Text style={[styles.errorText, { color: c.foreground, fontFamily: "Inter_600SemiBold" }]}>
          Could not load game
        </Text>
        <Pressable
          onPress={() => refetch()}
          style={[styles.retryBtn, { backgroundColor: c.primary, borderRadius: c.radius }]}
        >
          <Text style={[styles.retryText, { fontFamily: "Inter_600SemiBold" }]}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const gameIsLive = game.status === "Live" || game.status === "live";

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingTop: topPadding + 16, paddingBottom: bottomPadding + 40 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Score Card */}
      <View style={[styles.scoreCard, { backgroundColor: c.card, borderColor: c.border }]}>
        <View style={styles.scoreRow}>
          <View style={styles.scoreTeam}>
            <Text style={[styles.teamAbbrLg, { color: c.mutedForeground, fontFamily: "Inter_700Bold" }]}>
              {game.away_team}
            </Text>
          </View>
          <View style={styles.scoreCenter}>
            <Text style={[styles.scoreLg, { color: c.foreground, fontFamily: "Inter_700Bold" }]}>
              {game.away_score}
            </Text>
            <Text style={[styles.scoreSep, { color: c.mutedForeground }]}>–</Text>
            <Text style={[styles.scoreLg, { color: c.foreground, fontFamily: "Inter_700Bold" }]}>
              {game.home_score}
            </Text>
          </View>
          <View style={styles.scoreTeam}>
            <Text style={[styles.teamAbbrLg, { color: c.foreground, fontFamily: "Inter_700Bold" }]}>
              {game.home_team}
            </Text>
          </View>
        </View>

        <View style={[styles.statusRow, { borderTopColor: c.border }]}>
          {gameIsLive ? (
            <View style={styles.liveChip}>
              <View style={[styles.liveDot, { backgroundColor: "#22c55e" }]} />
              <Text style={[styles.liveLabel, { color: "#22c55e", fontFamily: "Inter_600SemiBold" }]}>
                {game.inning_half === "top" || game.inning_half === "Top" ? "TOP" : "BOT"} {game.inning}
              </Text>
              <Text style={[styles.outsLabel, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {game.outs} {game.outs === 1 ? "Out" : "Outs"}
              </Text>
            </View>
          ) : (
            <Text style={[styles.finalLabel, { color: c.mutedForeground, fontFamily: "Inter_500Medium" }]}>
              {game.status?.toUpperCase()}
            </Text>
          )}
        </View>
      </View>

      {/* Count + Bases */}
      {gameIsLive && (
        <View style={[styles.countCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.countSection}>
            <View style={styles.countItem}>
              <Text style={[styles.countLabel, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Balls
              </Text>
              <CountDots filled={game.balls} total={4} activeColor="#22c55e" />
            </View>
            <View style={styles.countItem}>
              <Text style={[styles.countLabel, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Strikes
              </Text>
              <CountDots filled={game.strikes} total={3} activeColor="#f59e0b" />
            </View>
          </View>
          <View style={[styles.dividerV, { backgroundColor: c.border }]} />
          <View style={styles.basesSection}>
            <Text style={[styles.countLabel, { color: c.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 8 }]}>
              Bases
            </Text>
            <BasesDiamond
              onFirst={game.on_first}
              onSecond={game.on_second}
              onThird={game.on_third}
            />
          </View>
        </View>
      )}

      {/* Pitcher / Batter */}
      {(game.pitcher_name || game.batter_name) && (
        <View style={[styles.playersCard, { backgroundColor: c.card, borderColor: c.border }]}>
          {game.pitcher_name && (
            <View style={styles.playerRow}>
              <Feather name="zap" size={13} color={c.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.playerRole, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                  Pitching
                </Text>
                <Text style={[styles.playerName, { color: c.foreground, fontFamily: "Inter_600SemiBold" }]}>
                  {game.pitcher_name}
                </Text>
              </View>
              <View style={styles.statsRow}>
                <StatChip label="ERA" value={game.pitcher_season_era?.toFixed(2)} />
                <StatChip label="Pitches" value={game.pitcher_game_pitches} />
                <StatChip label="K" value={game.pitcher_game_k} />
              </View>
            </View>
          )}
          {game.pitcher_name && game.batter_name && (
            <View style={[styles.dividerH, { backgroundColor: c.border }]} />
          )}
          {game.batter_name && (
            <View style={styles.playerRow}>
              <Feather name="user" size={13} color={c.mutedForeground} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.playerRole, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                  Batting
                </Text>
                <Text style={[styles.playerName, { color: c.foreground, fontFamily: "Inter_600SemiBold" }]}>
                  {game.batter_name}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* At-Bat Pitches */}
      {game.current_at_bat_pitches.length > 0 && (
        <View style={[styles.atBatCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.sectionTitle, { color: c.mutedForeground, fontFamily: "Inter_500Medium" }]}>
            Current At-Bat
          </Text>
          <View style={styles.pitchRow}>
            {game.current_at_bat_pitches.map((p) => (
              <View
                key={p.pitch_number}
                style={[
                  styles.pitchChip,
                  { backgroundColor: `${getPitchColor(p.pitch_type)}22`, borderColor: `${getPitchColor(p.pitch_type)}55` },
                ]}
              >
                <Text style={[styles.pitchChipText, { color: getPitchColor(p.pitch_type), fontFamily: "Inter_600SemiBold" }]}>
                  {p.pitch_type ?? "?"}
                </Text>
                {p.description && (
                  <Text style={[styles.pitchChipDesc, { color: `${getPitchColor(p.pitch_type)}CC`, fontFamily: "Inter_400Regular" }]}>
                    {abbreviateResult(p.description)}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Predictions */}
      {predictions && game.pitcher_id && (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
            <Text style={[styles.sectionHeader, { color: c.foreground, fontFamily: "Inter_700Bold" }]}>
              Pitch Predictions
            </Text>
            {batterHand && (
              <View style={[styles.handBadge, { backgroundColor: `${c.primary}1A`, borderColor: `${c.primary}33` }]}>
                <Text style={[styles.handBadgeText, { color: c.primary, fontFamily: "Inter_600SemiBold" }]}>
                  {batterHand === "L" ? "vs LHB" : "vs RHB"}
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.sectionSub, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Count: {game.balls}–{game.strikes}
          </Text>
          <PredictionPanel
            title="COUNT MODEL"
            entries={predictions.count_model}
          />
          <PredictionPanel
            title="PREV PITCH MODEL"
            entries={predictions.prev_pitch_model}
          />
          <PredictionPanel
            title="PREV 2-PITCH MODEL"
            entries={predictions.prev2_pitch_model}
          />
        </>
      )}

      {!game.pitcher_id && gameIsLive && (
        <View style={[styles.noPredCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Feather name="info" size={20} color={c.mutedForeground} />
          <Text style={[styles.noPredText, { color: c.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Predictions available once pitcher data loads
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function abbreviateResult(desc: string): string {
  const map: Record<string, string> = {
    "Called Strike": "K",
    "Swinging Strike": "SS",
    "Ball": "B",
    "Foul": "F",
    "In play, no out": "1B+",
    "In play, out(s)": "Out",
    "In play, run(s)": "RBI",
    "Hit By Pitch": "HBP",
  };
  return map[desc] ?? desc.slice(0, 3);
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  scrollContent: { paddingHorizontal: 16, gap: 12 },
  scoreCard: { borderRadius: 10, borderWidth: 1, overflow: "hidden" },
  scoreRow: { flexDirection: "row", alignItems: "center", paddingVertical: 20, paddingHorizontal: 16 },
  scoreTeam: { flex: 1, alignItems: "center" },
  teamAbbrLg: { fontSize: 20 },
  scoreCenter: { flexDirection: "row", alignItems: "center", gap: 12 },
  scoreLg: { fontSize: 40 },
  scoreSep: { fontSize: 24 },
  statusRow: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 10, alignItems: "center" },
  liveChip: { flexDirection: "row", alignItems: "center", gap: 8 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  liveLabel: { fontSize: 13, letterSpacing: 1 },
  outsLabel: { fontSize: 13 },
  finalLabel: { fontSize: 13, letterSpacing: 1 },
  countCard: {
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 16,
  },
  countSection: { flex: 1, gap: 12 },
  countItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  countLabel: { fontSize: 12, letterSpacing: 0.3 },
  dividerV: { width: StyleSheet.hairlineWidth, alignSelf: "stretch" },
  dividerH: { height: StyleSheet.hairlineWidth },
  basesSection: { alignItems: "center" },
  diamond: { gap: 4 },
  playersCard: { borderRadius: 10, borderWidth: 1, overflow: "hidden" },
  playerRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 10 },
  playerRole: { fontSize: 11, letterSpacing: 0.3 },
  playerName: { fontSize: 15, marginTop: 1 },
  statsRow: { flexDirection: "row", gap: 6 },
  statChip: { alignItems: "center", paddingHorizontal: 8, paddingVertical: 5 },
  statValue: { fontSize: 14 },
  statLabel: { fontSize: 10, marginTop: 1 },
  atBatCard: { borderRadius: 10, borderWidth: 1, padding: 14, gap: 10 },
  sectionTitle: { fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  pitchRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pitchChip: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6, alignItems: "center" },
  pitchChipText: { fontSize: 13 },
  pitchChipDesc: { fontSize: 10, marginTop: 2 },
  sectionHeader: { fontSize: 20, marginTop: 4 },
  sectionSub: { fontSize: 13, marginTop: -6 },
  panel: { borderRadius: 10, borderWidth: 1, padding: 14, gap: 8 },
  panelLabel: { fontSize: 11, letterSpacing: 1, textTransform: "uppercase", marginBottom: 2 },
  predRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  pitchTag: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, width: 36, alignItems: "center" },
  pitchTagText: { fontSize: 11 },
  pitchName: { fontSize: 11, width: 80 },
  barContainer: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.06)", overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 3 },
  pctText: { fontSize: 13, width: 38, textAlign: "right" },
  noPredCard: { borderRadius: 10, borderWidth: 1, padding: 16, flexDirection: "row", alignItems: "center", gap: 10 },
  noPredText: { fontSize: 13, flex: 1 },
  handBadge: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 7, paddingVertical: 3 },
  handBadgeText: { fontSize: 11, letterSpacing: 0.3 },
  errorText: { fontSize: 16, marginTop: 8 },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 10, marginTop: 8 },
  retryText: { color: "#fff", fontSize: 14 },
});
