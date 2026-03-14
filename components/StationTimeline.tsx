import React from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface Stop {
  stationCode: string;
  stationName: string;
  scheduledArrival: string;
  scheduledDeparture: string;
  actualArrival?: string;
  actualDeparture?: string;
  delay?: number;
  status?: "DEPARTED" | "ARRIVED" | "LATE" | "ONTIME" | "SCHEDULED";
  distanceFromSource?: number;
}

export interface TrainStatus {
  trainName?: string;
  stops: Stop[];
  currentStation?: Stop;
  delay?: number;
}

interface StationTimelineProps {
  status: TrainStatus | null;
  fromStationCode?: string;
  toStationCode?: string;
}

export default function StationTimeline({ status, fromStationCode, toStationCode }: StationTimelineProps) {
  const insets = useSafeAreaInsets();

  if (!status || !status.stops?.length) {
    return (
      <View style={[styles.emptyState, { paddingBottom: insets.bottom }]}>
        <Ionicons name="time-outline" size={48} color={Colors.border} />
        <Text style={styles.emptyText}>No route information available</Text>
      </View>
    );
  }

  // Filter stops based on from/to codes
  let filteredStops = status.stops;
  if (fromStationCode || toStationCode) {
    const fromIndex = fromStationCode ? status.stops.findIndex(s => s.stationCode === fromStationCode) : 0;
    const toIndex = toStationCode ? status.stops.findIndex(s => s.stationCode === toStationCode) : status.stops.length - 1;
    if (fromIndex !== -1 && toIndex !== -1 && fromIndex <= toIndex) {
      filteredStops = status.stops.slice(fromIndex, toIndex + 1);
    }
  }

  // Find current stop index for highlighting
  const currentIndex = filteredStops.findIndex(stop => 
    status.currentStation?.stationCode === stop.stationCode
  );

  const getStopStatus = (index: number): "past" | "current" | "future" => {
    if (index < currentIndex) return "past";
    if (index === currentIndex) return "current";
    return "future";
  };

  const formatDelay = (delay?: number) => {
    if (!delay || delay === 0) return null;
    return `+${delay}m`;
  };

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      horizontal={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Route Timeline</Text>
        <Text style={styles.stopCount}>{filteredStops.length} stops</Text>
      </View>

      {filteredStops.map((stop, index) => {
        const stopStatus = getStopStatus(index);
        const isCurrent = stopStatus === "current";
        const showDelay = formatDelay(stop.delay);
        
        return (
          <View key={stop.stationCode} style={styles.stopRow}>
            {/* Timeline indicator */}
            <View style={styles.timeline}>
              <View 
                style={[
                  styles.stopDot,
                  isCurrent && styles.stopDotCurrent,
                  stopStatus === "past" && styles.stopDotPast,
                  stopStatus === "future" && styles.stopDotFuture
                ]}
              >
                {isCurrent && <Ionicons name="location" size={16} color="#FFF" />}
              </View>
              {index < filteredStops.length - 1 && (
                <View 
                  style={[
                    styles.line,
                    stopStatus === "past" && styles.linePast,
                    (stopStatus === "current" || stopStatus === "future") && styles.lineFuture
                  ]}
                />
              )}
            </View>

            {/* Stop details */}
            <View style={[styles.stopContent, isCurrent && styles.stopContentCurrent]}>
              <View style={styles.stopInfo}>
                <Text style={[styles.stopName, isCurrent && styles.stopNameCurrent]}>
                  {stop.stationName}
                </Text>
                <Text style={styles.stopCode}>{stop.stationCode}</Text>
              </View>

              <View style={styles.times}>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Arr</Text>
                  <Text style={[
                    styles.timeValue, 
                    stopStatus === "past" && styles.timePast
                  ]}>
                    {stop.scheduledArrival}
                  </Text>
                  {stop.actualArrival && (
                    <Text style={[styles.timeActual, stopStatus === "past" && styles.timePast]}>
                      {stop.actualArrival}
                    </Text>
                  )}
                </View>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Dep</Text>
                  <Text style={[
                    styles.timeValue, 
                    stopStatus === "past" && styles.timePast
                  ]}>
                    {stop.scheduledDeparture}
                  </Text>
                  {stop.actualDeparture && (
                    <Text style={[styles.timeActual, stopStatus === "past" && styles.timePast]}>
                      {stop.actualDeparture}
                    </Text>
                  )}
                </View>
              </View>

              {showDelay && (
                <View style={[
                  styles.delayBadge, 
                  { backgroundColor: stop.delay! > 30 ? "#FEE2E2" : "#FEF3C7" }
                ]}>
                  <Text style={[
                    styles.delayText,
                    { color: stop.delay! > 30 ? Colors.error : Colors.warning }
                  ]}>
                    {showDelay}
                  </Text>
                </View>
              )}

              <View style={styles.statusBadge}>
                <Text style={[
                  styles.statusText,
                  stopStatus === "past" && { color: Colors.success },
                  stopStatus === "current" && { color: Colors.primary },
                  stopStatus === "future" && { color: Colors.textMuted }
                ]}>
                  {stop.status || (stopStatus === "past" ? "Departed" : 
                    isCurrent ? "Current" : 
                    "Scheduled")}
                </Text>
              </View>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  title: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  stopCount: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingBottom: 16,
  },
  timeline: {
    width: 24,
    alignItems: "center",
  },
  stopDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  stopDotCurrent: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  stopDotPast: {
    backgroundColor: Colors.success,
  },
  stopDotFuture: {
    backgroundColor: "#EFF6FF",
  },
  line: {
    flex: 1,
    width: 2,
    height: 20,
    backgroundColor: Colors.borderLight,
  },
  linePast: {
    backgroundColor: Colors.success,
  },
  lineFuture: {
    backgroundColor: Colors.borderLight,
  },
  stopContent: {
    flex: 1,
    padding: 12,
    backgroundColor: "transparent",
  },
  stopContentCurrent: {
    backgroundColor: "#EEF2FF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary + "20",
  },
  stopInfo: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginBottom: 4,
  },
  stopName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    flex: 1,
  },
  stopNameCurrent: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  stopCode: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  times: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  timeBlock: {
    alignItems: "center",
    gap: 2,
  },
  timeLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  timeValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  timePast: {
    textDecorationLine: "line-through",
    color: Colors.textMuted,
  },
  timeActual: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  delayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  delayText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginTop: 4,
    backgroundColor: Colors.surfaceAlt,
  },
  statusText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
    textAlign: "center",
  },
});

