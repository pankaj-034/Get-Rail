import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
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

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getMyTickets } = useData();
  const myTickets = user ? getMyTickets(user.id) : [];
  const upcomingTickets = myTickets
    .filter((t) => t.status !== "CANCELLED" && new Date(t.date) >= new Date())
    .slice(0, 2);

  const today = new Date().toISOString().split("T")[0];

  const firstName = user?.name?.split(" ")[0] || "Traveller";

  return (
    <ScrollView
      style={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Good morning</Text>
            <Text style={styles.userName}>{firstName}</Text>
          </View>
          <Pressable
            style={styles.notifBtn}
            onPress={() => router.push("/(tabs)/profile")}
          >
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{firstName[0].toUpperCase()}</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.searchCard}>
          <Text style={styles.searchCardLabel}>Where are you travelling?</Text>
          <Pressable
            style={styles.searchBtn}
            onPress={() => router.push("/(tabs)/search")}
          >
            <Ionicons name="search" size={18} color={Colors.textSecondary} />
            <Text style={styles.searchBtnText}>Search trains...</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.statsRow}>
          {[
            { label: "Total Trips", value: myTickets.length, icon: "train-outline" },
            { label: "Upcoming", value: upcomingTickets.length, icon: "calendar-outline" },
            { label: "Confirmed", value: myTickets.filter(t => t.status === "CONFIRMED").length, icon: "checkmark-circle-outline" },
          ].map((stat) => (
            <View key={stat.label} style={styles.statCard}>
              <Ionicons name={stat.icon as any} size={20} color={Colors.primary} />
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {upcomingTickets.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Trips</Text>
              <Pressable onPress={() => router.push("/(tabs)/tickets")}>
                <Text style={styles.seeAll}>See all</Text>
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
                    { backgroundColor: ticket.status === "CONFIRMED" ? "#DCFCE7" : "#FEF9C3" }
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
                      <View style={styles.tripLineDot} />
                      <View style={styles.tripLineTrack} />
                      <Ionicons name="train" size={16} color={Colors.primary} />
                      <View style={styles.tripLineTrack} />
                      <View style={styles.tripLineDot} />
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Popular Routes</Text>
          <View style={styles.routesGrid}>
            {QUICK_ROUTES.map((route, i) => (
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
                <View style={styles.routeStations}>
                  <Text style={styles.routeCode}>{route.fromCode}</Text>
                  <Ionicons name="arrow-forward" size={14} color={Colors.textSecondary} />
                  <Text style={styles.routeCode}>{route.toCode}</Text>
                </View>
                <Text style={styles.routeName} numberOfLines={1}>{route.to}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={[styles.section, styles.emergencyBanner]}>
          <LinearGradient
            colors={["#FF6B35", "#E8721A"]}
            style={styles.emergencyCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.emergencyContent}>
              <Ionicons name="swap-horizontal" size={28} color="#FFF" />
              <View>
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
              <Ionicons name="arrow-forward" size={14} color={Colors.accent} />
            </Pressable>
          </LinearGradient>
        </View>

        <View style={{ height: Platform.OS === "web" ? 100 : 120 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 20,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  greeting: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
  },
  userName: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  notifBtn: { padding: 4 },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
  },
  avatarText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  searchCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    gap: 10,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 4,
  },
  searchCardLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  searchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchBtnText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  content: { padding: 20, gap: 24 },
  statsRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    gap: 4,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  statValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
  section: { gap: 12 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  seeAll: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  tripCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  tripCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  pnrText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  tripRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tripStation: { alignItems: "center", minWidth: 50 },
  tripTime: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  tripCode: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  tripMiddle: { flex: 1, alignItems: "center", gap: 4 },
  tripLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    width: "100%",
  },
  tripLineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  tripLineTrack: {
    flex: 1,
    height: 1.5,
    backgroundColor: Colors.border,
  },
  tripDuration: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
  tripCardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  tripDate: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  tripClass: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  routesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  routeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    width: "47.5%",
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  routeStations: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  routeCode: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  routeName: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  emergencyBanner: {},
  emergencyCard: {
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  emergencyContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  emergencyTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  emergencyDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  emergencyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    alignSelf: "flex-start",
  },
  emergencyBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.accent,
  },
});
