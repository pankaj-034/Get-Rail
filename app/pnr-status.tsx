import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { getApiUrl } from "@/lib/query-client";

interface PNRStatus {
  pnr: string;
  trainNumber: string;
  trainName: string;
  fromStation: string;
  toStation: string;
  date: string;
  chartStatus: string;
  passengers: {
    name: string;
    age: string;
    sex: string;
    bookingStatus: string;
    currentStatus: string;
    coach: string;
    berth: string;
  }[];
}

export default function PNRStatusScreen() {
  const insets = useSafeAreaInsets();
  const [pnr, setPnr] = useState("");
  const [status, setStatus] = useState<PNRStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchPNR = async () => {
    if (!pnr.match(/^\d{10}$/)) {
      setError("Enter valid 10-digit PNR");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/pnr/${pnr}`, baseUrl);
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("PNR not found");
      const data = await res.json();
      setStatus(data);
    } catch (e: any) {
      setError(e.message || "Failed to fetch PNR status");
    }
    setLoading(false);
  };

  const savePNR = () => {
    // TODO: Save to Context/Auth for notifications
    alert("PNR saved for updates!");
  };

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
        <Text style={styles.headerTitle}>PNR Status</Text>
      </LinearGradient>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <TextInput
            style={styles.pnrInput}
            placeholder="Enter 10-digit PNR number"
            placeholderTextColor={Colors.textMuted}
            value={pnr}
            onChangeText={setPnr}
            keyboardType="number-pad"
            maxLength={10}
          />
          <Pressable style={styles.checkBtn} onPress={fetchPNR}>
            <Text style={styles.checkBtnText}>Check Status</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Fetching PNR...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={48} color={Colors.warning} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : status && (
          <View style={styles.statusCard}>
            <View style={styles.trainInfo}>
              <Text style={styles.trainNumber}>#{status.trainNumber}</Text>
              <Text style={styles.trainName}>{status.trainName}</Text>
              <View style={styles.routeRow}>
                <View style={styles.stationInfo}>
                  <Text style={styles.stationCode}>{status.fromStation.split(' (')[0]}</Text>
                  <Text style={styles.stationName}>{status.fromStation}</Text>
                </View>
                <Ionicons name="arrow-forward" size={20} color={Colors.primary} />
                <View style={styles.stationInfo}>
                  <Text style={styles.stationCode}>{status.toStation.split(' (')[0]}</Text>
                  <Text style={styles.stationName}>{status.toStation}</Text>
                </View>
              </View>
              <View style={styles.journeyInfo}>
                <Text style={styles.journeyDate}>{status.date}</Text>
                <Text style={styles.chartStatus}>Chart: {status.chartStatus}</Text>
              </View>
            </View>

            <Pressable style={styles.saveBtn} onPress={savePNR}>
              <Ionicons name="bookmark-outline" size={20} color={Colors.primary} />
              <Text style={styles.saveBtnText}>Save PNR for Updates</Text>
            </Pressable>

            <ScrollView style={styles.passengersScroll}>
              {status.passengers.map((passenger, index) => (
                <View key={index} style={styles.passengerCard}>
                  <View style={styles.passengerHeader}>
                    <Text style={styles.passengerName}>{passenger.name}</Text>
                    <Text style={[styles.statusBadge, { backgroundColor: passenger.currentStatus === 'Confirmed' ? '#DCFCE7' : '#FEF3C7' }]}>
                      {passenger.currentStatus}
                    </Text>
                  </View>
                  <View style={styles.passengerDetails}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Age</Text>
                      <Text style={styles.detailValue}>{passenger.age}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Coach</Text>
                      <Text style={styles.detailValue}>{passenger.coach}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Berth</Text>
                      <Text style={styles.detailValue}>{passenger.berth}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  backBtn: { width: 36, height: 36, justifyContent: "center", marginBottom: 16 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#FFF" },
  scroll: { flex: 1 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
    margin: 16,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  pnrInput: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 20,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
    textAlign: "center",
    letterSpacing: 2,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  checkBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
  },
  checkBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  loadingCard: {
    margin: 16,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 40,
    alignItems: "center",
    gap: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  loadingText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  errorCard: {
    margin: 16,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 24,
    alignItems: "center",
    gap: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  errorText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.error,
    textAlign: "center",
  },
  statusCard: {
    margin: 16,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
    gap: 20,
  },
  trainInfo: { gap: 12 },
  trainNumber: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
    textAlign: "center",
  },
  trainName: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    textAlign: "center",
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    gap: 12,
  },
  stationInfo: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  stationCode: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  stationName: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  journeyInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    backgroundColor: Colors.primary + "05",
    borderRadius: 10,
  },
  journeyDate: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  chartStatus: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary + "10",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary + "20",
  },
  saveBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  passengersScroll: { maxHeight: 400 },
  passengerCard: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  passengerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  passengerName: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  passengerDetails: {
    flexDirection: "row",
    gap: 20,
  },
  detailRow: {
    flex: 1,
    gap: 4,
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  detailValue: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
});
