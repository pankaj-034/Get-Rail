import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  Animated,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useData, Ticket } from "@/context/DataContext";

const FILTERS = ["All", "Confirmed", "Waitlisted", "Cancelled"];

function TicketCard({ ticket, onPress, index }: { ticket: Ticket; onPress: () => void; index: number }) {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 400, delay: index * 80, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 400, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  const statusColors: Record<string, { bg: string; text: string; dot: string }> = {
    CONFIRMED: { bg: "#E8F5E9", text: Colors.success, dot: Colors.success },
    WAITLISTED: { bg: "#FFF3E0", text: Colors.warning, dot: Colors.warning },
    CANCELLED: { bg: "#FFEBEE", text: Colors.error, dot: Colors.error },
  };
  const sc = statusColors[ticket.status] || statusColors.CANCELLED;

  return (
    <Animated.View style={{
      transform: [{ translateY: slideAnim }],
      opacity: opacityAnim,
    }}>
      <Pressable style={styles.ticketCard} onPress={onPress}>
        {/* Top color bar based on status */}
        <View style={[styles.ticketTopBar, { backgroundColor: sc.dot }]} />

        <View style={styles.ticketTop}>
          <View>
            <Text style={styles.trainName}>{ticket.trainName}</Text>
            <Text style={styles.trainNumber}>#{ticket.trainNumber}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: sc.dot }]} />
            <Text style={[styles.statusText, { color: sc.text }]}>{ticket.status}</Text>
          </View>
        </View>

        <View style={styles.routeRow}>
          <View style={styles.stationBlock}>
            <Text style={styles.time}>{ticket.departure}</Text>
            <Text style={styles.stationCode}>{ticket.fromCode}</Text>
            <Text style={styles.stationName} numberOfLines={1}>{ticket.from}</Text>
          </View>
          <View style={styles.routeMiddle}>
            <View style={styles.routeLine}>
              <View style={[styles.routeDot, { backgroundColor: Colors.primary }]} />
              <View style={styles.routeTrack} />
              <View style={styles.routeTrainIcon}>
                <Ionicons name="train" size={14} color={Colors.primary} />
              </View>
              <View style={styles.routeTrack} />
              <View style={[styles.routeDot, { backgroundColor: Colors.accentTeal }]} />
            </View>
            <Text style={styles.routeDuration}>Direct</Text>
          </View>
          <View style={[styles.stationBlock, { alignItems: "flex-end" }]}>
            <Text style={styles.time}>{ticket.arrival}</Text>
            <Text style={[styles.stationCode, { color: Colors.accentTeal }]}>{ticket.toCode}</Text>
            <Text style={styles.stationName} numberOfLines={1}>{ticket.to}</Text>
          </View>
        </View>

        {/* Perforated Divider */}
        <View style={styles.ticketDivider}>
          <View style={[styles.notch, { backgroundColor: Colors.background }]} />
          <View style={styles.dashes} />
          <View style={[styles.notch, { backgroundColor: Colors.background, transform: [{ scaleX: -1 }] }]} />
        </View>

        <View style={styles.ticketBottom}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar-outline" size={13} color={Colors.primary} />
            <Text style={styles.infoText}>
              {new Date(ticket.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="people-outline" size={13} color={Colors.primary} />
            <Text style={styles.infoText}>{ticket.passengers.length} pax</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="bookmark-outline" size={13} color={Colors.primary} />
            <Text style={styles.infoText}>{ticket.className}</Text>
          </View>
          <Text style={styles.pnrText}>PNR: {ticket.pnr}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function TicketsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getMyTickets } = useData();
  const [filter, setFilter] = useState("All");

  const myTickets = user ? getMyTickets(user.id) : [];
  const filteredTickets = filter === "All"
    ? myTickets
    : myTickets.filter((t) => t.status === filter.toUpperCase());

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0D47A1", "#1565C0", "#42A5F5"]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>My Tickets</Text>
            <Text style={styles.headerSubtitle}>{myTickets.length} total bookings</Text>
          </View>
          <View style={styles.headerIconBg}>
            <Ionicons name="ticket" size={22} color="rgba(255,255,255,0.85)" />
          </View>
        </View>
      </LinearGradient>

      {/* Filter Bar */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContent}>
          {FILTERS.map((f) => (
            <Pressable
              key={f}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
      >
        {filteredTickets.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="ticket-outline" size={40} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No tickets yet</Text>
            <Text style={styles.emptySubtitle}>
              {filter === "All" ? "Book your first train ticket" : `No ${filter.toLowerCase()} tickets`}
            </Text>
            {filter === "All" && (
              <Pressable
                style={styles.bookNowBtn}
                onPress={() => router.push("/(tabs)/search")}
              >
                <Ionicons name="search" size={16} color="#FFF" />
                <Text style={styles.bookNowText}>Search Trains</Text>
              </Pressable>
            )}
          </View>
        ) : (
          filteredTickets.map((ticket, i) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              index={i}
              onPress={() => router.push({ pathname: "/ticket-detail", params: { ticketId: ticket.id } })}
            />
          ))
        )}
        <View style={{ height: Platform.OS === "web" ? 100 : 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 22 },
  headerContent: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  headerTitle: { fontSize: 30, fontFamily: "Inter_700Bold", color: "#FFF" },
  headerSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)", marginTop: 2 },
  headerIconBg: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  filterBar: {
    backgroundColor: Colors.surface,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  filterContent: { paddingHorizontal: 16, gap: 8 },
  filterChip: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  filterTextActive: { color: "#FFF", fontFamily: "Inter_600SemiBold" },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, gap: 14 },
  ticketCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "rgba(21,101,192,0.12)",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  ticketTopBar: { height: 4, width: "100%" },
  ticketTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: 16,
    paddingBottom: 10,
  },
  trainName: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  trainNumber: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginTop: 1 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  stationBlock: { width: 80 },
  time: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  stationCode: { fontSize: 13, fontFamily: "Inter_700Bold", color: Colors.primary, marginTop: 1 },
  stationName: { fontSize: 10, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginTop: 1 },
  routeMiddle: { flex: 1, alignItems: "center", gap: 3 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 4, width: "100%" },
  routeDot: { width: 8, height: 8, borderRadius: 4 },
  routeTrack: { flex: 1, height: 2, backgroundColor: Colors.border },
  routeTrainIcon: {},
  routeDuration: { fontSize: 10, fontFamily: "Inter_400Regular", color: Colors.textMuted },
  ticketDivider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 2,
    overflow: "hidden",
  },
  notch: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginHorizontal: -9,
    zIndex: 1,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  dashes: {
    flex: 1,
    height: 1.5,
    backgroundColor: Colors.border,
    marginHorizontal: 4,
    borderStyle: "dashed",
  },
  ticketBottom: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.background,
    flexWrap: "wrap",
  },
  infoItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  infoText: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  pnrText: { fontSize: 12, fontFamily: "Inter_700Bold", color: Colors.primary, marginLeft: "auto" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 16 },
  emptyIconBg: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.border,
  },
  emptyTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center" },
  bookNowBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 13,
    marginTop: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  bookNowText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
});
