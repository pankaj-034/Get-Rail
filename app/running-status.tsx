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

interface Stop {
  code: string;
  name: string;
  stationCode?: string;
  stationName?: string;
  scheduledArrival?: string;
  actualArrival?: string;
  scheduled?: string;
  actual?: string;
  delay: number;
  status: string;
}

interface TrainStatus {
  trainNo?: string;
  trainName?: string;
  currentStation?: {
    stationName: string;
    stationCode: string;
    scheduledArrival: string;
    actualArrival: string;
    delay: number;
  };
  stops: Stop[];
  runningStatus?: string;
  delay?: number;
}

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

  const getStopStatus = (stop: Stop) => {
    const s = (stop.status || "").toUpperCase();
    if (s.includes("DEPARTED") || s === "LEFT") return "departed";
    if (s.includes("AT") || s === "ARRIVED" || s === "ARRIVED_EARLY") return "current";
    return "upcoming";
  };

  const allStops = status?.stops || [];
  const currentIdx = allStops.findIndex((s) => getStopStatus(s) === "current");
  const overallDelay = status?.delay ?? (allStops.find((s) => getStopStatus(s) === "current")?.delay ?? 0);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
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
      ) : (
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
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
                  <Text style={[styles.timingValue, { color: status.currentStation.delay > 0 ? Colors.error : Colors.success }]}>
                    {status.currentStation.actualArrival}
                  </Text>
                </View>
                {status.currentStation.delay > 0 && (
                  <View style={[styles.delayBadge, { backgroundColor: "#FEE2E2" }]}>
                    <Text style={[styles.delayBadgeText, { color: Colors.error }]}>
                      +{status.currentStation.delay}m
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          <View style={styles.stopsList}>
            <Text style={styles.stopsTitle}>Station Timeline</Text>
            {allStops.map((stop, index) => {
              const stopStatus = getStopStatus(stop);
              const scheduledTime = stop.scheduledArrival || stop.scheduled || "";
              const actualTime = stop.actualArrival || stop.actual || "";
              const delay = stop.delay || 0;
              const stationName = stop.stationName || stop.name || "";
              const stationCode = stop.stationCode || stop.code || "";

              return (
                <View key={`${stationCode}-${index}`} style={styles.stopRow}>
                  <View style={styles.stopTimeline}>
                    <View style={[
                      styles.stopDot,
                      stopStatus === "departed" ? styles.dotDeparted :
                      stopStatus === "current" ? styles.dotCurrent :
                      styles.dotUpcoming,
                    ]}>
                      {stopStatus === "current" && (
                        <Ionicons name="train" size={10} color="#FFF" />
                      )}
                    </View>
                    {index < allStops.length - 1 && (
                      <View style={[
                        styles.stopLine,
                        stopStatus === "departed" ? styles.lineDeparted : styles.lineUpcoming,
                      ]} />
                    )}
                  </View>

                  <View style={[styles.stopContent, stopStatus === "current" && styles.stopContentCurrent]}>
                    <View style={styles.stopLeft}>
                      <Text style={[styles.stopName, stopStatus === "current" && styles.stopNameCurrent]}>
                        {stationName}
                      </Text>
                      <Text style={styles.stopCode}>{stationCode}</Text>
                    </View>
                    <View style={styles.stopRight}>
                      <Text style={[styles.stopScheduled, delay > 0 && styles.stopScheduledCrossed]}>
                        {scheduledTime}
                      </Text>
                      {delay > 0 && actualTime ? (
                        <Text style={[styles.stopActual, { color: Colors.error }]}>{actualTime}</Text>
                      ) : delay === 0 && stopStatus === "departed" ? (
                        <Text style={[styles.stopActual, { color: Colors.success }]}>On time</Text>
                      ) : null}
                    </View>
                    <View style={[
                      styles.stopBadge,
                      stopStatus === "departed" ? styles.badgeDeparted :
                      stopStatus === "current" ? styles.badgeCurrent :
                      styles.badgeUpcoming,
                    ]}>
                      <Text style={[
                        styles.stopBadgeText,
                        stopStatus === "departed" ? styles.badgeTextDeparted :
                        stopStatus === "current" ? styles.badgeTextCurrent :
                        styles.badgeTextUpcoming,
                      ]}>
                        {stopStatus === "departed" ? "Left" :
                         stopStatus === "current" ? "Here" : "Upcoming"}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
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
