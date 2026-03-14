import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { TrainClass } from "@/constants/trainData";
import { getApiUrl } from "@/lib/query-client";
import * as Haptics from "expo-haptics";

import StationTimeline, { TrainStatus } from "@/components/StationTimeline";

const TYPE_COLORS: Record<string, string> = {
  RAJDHANI: "#7C3AED",
  SHATABDI: "#0284C7",
  EXPRESS: "#16A34A",
  SUPERFAST: "#D97706",
  INTERCITY: "#6B7280",
  DEFAULT: "#6B7280",
};

function AvailabilityBadge({ cls }: { cls: TrainClass }) {
  if (cls.status === "AVAILABLE") {
    return (
      <View style={[styles.availBadge, { backgroundColor: "#DCFCE7" }]}>
        <Text style={[styles.availText, { color: Colors.success }]}>
          {cls.available > 0 ? `${cls.available}` : "Avail"}
        </Text>
      </View>
    );
  }
  if (cls.status === "WL") {
    return (
      <View style={[styles.availBadge, { backgroundColor: "#FEF9C3" }]}>
        <Text style={[styles.availText, { color: Colors.warning }]}>
          WL{cls.wlNumber}
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.availBadge, { backgroundColor: "#FEE2E2" }]}>
      <Text style={[styles.availText, { color: Colors.error }]}>FULL</Text>
    </View>
  );
}

interface ApiTrain {
  id: string;
  number: string;
  name: string;
  from: string;
  fromCode: string;
  to: string;
  toCode: string;
  departure: string;
  arrival: string;
  duration: string;
  days: string[];
  classes: TrainClass[];
  type: string;
  date: string;
}

