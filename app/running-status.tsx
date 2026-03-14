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
import { getApiUrl } from "@/lib/query-client";

import StationTimeline, { TrainStatus } from "@/components/StationTimeline";

// (Stop and TrainStatus interfaces now provided by the imported component)

export default function RunningStatusScreen() {
  const insets = useSafeAreaInsets();
  const { trainNumber, trainName, date, fromCode } = useLocalSearchParams<{
    trainNumber: string;
    trainName: string;
    date: string;
    fromCode: string;
  }>();

  const [status, setStatus] = useState<TrainStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState("mock");
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchStatus = async () => {
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/trains/status/${trainNumber}`, baseUrl);
      if (date) url.searchParams.set("date", date);
      if (fromCode) url.searchParams.set("fromCode", fromCode);
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setStatus(data.status);
      setSource(data.source);
      setLastUpdated(new Date());
    } catch {
      setError("Could not fetch running status.");
    }
    setLoading(false);
  };

  // compute overall delay using current station info
  const overallDelay = status?.delay ?? status?.stops?.find((s) => s.status?.toUpperCase().includes("AT"))?.delay ?? 0;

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
        <View style={styles.headerInfo}>
          <Text style={styles.trainName}>{trainName || status?.trainName || "Train"}</Text>
          <Text style={styles.trainNumber}>#{trainNumber}</Text>
        </View>
        <View style={styles.statusBanner}>
          <View style={styles.statusBannerLeft}>
            <View style={[
              styles.runningIndicator,
              { backgroundColor: overallDelay > 30 ? Colors.error : overallDelay > 0 ? Colors.warning : Colors.success }
            ]} />
            <Text style={styles.statusBannerText}>
              {loading ? "Fetching..." :
                overallDelay === 0 ? "Running on time" :
                `Running ${overallDelay} min late`}
            </Text>
          </View>
          {source === "irctc" && (
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveBadgeText}>IRCTC Live</Text>
            </View>
          )}
        </View>
        <Text style={styles.updateText}>
          Updated {lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} · Auto-refreshes every 30s
        </Text>
      </LinearGradient>

{loading && !status ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching live status...</Text>
        </View>
      ) : error && !status ? (
        <View style={styles.errorState}>
          <Ionicons name="cloud-offline-outline" size={56} color={Colors.border} />
          <Text style={styles.errorTitle}>Status unavailable</Text>
          <Text style={styles.errorSubtitle}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={fetchStatus}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : status && (
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Route Summary */}
          <View style={styles.routeSummaryCard}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryTitle}>Route Information</Text>
              <Pressable style={styles.refreshBtn} onPress={fetchStatus}>
                <Ionicons name="refresh" size={18} color={Colors.primary} />
                <Text style={styles.refreshText}>Update</Text>
              </Pressable>
            </View>
            {status.stops && (
              <View style={styles.progressSection}>
                <View style={styles.progressRow}>
                  <Text style={styles.progressLabel}>Progress</Text>
                  <Text style={styles.progressValue}>{status.stops.length > 0 ? Math.round((status.stops.findIndex(s => s.stationCode === status.currentStation?.stationCode || 0) / status.stops.length) * 100) : 0}%</Text>
                </View>
                <View style={[styles.progressBar, { width: '100%' }]}>
                  <View style={[styles.progressFill, { width: status.stops.length > 0 ? `${Math.round((status.stops.findIndex(s => s.stationCode === status.currentStation?.stationCode || 0) / status.stops.length) * 100)}%` : '0%' }]} />
                </View>
                <View style={styles.nextStopsRow}>
                  <Text style={styles.nextStopsTitle}>Next Stops</Text>
                  {status.stops.slice((status.stops.findIndex(s => s.stationCode === status.currentStation?.stationCode || 0) + 1), (status.stops.findIndex(s => s.stationCode === status.currentStation?.stationCode || 0) + 4)).map((stop, i) => (
                    <View key={i} style={styles.nextStop}>
                      <Text style={styles.nextStopCode}>{stop.stationCode}</Text>
                      <Text style={styles.nextStopName}>{stop.stationName}</Text>
                      <Text style={styles.nextStopTime}>{stop.scheduledArrival}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Current Location */}
          {status?.currentStation && (
            <View style={styles.currentCard}>
              <View style={styles.currentCardHeader}>
                <Ionicons name="location" size={18} color={Colors.primary} />
                <Text style={styles.currentCardTitle}>Current Location</Text>
              </View>
              <Text style={styles.currentStation}>{status.currentStation.stationName}</Text>
              <Text style={styles.currentCode}>{status.currentStation.stationCode}</Text>
              <View style={styles.timingRow}>
                <View style={styles.timingBlock}>
                  <Text style={styles.timingLabel}>Scheduled</Text>
                  <Text style={styles.timingValue}>{status.currentStation.scheduledArrival}</Text>
                </View>
                <View style={styles.timingBlock}>
                  <Text style={styles.timingLabel}>Actual</Text>
                  <Text style={[styles.timingValue, { color: (status.currentStation.delay || 0) > 0 ? Colors.error : Colors.success }]}>
                    {status.currentStation.actualArrival || status.currentStation.scheduledArrival}
                  </Text>
                </View>
                {(status.currentStation.delay || 0) > 0 && (
                  <View style={[styles.delayBadge, { backgroundColor: "#FEE2E2" }]}>
                    <Text style={[styles.delayBadgeText, { color: Colors.error }]}>
                      +{(status.currentStation.delay || 0)}m
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Full Route Timeline */}
          <StationTimeline status={status} />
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
  headerInfo: { gap: 2 },
  trainName: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFF" },
  trainNumber: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  statusBanner: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "rgba(0,0,0,0.2)", borderRadius: 12, padding: 12 },
  statusBannerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  runningIndicator: { width: 10, height: 10, borderRadius: 5 },
  statusBannerText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  liveBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.15)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4ADE80" },
  liveBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  updateText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.55)" },
  loadingState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  loadingText: { fontSize: 15, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  errorState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 24 },
  errorTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  errorSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center" },
  retryBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 4 },
  retryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  scroll: { flex: 1 },
  routeSummaryCard: { margin: 16, backgroundColor: Colors.surface, borderRadius: 18, padding: 20, shadowColor: Colors.cardShadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 12, elevation: 3 },
  summaryHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  summaryTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  refreshBtn: { flexDirection: "row", gap: 4, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: Colors.primary + "10", borderRadius: 20, alignItems: "center" },
  refreshText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.primary },
  progressSection: { gap: 16 },
  progressRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  progressLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  progressValue: { fontSize: 24, fontFamily: "Inter_700Bold", color: Colors.primary },
  progressBar: { height: 8, backgroundColor: Colors.borderLight, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: Colors.primary, borderRadius: 4 },
  nextStopsRow: { gap: 8 },
  nextStopsTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.text },
  nextStop: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, backgroundColor: Colors.surfaceAlt, borderRadius: 12 },
  nextStopCode: { fontSize: 13, fontFamily: "Inter_700Bold", color: Colors.primary },
  nextStopName: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.text },
  nextStopTime: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  currentCard: { margin: 16, backgroundColor: Colors.surface, borderRadius: 18, padding: 20, shadowColor: Colors.cardShadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 12, elevation: 3, gap: 6 },
  currentCardHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  currentCardTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  currentStation: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  currentCode: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  timingRow: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 8 },
  timingBlock: { gap: 2 },
  timingLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textMuted },
  timingValue: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  delayBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  delayBadgeText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  stopsList: { paddingHorizontal: 16 },
  stopsTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text, marginBottom: 12 },
  stopRow: { flexDirection: "row", gap: 12, minHeight: 64 },
  stopTimeline: { alignItems: "center", width: 24 },
  stopDot: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", zIndex: 1 },
  dotDeparted: { backgroundColor: Colors.success },
  dotCurrent: { backgroundColor: Colors.primary },
  dotUpcoming: { backgroundColor: Colors.border, borderWidth: 2, borderColor: Colors.borderLight },
  stopLine: { flex: 1, width: 2, marginTop: 2 },
  lineDeparted: { backgroundColor: Colors.success },
  lineUpcoming: { backgroundColor: Colors.borderLight },
  stopContent: { flex: 1, flexDirection: "row", alignItems: "flex-start", paddingBottom: 16, gap: 8 },
  stopContentCurrent: { backgroundColor: "#EEF2FF", borderRadius: 12, padding: 10, marginBottom: 4 },
  stopLeft: { flex: 1 },
  stopName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.text },
  stopNameCurrent: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.primary },
  stopCode: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  stopRight: { alignItems: "flex-end", gap: 2 },
  stopScheduled: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.text },
  stopScheduledCrossed: { textDecorationLine: "line-through", color: Colors.textMuted, fontSize: 12 },
  stopActual: { fontSize: 14, fontFamily: "Inter_700Bold" },
  stopBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeDeparted: { backgroundColor: "#DCFCE7" },
  badgeCurrent: { backgroundColor: "#DBEAFE" },
  badgeUpcoming: { backgroundColor: Colors.surfaceAlt },
  stopBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  badgeTextDeparted: { color: Colors.success },
  badgeTextCurrent: { color: Colors.info },
  badgeTextUpcoming: { color: Colors.textMuted },
});
