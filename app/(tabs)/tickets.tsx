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
import { useData, Ticket } from "@/context/DataContext";

const FILTERS = ["All", "Confirmed", "Waitlisted", "Cancelled"];

function TicketCard({ ticket, onPress }: { ticket: Ticket; onPress: () => void }) {
  const statusColors: Record<string, { bg: string; text: string; dot: string }> = {
    CONFIRMED: { bg: "#DCFCE7", text: Colors.success, dot: Colors.success },
    WAITLISTED: { bg: "#FEF9C3", text: Colors.warning, dot: Colors.warning },
    CANCELLED: { bg: "#FEE2E2", text: Colors.error, dot: Colors.error },
  };
  const sc = statusColors[ticket.status];

  return (
    <Pressable style={styles.ticketCard} onPress={onPress}>
      <View style={styles.ticketTop}>
        <View>
          <Text style={styles.trainName}>{ticket.trainName}</Text>
          <Text style={styles.trainNumber}>{ticket.trainNumber}</Text>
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
            <View style={styles.routeDot} />
            <View style={styles.routeTrack} />
            <Ionicons name="train" size={14} color={Colors.primary} />
            <View style={styles.routeTrack} />
            <View style={[styles.routeDot, { backgroundColor: Colors.accent }]} />
          </View>
        </View>
        <View style={[styles.stationBlock, { alignItems: "flex-end" }]}>
          <Text style={styles.time}>{ticket.arrival}</Text>
          <Text style={styles.stationCode}>{ticket.toCode}</Text>
          <Text style={styles.stationName} numberOfLines={1}>{ticket.to}</Text>
        </View>
      </View>

      <View style={styles.ticketDivider}>
        <View style={styles.notch} />
        <View style={styles.dashes} />
        <View style={[styles.notch, { transform: [{ scaleX: -1 }] }]} />
      </View>

      <View style={styles.ticketBottom}>
        <View style={styles.infoItem}>
          <Ionicons name="calendar-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.infoText}>
            {new Date(ticket.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="people-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.infoText}>{ticket.passengers.length} pax</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="bookmark-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.infoText}>{ticket.className}</Text>
        </View>
        <Text style={styles.pnrText}>PNR: {ticket.pnr}</Text>
      </View>
    </Pressable>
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
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.headerTitle}>My Tickets</Text>
        <Text style={styles.headerSubtitle}>{myTickets.length} total bookings</Text>
      </LinearGradient>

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
            <Ionicons name="ticket-outline" size={56} color={Colors.border} />
            <Text style={styles.emptyTitle}>No tickets yet</Text>
            <Text style={styles.emptySubtitle}>
              {filter === "All" ? "Book your first train ticket" : `No ${filter.toLowerCase()} tickets`}
            </Text>
            {filter === "All" && (
              <Pressable
                style={styles.bookNowBtn}
                onPress={() => router.push("/(tabs)/search")}
              >
                <Text style={styles.bookNowText}>Search Trains</Text>
              </Pressable>
            )}
          </View>
        ) : (
          filteredTickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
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
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 4,
  },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#FFF" },
  headerSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)" },
  filterBar: { backgroundColor: Colors.surface, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  filterContent: { paddingHorizontal: 16, gap: 8 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.surfaceAlt, borderWidth: 1.5, borderColor: Colors.border },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  filterTextActive: { color: "#FFF" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  ticketCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  ticketTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: 16,
    paddingBottom: 12,
  },
  trainName: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  trainNumber: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  stationBlock: { width: 80 },
  time: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  stationCode: { fontSize: 13, fontFamily: "Inter_700Bold", color: Colors.primary },
  stationName: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  routeMiddle: { flex: 1 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  routeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  routeTrack: { flex: 1, height: 1.5, backgroundColor: Colors.border },
  ticketDivider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
    overflow: "hidden",
  },
  notch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.background,
    marginHorizontal: -8,
    zIndex: 1,
  },
  dashes: {
    flex: 1,
    height: 1.5,
    backgroundColor: Colors.borderLight,
    marginHorizontal: 4,
  },
  ticketBottom: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    backgroundColor: Colors.surfaceAlt,
    flexWrap: "wrap",
  },
  infoItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  infoText: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  pnrText: { fontSize: 12, fontFamily: "Inter_700Bold", color: Colors.primary, marginLeft: "auto" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center" },
  bookNowBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  bookNowText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
});