function TrainCard({
  train,
  classFilter,
  onBook,
  onToggleLive,
  isExpanded,
}: {
  train: ApiTrain;
  classFilter: string;
  onBook: (train: ApiTrain, cls: TrainClass) => void;
  onToggleLive?: () => void;
  isExpanded?: boolean;
}) {
  const displayClasses = classFilter === "ALL"
    ? train.classes
    : train.classes.filter((c) => c.code === classFilter);

  if (displayClasses.length === 0) return null;

  const typeColor = TYPE_COLORS[train.type] || TYPE_COLORS.DEFAULT;

  return (
    <View style={styles.trainCard}>
      <View style={styles.trainHeader}>
        <View style={styles.trainHeaderLeft}>
          <Text style={styles.trainName}>{train.name}</Text>
          <View style={styles.trainMeta}>
            <Text style={styles.trainNumber}>#{train.number}</Text>
            <View style={[styles.typeBadge, { backgroundColor: typeColor + "20" }]}>
              <Text style={[styles.typeText, { color: typeColor }]}>{train.type}</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.daysRow}>
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => {
              const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
              const runs = train.days.includes(dayNames[i]);
              return (
                <View key={i} style={[styles.dayDot, runs ? styles.dayDotActive : styles.dayDotInactive]}>
                  <Text style={[styles.dayText, runs ? styles.dayTextActive : styles.dayTextInactive]}>{d}</Text>
                </View>
              );
            })}
          </View>
          <Pressable
            style={[styles.statusBtn, { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center", marginBottom: 8 }]}
            onPress={() => {
              if (onToggleLive) {
                onToggleLive();
              } else {
                router.push({
                  pathname: "/running-status",
                  params: { trainNumber: train.number, trainName: train.name, date: train.date, fromCode: train.fromCode },
                });
              }
            }}
          >
            <Ionicons name="navigate" size={12} color={Colors.info} />
            <Text style={styles.statusBtnText}>{isExpanded ? "Hide" : "Live"}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.routeRow}>
        <View style={styles.stationBlock}>
          <Text style={styles.depTime}>{train.departure}</Text>
          <Text style={styles.stationCode}>{train.fromCode}</Text>
        </View>
        <View style={styles.routeMiddle}>
          <View style={styles.routeLine}>
            <View style={styles.routeDot} />
            <View style={styles.routeTrack} />
            <Ionicons name="train" size={16} color={Colors.primary} />
            <View style={styles.routeTrack} />
            <View style={[styles.routeDot, { backgroundColor: Colors.accent }]} />
          </View>
          <Text style={styles.duration}>{train.duration}</Text>
        </View>
        <View style={[styles.stationBlock, { alignItems: "flex-end" }]}>
          <Text style={styles.depTime}>{train.arrival}</Text>
          <Text style={styles.stationCode}>{train.toCode}</Text>
        </View>
      </View>

      <View style={styles.classesList}>
        {displayClasses.map((cls) => (
          <View key={cls.code} style={styles.classRow}>
            <View style={styles.classInfo}>
              <Text style={styles.classCode}>{cls.code}</Text>
              <Text style={styles.className}>{cls.name}</Text>
            </View>
            <AvailabilityBadge cls={cls} />
            <View style={styles.priceBlock}>
              <Text style={styles.price}>₹{cls.price.toLocaleString("en-IN")}</Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.bookBtn,
                cls.status === "REGRET" && styles.bookBtnDisabled,
                pressed && cls.status !== "REGRET" && { opacity: 0.85 },
              ]}
              onPress={() => cls.status !== "REGRET" && onBook(train, cls)}
              disabled={cls.status === "REGRET"}
            >
              <Text style={[styles.bookBtnText, cls.status === "REGRET" && { color: Colors.textMuted }]}>
                {cls.status === "REGRET" ? "Full" : "Book"}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function TrainResultsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    from: string;
    fromCode: string;
    to: string;
    toCode: string;
    date: string;
    classCode: string;
  }>();

  const [trains, setTrains] = useState<ApiTrain[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"irctc" | "mock" | "cache">("mock");

  const [expandedTrain, setExpandedTrain] = useState<string | null>(null);

  const [trainStatuses, setTrainStatuses] = useState<
    Record<
      string,
      {
        status: TrainStatus | null;
        loading: boolean;
        error: string | null;
        source: string;
        lastUpdated: Date;
      }
    >
  >({});

  useEffect(() => {
    fetchTrains();
  }, []);

  const fetchTrains = async () => {
    setLoading(true);
    setError(null);
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/trains/search", baseUrl);
      url.searchParams.set("fromCode", params.fromCode as string || "");
      url.searchParams.set("toCode", params.toCode as string || "");
      url.searchParams.set("date", params.date as string || "");
      url.searchParams.set("from", params.from as string || "");
      url.searchParams.set("to", params.to as string || "");
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Search failed");
      const data = await res.json();
      setTrains(data.trains || []);
      setSource(data.source || "mock");
    } catch (e) {
      console.log("No trains found from IRCTC:", e);
      setTrains([]);
      setSource("irctc");
      setError("No trains available for this route/date. Try different search criteria.");
    }
    setLoading(false);
  };

  const displayDate = (params.date as string)
    ? new Date(params.date as string).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

  const handleBook = (train: ApiTrain, cls: TrainClass) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/booking",
      params: {
        trainData: JSON.stringify(train),
        classCode: cls.code,
        date: params.date as string,
      },
    });
  };

  const fetchTrainStatus = async (train: ApiTrain) => {
    setTrainStatuses((prev) => ({
      ...prev,
      [train.number]: {
        status: prev[train.number]?.status || null,
        loading: true,
        error: null,
        source: prev[train.number]?.source || "mock",
        lastUpdated: prev[train.number]?.lastUpdated || new Date(),
      },
    }));
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/trains/status/${train.number}`, baseUrl);
      if (params.date) url.searchParams.set("date", params.date as string);
      if (params.fromCode) url.searchParams.set("fromCode", params.fromCode as string);
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch status");
      const data = await res.json();
      setTrainStatuses((prev) => ({
        ...prev,
        [train.number]: {
          status: data.status,
          loading: false,
          error: null,
          source: data.source,
          lastUpdated: new Date(),
        },
      }));
    } catch (e) {
      setTrainStatuses((prev) => ({
        ...prev,
        [train.number]: {
          ...prev[train.number],
          loading: false,
          error: "Unable to load status",
        },
      }));
    }
  };

  const toggleExpand = (train: ApiTrain) => {
    if (expandedTrain === train.number) {
      setExpandedTrain(null);
      return;
    }
    setExpandedTrain(train.number);
    if (!trainStatuses[train.number]) {
      fetchTrainStatus(train);
    }
  };

  useEffect(() => {
    let interval: any;
    if (expandedTrain) {
      const train = trains.find((t) => t.number === expandedTrain);
      if (train) {
        interval = setInterval(() => fetchTrainStatus(train), 30000) as any;
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [expandedTrain, trains]);

  const displayTrains = ((params.classCode as string) && (params.classCode as string) !== "ALL")
    ? trains.filter((t) => t.classes.some((c) => c.code === params.classCode as string))
    : trains;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0D47A1", "#1565C0", "#42A5F5"]}
        style={[styles.header, { paddingTop: insets.top + 16 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#FFF" />
        </Pressable>
        <View style={styles.routeHeader}>
          <View style={styles.routeHeaderStation}>
            <Text style={styles.routeHeaderCode}>{params.fromCode}</Text>
            <Text style={styles.routeHeaderName} numberOfLines={1}>{params.from}</Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.7)" />
          <View style={styles.routeHeaderStation}>
            <Text style={styles.routeHeaderCode}>{params.toCode}</Text>
            <Text style={styles.routeHeaderName} numberOfLines={1}>{params.to}</Text>
          </View>
        </View>
        <Text style={styles.dateText}>{displayDate}</Text>
        <View style={styles.headerBottom}>
          <Text style={styles.resultCount}>
            {loading ? "Searching..." : `${displayTrains.length} train${displayTrains.length !== 1 ? "s" : ""} found`}
          </Text>
          {source === "irctc" && (
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveBadgeText}>IRCTC Live</Text>
            </View>
          )}
        </View>
      </LinearGradient>

      {loading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching trains...</Text>
        </View>
      ) : error ? (
        <View style={styles.emptyState}>
          <Ionicons name="cloud-offline-outline" size={56} color={Colors.border} />
          <Text style={styles.emptyTitle}>Search failed</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={fetchTrains}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {displayTrains.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="train-outline" size={56} color={Colors.border} />
              <Text style={styles.emptyTitle}>No trains found</Text>
              <Text style={styles.emptySubtitle}>
                Try a different date or route combination
              </Text>
              <Pressable style={styles.backSearchBtn} onPress={() => router.back()}>
                <Text style={styles.backSearchText}>Modify Search</Text>
              </Pressable>
            </View>
          ) : (
            displayTrains.map((train) => (
              <View key={train.id}>
                <TrainCard
                  train={train}
                  classFilter={params.classCode as string || "ALL"}
                  onBook={handleBook}
                  onToggleLive={() => toggleExpand(train)}
                  isExpanded={expandedTrain === train.number}
                />
                {expandedTrain === train.number && (
                  <StationTimeline
                    status={trainStatuses[train.number]?.status}
                  />
                )}
              </View>
            ))
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  backBtn: { width: 36, height: 36, justifyContent: "center" },
  routeHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  routeHeaderStation: { flex: 1 },
  routeHeaderCode: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#FFF" },
  routeHeaderName: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  dateText: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
  headerBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  resultCount: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)" },
  liveBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.15)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4ADE80" },
  liveBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  loadingState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  loadingText: { fontSize: 15, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  trainCard: { backgroundColor: Colors.surface, borderRadius: 18, overflow: "hidden", shadowColor: Colors.cardShadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 12, elevation: 3, borderWidth: 1, borderColor: Colors.borderLight },
  trainHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", padding: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  trainHeaderLeft: { flex: 1, gap: 4 },
  headerRight: { alignItems: "flex-end", gap: 6 },
  trainName: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  trainMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  trainNumber: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  typeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  daysRow: { flexDirection: "row", gap: 2 },
  dayDot: { width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  dayDotActive: { backgroundColor: Colors.primary },
  dayDotInactive: { backgroundColor: Colors.borderLight },
  dayText: { fontSize: 9, fontFamily: "Inter_700Bold" },
  dayTextActive: { color: "#FFF" },
  dayTextInactive: { color: Colors.textMuted },
  statusBtn: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#BFDBFE" },
  statusBtnText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: Colors.info },
  routeRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  stationBlock: { width: 60 },
  depTime: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  stationCode: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  routeMiddle: { flex: 1, alignItems: "center", gap: 4 },
  /* inline timeline (used when a train card is expanded) */
  stopRowInline: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  stopTimelineInline: { width: 24, alignItems: "center" },
  trackInline: { width: 2, flex: 1, backgroundColor: Colors.border, marginVertical: 2 },
  stopInfoInline: { flex: 1, paddingHorizontal: 8 },
  stopNameInline: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.text },
  stopCodeInline: { fontSize: 10, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  timesInline: { width: 80, alignItems: "flex-end" },
  timeText: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 4, width: "100%" },
  routeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  routeTrack: { flex: 1, height: 1.5, backgroundColor: Colors.border },
  duration: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  classesList: { padding: 10, gap: 2 },
  classRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 10 },
  classInfo: { flex: 1 },
  classCode: { fontSize: 14, fontFamily: "Inter_700Bold", color: Colors.text },
  className: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  availBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  availText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  priceBlock: { minWidth: 64, alignItems: "flex-end" },
  price: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.text },
  bookBtn: { backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  bookBtnDisabled: { backgroundColor: Colors.borderLight },
  bookBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center" },
  backSearchBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  backSearchText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  retryBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  retryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
});
