import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  TextInput,
  Animated,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";

const QUICK_ROUTES = [
  { from: "New Delhi", fromCode: "NDLS", to: "Mumbai Central", toCode: "MMCT" },
  { from: "New Delhi", fromCode: "NDLS", to: "Howrah Junction", toCode: "HWH" },
  { from: "New Delhi", fromCode: "NDLS", to: "Bengaluru City", toCode: "SBC" },
  { from: "New Delhi", fromCode: "NDLS", to: "Chennai Central", toCode: "MAS" },
];

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getMyTickets, recentSearches } = useData();
  const myTickets = user ? getMyTickets(user.id) : [];
  const upcomingTickets = myTickets
    .filter((t) => t.status !== "CANCELLED" && new Date(t.date) >= new Date())
    .slice(0, 2);

  const today = new Date().toISOString().split("T")[0];
  const firstName = user?.name?.split(" ")[0] || "Traveller";
  const [pnrInput, setPnrInput] = useState("");
  const [trainNoInput, setTrainNoInput] = useState("");

  // Animations
  const trainX = useRef(new Animated.Value(-60)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentSlide = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    // Header fade in
    Animated.timing(headerOpacity, { toValue: 1, duration: 500, useNativeDriver: true }).start();

    // Looping train
    const runTrain = () => {
      trainX.setValue(-60);
      Animated.timing(trainX, {
        toValue: 420,
        duration: 4000,
        useNativeDriver: true,
      }).start(() => runTrain());
    };
    runTrain();

    // Content slide up
    Animated.parallel([
      Animated.timing(contentOpacity, { toValue: 1, duration: 600, delay: 200, useNativeDriver: true }),
      Animated.timing(contentSlide, { toValue: 0, duration: 600, delay: 200, useNativeDriver: true }),
    ]).start();
  }, []);

  const checkPNR = () => {
    if (pnrInput.match(/^\d{10}$/)) {
      router.push({ pathname: "/pnr-status", params: { pnr: pnrInput } });
      setPnrInput("");
    }
  };

  const checkTrainStatus = () => {
    if (trainNoInput.match(/^\d{5}$/)) {
      router.push({ pathname: "/running-status", params: { trainNumber: trainNoInput } });
      setTrainNoInput("");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View style={{ opacity: headerOpacity }}>
        <LinearGradient
          colors={["#0D47A1", "#1565C0", "#42A5F5"]}
          style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Animated Train Track */}
          <View style={styles.trainTrackRow} pointerEvents="none">
            <View style={styles.trackLine} />
            <Animated.View style={[{ position: "absolute", transform: [{ translateX: trainX }] }]}>
              <Ionicons name="train" size={22} color="rgba(255,255,255,0.4)" />
            </Animated.View>
          </View>

          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>{getGreeting()} 👋</Text>
              <Text style={styles.userName}>{firstName}</Text>
            </View>
            <Pressable style={styles.notifBtn} onPress={() => router.push("/(tabs)/profile")}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{firstName[0].toUpperCase()}</Text>
              </View>
            </Pressable>
          </View>

          <Pressable
            style={styles.searchCard}
            onPress={() => router.push("/(tabs)/search")}
          >
            <View style={styles.searchCardInner}>
              <View style={styles.searchIconBg}>
                <Ionicons name="search" size={18} color={Colors.primary} />
              </View>
              <Text style={styles.searchBtnText}>Search trains, routes...</Text>
              <View style={styles.searchArrow}>
                <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
              </View>
            </View>
          </Pressable>
        </LinearGradient>
      </Animated.View>

      <Animated.View
        style={[
          styles.content,
          { opacity: contentOpacity, transform: [{ translateY: contentSlide }] },
        ]}
      >
        {/* Quick Status Checks */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.sectionAccent} />
              <Text style={styles.sectionTitle}>Quick Status</Text>
            </View>
          </View>
          <View style={styles.quickRow}>
            {/* PNR Check */}
            <View style={styles.quickCard}>
              <View style={styles.quickHeader}>
                <View style={[styles.quickIconBg, { backgroundColor: "#EBF5FF" }]}>
                  <Ionicons name="document-text" size={18} color={Colors.primary} />
                </View>
                <Text style={styles.quickTitle}>PNR Status</Text>
              </View>
              <TextInput
                style={styles.quickInput}
                placeholder="1234567890"
                placeholderTextColor={Colors.textMuted}
                value={pnrInput}
                onChangeText={setPnrInput}
                keyboardType="number-pad"
                maxLength={10}
                returnKeyType="search"
                onSubmitEditing={checkPNR}
              />
              <Pressable style={styles.quickBtn} onPress={checkPNR}>
                <Text style={styles.quickBtnText}>Check PNR</Text>
              </Pressable>
            </View>

            {/* Train Status */}
            <View style={styles.quickCard}>
              <View style={styles.quickHeader}>
                <View style={[styles.quickIconBg, { backgroundColor: "#E0F7FA" }]}>
                  <Ionicons name="train" size={18} color={Colors.accentTeal} />
                </View>
                <Text style={styles.quickTitle}>Live Status</Text>
              </View>
              <TextInput
                style={styles.quickInput}
                placeholder="12345"
                placeholderTextColor={Colors.textMuted}
                value={trainNoInput}
                onChangeText={setTrainNoInput}
                keyboardType="number-pad"
                maxLength={5}
                returnKeyType="search"
                onSubmitEditing={checkTrainStatus}
              />
              <Pressable style={[styles.quickBtn, { backgroundColor: Colors.accentTeal }]} onPress={checkTrainStatus}>
                <Text style={styles.quickBtnText}>Track Train</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: "Total Trips", value: myTickets.length, icon: "train-outline", color: Colors.primary },
            { label: "Upcoming", value: upcomingTickets.length, icon: "calendar-outline", color: "#00ACC1" },
            { label: "Confirmed", value: myTickets.filter(t => t.status === "CONFIRMED").length, icon: "checkmark-circle-outline", color: Colors.success },
          ].map((stat) => (
            <View key={stat.label} style={styles.statCard}>
              <Ionicons name={stat.icon as any} size={20} color={stat.color} />
              <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Upcoming Trips */}
        {upcomingTickets.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Upcoming Trips</Text>
              </View>
              <Pressable onPress={() => router.push("/(tabs)/tickets")}>
                <Text style={styles.seeAll}>See all →</Text>
              </Pressable>
            </View>
            {upcomingTickets.map((ticket) => (
              <Pressable
                key={ticket.id}
                style={styles.tripCard}
                onPress={() =>
                  router.push({ pathname: "/ticket-detail", params: { ticketId: ticket.id } })
                }
              >
                <View style={styles.tripCardTop}>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: ticket.status === "CONFIRMED" ? "#E8F5E9" : "#FFF3E0" }
                  ]}>
                    <View style={[
                      styles.statusDot,
                      { backgroundColor: ticket.status === "CONFIRMED" ? Colors.success : Colors.warning }
                    ]} />
                    <Text style={[
                      styles.statusText,
                      { color: ticket.status === "CONFIRMED" ? Colors.success : Colors.warning }
                    ]}>
                      {ticket.status}
                    </Text>
                  </View>
                  <Text style={styles.pnrText}>PNR: {ticket.pnr}</Text>
                </View>
                <View style={styles.tripRoute}>
                  <View style={styles.tripStation}>
                    <Text style={styles.tripTime}>{ticket.departure}</Text>
                    <Text style={styles.tripCode}>{ticket.fromCode}</Text>
                  </View>
                  <View style={styles.tripMiddle}>
                    <View style={styles.tripLine}>
                      <View style={[styles.tripLineDot, { backgroundColor: Colors.primary }]} />
                      <View style={styles.tripLineTrack} />
                      <View style={styles.trainDotIcon}>
                        <Ionicons name="train" size={14} color={Colors.primary} />
                      </View>
                      <View style={styles.tripLineTrack} />
                      <View style={[styles.tripLineDot, { backgroundColor: Colors.accentTeal }]} />
                    </View>
                    <Text style={styles.tripDuration}>{ticket.trainName}</Text>
                  </View>
                  <View style={styles.tripStation}>
                    <Text style={styles.tripTime}>{ticket.arrival}</Text>
                    <Text style={styles.tripCode}>{ticket.toCode}</Text>
                  </View>
                </View>
                <View style={styles.tripCardBottom}>
                  <Text style={styles.tripDate}>{formatDate(ticket.date)}</Text>
                  <Text style={styles.tripClass}>{ticket.className} · {ticket.seatNumber}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {/* Popular Routes / Recent Searches */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>
              {recentSearches.length > 0 ? "Recent Searches" : "Popular Routes"}
            </Text>
          </View>
          <View style={styles.routesGrid}>
            {(recentSearches.length > 0 ? recentSearches : QUICK_ROUTES).map((route, i) => (
              <Pressable
                key={i}
                style={styles.routeCard}
                onPress={() =>
                  router.push({
                    pathname: "/train-results",
                    params: {
                      from: route.from,
                      fromCode: route.fromCode,
                      to: route.to,
                      toCode: route.toCode,
                      date: today,
                      classCode: "ALL",
                    },
                  })
                }
              >
                <View style={styles.routeIconRow}>
                  <View style={styles.routeFromDot} />
                  <View style={styles.routeDash} />
                  <Ionicons name="train" size={12} color={Colors.primary} />
                  <View style={styles.routeDash} />
                  <View style={styles.routeToDot} />
                </View>
                <View style={styles.routeStations}>
                  <Text style={styles.routeCode}>{route.fromCode}</Text>
                  <Ionicons name="arrow-forward" size={12} color={Colors.textMuted} />
                  <Text style={styles.routeCode}>{route.toCode}</Text>
                </View>
                <Text style={styles.routeName} numberOfLines={1}>{route.to}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Emergency Banner */}
        <View style={styles.section}>
          <LinearGradient
            colors={["#E65100", "#FF7043"]}
            style={styles.emergencyCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.emergencyPattern}>
              {[...Array(6)].map((_, i) => (
                <View key={i} style={styles.emergencyPatternDot} />
              ))}
            </View>
            <View style={styles.emergencyContent}>
              <View style={styles.emergencyIconBg}>
                <Ionicons name="swap-horizontal" size={24} color="#FFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.emergencyTitle}>Emergency Seat Exchange</Text>
                <Text style={styles.emergencyDesc}>
                  Can't travel? Exchange your seat securely
                </Text>
              </View>
            </View>
            <Pressable
              style={styles.emergencyBtn}
              onPress={() => router.push("/(tabs)/emergency")}
            >
              <Text style={styles.emergencyBtnText}>Explore</Text>
              <Ionicons name="arrow-forward" size={14} color="#E65100" />
            </Pressable>
          </LinearGradient>
        </View>

        <View style={{ height: Platform.OS === "web" ? 100 : 120 }} />
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 18,
    overflow: "hidden",
  },
  trainTrackRow: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 56,
    height: 24,
    overflow: "hidden",
  },
  trackLine: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 12,
    height: 1.5,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  greeting: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  userName: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
    marginTop: 2,
  },
  notifBtn: { padding: 2 },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
  },
  avatarText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  searchCard: {
    backgroundColor: "#FFF",
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: "rgba(13,71,161,0.25)",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 5,
  },
  searchCardInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  searchIconBg: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBtnText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  searchArrow: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { paddingHorizontal: 16, paddingTop: 20, gap: 24 },
  quickRow: { flexDirection: "row", gap: 12 },
  quickCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 14,
    gap: 10,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  quickHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  quickIconBg: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  quickTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.text },
  quickInput: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  quickBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  quickBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    gap: 4,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  statValue: { fontSize: 24, fontFamily: "Inter_700Bold", color: Colors.primary },
  statLabel: { fontSize: 10, fontFamily: "Inter_500Medium", color: Colors.textSecondary, textAlign: "center" },
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionAccent: { width: 4, height: 18, borderRadius: 2, backgroundColor: Colors.primary },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: Colors.text },
  seeAll: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  tripCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    gap: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  tripCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  pnrText: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  tripRoute: { flexDirection: "row", alignItems: "center", gap: 8 },
  tripStation: { alignItems: "center", minWidth: 50 },
  tripTime: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  tripCode: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  tripMiddle: { flex: 1, alignItems: "center", gap: 4 },
  tripLine: { flexDirection: "row", alignItems: "center", gap: 4, width: "100%" },
  tripLineDot: { width: 8, height: 8, borderRadius: 4 },
  tripLineTrack: { flex: 1, height: 2, backgroundColor: Colors.border },
  trainDotIcon: {},
  tripDuration: { fontSize: 10, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center" },
  tripCardBottom: { flexDirection: "row", justifyContent: "space-between" },
  tripDate: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  tripClass: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  routesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  routeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    width: "47.5%",
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  routeIconRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  routeFromDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: Colors.primary },
  routeDash: { flex: 1, height: 1.5, backgroundColor: Colors.border },
  routeToDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: Colors.accentTeal },
  routeStations: { flexDirection: "row", alignItems: "center", gap: 6 },
  routeCode: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.text },
  routeName: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  emergencyCard: {
    borderRadius: 20,
    padding: 18,
    gap: 12,
    overflow: "hidden",
  },
  emergencyPattern: {
    position: "absolute",
    right: -10,
    top: -10,
    flexDirection: "row",
    flexWrap: "wrap",
    width: 100,
    gap: 8,
    opacity: 0.15,
  },
  emergencyPatternDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: "#FFF" },
  emergencyContent: { flexDirection: "row", alignItems: "center", gap: 14 },
  emergencyIconBg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  emergencyTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#FFF" },
  emergencyDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", marginTop: 2 },
  emergencyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  emergencyBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#E65100" },
});
