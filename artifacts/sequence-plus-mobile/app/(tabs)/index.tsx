import { useGetGamesToday } from "@workspace/api-client-react";
import type { GameSummary } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { useColors } from "@/hooks/useColors";

function StatusBadge({ status, startTime }: { status: string; startTime?: string | null }) {
  const colors = useColors();

  if (status === "live") {
    return (
      <View style={[styles.badge, { backgroundColor: "rgba(34,197,94,0.15)", borderColor: "#22c55e" }]}>
        <View style={[styles.liveDot, { backgroundColor: "#22c55e" }]} />
        <Text style={[styles.badgeText, { color: "#22c55e" }]}>LIVE</Text>
      </View>
    );
  }

  if (status === "final") {
    return (
      <View style={[styles.badge, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>FINAL</Text>
      </View>
    );
  }

  const time = startTime ? formatTime(startTime) : "TBD";
  return (
    <View style={[styles.badge, { backgroundColor: colors.muted, borderColor: colors.border }]}>
      <Text style={[styles.badgeText, { color: colors.primary }]}>{time}</Text>
    </View>
  );
}

function formatTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return isoString;
  }
}

function GameCard({ game, onPress }: { game: GameSummary; onPress: () => void }) {
  const colors = useColors();
  const isLive = game.status === "live";
  const isFinal = game.status === "final";
  const hasScore = game.home_score != null && game.away_score != null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: isLive ? "rgba(34,197,94,0.3)" : colors.border,
          borderWidth: isLive ? 1 : 1,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
      testID={`game-card-${game.game_pk}`}
    >
      <View style={styles.cardTop}>
        <View style={styles.teamsSection}>
          <View style={styles.teamRow}>
            <Text style={[styles.teamAbbr, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
              {game.away_abbr}
            </Text>
            <Text style={[styles.teamName, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {game.away_team}
            </Text>
            {hasScore && (
              <Text
                style={[
                  styles.score,
                  {
                    color: isFinal && game.away_score! < game.home_score! ? colors.mutedForeground : colors.foreground,
                    fontFamily: "Inter_700Bold",
                  },
                ]}
              >
                {game.away_score}
              </Text>
            )}
          </View>
          <View style={styles.teamRow}>
            <Text style={[styles.teamAbbr, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
              {game.home_abbr}
            </Text>
            <Text style={[styles.teamName, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>
              {game.home_team}
            </Text>
            {hasScore && (
              <Text
                style={[
                  styles.score,
                  {
                    color: isFinal && game.home_score! < game.away_score! ? colors.mutedForeground : colors.foreground,
                    fontFamily: "Inter_700Bold",
                  },
                ]}
              >
                {game.home_score}
              </Text>
            )}
          </View>
        </View>
        <StatusBadge status={game.status} startTime={game.start_time} />
      </View>

      {isLive && (
        <View style={[styles.cardBottom, { borderTopColor: colors.border }]}>
          {game.inning != null && (
            <View style={styles.inningInfo}>
              <Feather name="chevron-up" size={11} color={colors.mutedForeground} />
              <Text style={[styles.inningText, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                {game.inning_half === "top" ? "T" : "B"}{game.inning}
                {game.outs != null ? ` • ${game.outs} ${game.outs === 1 ? "Out" : "Outs"}` : ""}
              </Text>
            </View>
          )}
          {game.current_pitcher_name && (
            <Text style={[styles.pitcherText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {game.current_pitcher_name}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

function EmptyState({ message }: { message: string }) {
  const colors = useColors();
  return (
    <View style={styles.emptyContainer}>
      <Feather name="calendar" size={40} color={colors.mutedForeground} />
      <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
        No games today
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
        {message}
      </Text>
    </View>
  );
}

export default function TodayScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { data: games, isLoading, isError, refetch, isFetching } = useGetGamesToday({
    query: {
      refetchInterval: 30000,
    },
  });

  const topPadding = Platform.OS === "web" ? 67 : 0;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Feather name="wifi-off" size={36} color={colors.mutedForeground} />
        <Text style={[styles.errorText, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
          Could not load games
        </Text>
        <Pressable
          onPress={() => refetch()}
          style={[styles.retryBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
        >
          <Text style={[styles.retryText, { fontFamily: "Inter_600SemiBold" }]}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const sorted = (games ?? []).slice().sort((a, b) => {
    const order = { live: 0, final: 1, upcoming: 2 };
    return (order[a.status as keyof typeof order] ?? 2) - (order[b.status as keyof typeof order] ?? 2);
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPadding + insets.top + 16,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Today's Games
        </Text>
        <Text style={[styles.headerDate, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          {new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
        </Text>
      </View>

      <FlatList
        data={sorted}
        keyExtractor={(item) => String(item.game_pk)}
        scrollEnabled={!!sorted.length}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPadding + 100 },
        ]}
        ListEmptyComponent={<EmptyState message="Check back later for scheduled games." />}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <GameCard
            game={item}
            onPress={() => {
              if (item.status !== "upcoming") {
                router.push(`/game/${item.game_pk}`);
              }
            }}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 26, lineHeight: 32 },
  headerDate: { fontSize: 13, marginTop: 2 },
  list: { padding: 16, gap: 12 },
  card: {
    borderRadius: 8,
    overflow: "hidden",
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  teamsSection: { flex: 1, gap: 6 },
  teamRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  teamAbbr: { fontSize: 14, width: 36 },
  teamName: { fontSize: 13, flex: 1 },
  score: { fontSize: 20, minWidth: 24, textAlign: "right" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inningInfo: { flexDirection: "row", alignItems: "center", gap: 4 },
  inningText: { fontSize: 12 },
  pitcherText: { fontSize: 12 },
  emptyContainer: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 18, marginTop: 8 },
  emptySubtitle: { fontSize: 14, textAlign: "center", paddingHorizontal: 40 },
  errorText: { fontSize: 16, marginTop: 8 },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 10, marginTop: 8 },
  retryText: { color: "#fff", fontSize: 14 },
});
