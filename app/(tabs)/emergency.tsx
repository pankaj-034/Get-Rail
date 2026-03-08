import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useData, ExchangeListing } from "@/context/DataContext";
import * as Haptics from "expo-haptics";

const TABS = ["Available", "My Listings"];

function ListingCard({
  listing,
  isOwn,
  currentUserId,
  onRequest,
  onCancel,
}: {
  listing: ExchangeListing;
  isOwn: boolean;
  currentUserId: string;
  onRequest: () => void;
  onCancel: () => void;
}) {
  const isRequested = listing.status === "REQUESTED";

  return (
    <Pressable
      style={styles.listingCard}
      onPress={() => router.push({ pathname: "/exchange-detail", params: { listingId: listing.id } })}
    >
      <View style={styles.listingHeader}>
        <View style={styles.trainInfo}>
          <Text style={styles.listingTrainName}>{listing.trainName}</Text>
          <Text style={styles.listingTrainNumber}>{listing.trainNumber}</Text>
        </View>
        <View style={[
          styles.listingStatusBadge,
          {
            backgroundColor:
              listing.status === "AVAILABLE" ? "#DCFCE7" :
              listing.status === "REQUESTED" ? "#FEF9C3" : "#FEE2E2",
          }
        ]}>
          <Text style={[
            styles.listingStatusText,
            {
              color:
                listing.status === "AVAILABLE" ? Colors.success :
                listing.status === "REQUESTED" ? Colors.warning : Colors.error,
            }
          ]}>
            {listing.status === "AVAILABLE" ? "Open" : listing.status === "REQUESTED" ? "Requested" : "Cancelled"}
          </Text>
        </View>
      </View>

      <View style={styles.routeRow}>
        <View style={styles.stationBlock}>
          <Text style={styles.depTime}>{listing.departure}</Text>
          <Text style={styles.stationCode}>{listing.fromCode}</Text>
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
          <Text style={styles.depTime}>{listing.arrival}</Text>
          <Text style={styles.stationCode}>{listing.toCode}</Text>
        </View>
      </View>

      <View style={styles.listingMeta}>
        <View style={styles.metaChip}>
          <Ionicons name="calendar-outline" size={12} color={Colors.textSecondary} />
          <Text style={styles.metaText}>
            {new Date(listing.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
          </Text>
        </View>
        <View style={styles.metaChip}>
          <Ionicons name="bookmark-outline" size={12} color={Colors.textSecondary} />
          <Text style={styles.metaText}>{listing.className}</Text>
        </View>
        <View style={styles.metaChip}>
          <Ionicons name="person-outline" size={12} color={Colors.textSecondary} />
          <Text style={styles.metaText}>{listing.seatNumber}</Text>
        </View>
      </View>

      <View style={styles.priceRow}>
        <View>
          <Text style={styles.priceLabel}>Seller Price</Text>
          <View style={styles.priceBreakdown}>
            <Text style={styles.sellerPrice}>₹{listing.sellerPrice}</Text>
            <Text style={styles.feeText}>+ GST ₹{listing.gst} + Fee ₹{listing.platformFee}</Text>
          </View>
          <Text style={styles.totalPrice}>Total: ₹{listing.totalBuyerPrice}</Text>
        </View>
        {!isOwn && listing.status === "AVAILABLE" && (
          <Pressable
            style={({ pressed }) => [
              styles.requestBtn,
              pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
            ]}
            onPress={(e) => {
              e.stopPropagation();
              onRequest();
            }}
          >
            <Text style={styles.requestBtnText}>Request</Text>
          </Pressable>
        )}
        {isOwn && listing.status === "AVAILABLE" && (
          <Pressable
            style={[styles.requestBtn, styles.cancelBtn]}
            onPress={(e) => {
              e.stopPropagation();
              onCancel();
            }}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
        )}
        {isOwn && listing.status === "REQUESTED" && (
          <Pressable
            style={[styles.requestBtn, { backgroundColor: Colors.success }]}
            onPress={(e) => {
              e.stopPropagation();
              router.push({ pathname: "/exchange-detail", params: { listingId: listing.id } });
            }}
          >
            <Text style={styles.requestBtnText}>Review</Text>
          </Pressable>
        )}
      </View>

      {listing.status === "REQUESTED" && isOwn && listing.requesterName && (
        <View style={styles.requesterInfo}>
          <Ionicons name="person-circle-outline" size={16} color={Colors.info} />
          <Text style={styles.requesterText}>
            {listing.requesterName} has requested this seat
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export default function EmergencyScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { exchangeListings, requestExchange, cancelExchangeListing } = useData();
  const [activeTab, setActiveTab] = useState("Available");

  const available = exchangeListings.filter(
    (l) => l.status === "AVAILABLE" && l.sellerId !== user?.id
  );
  const myListings = exchangeListings.filter((l) => l.sellerId === user?.id);

  const displayed = activeTab === "Available" ? available : myListings;

  const handleRequest = async (listing: ExchangeListing) => {
    if (!user) {
      Alert.alert("Login required", "Please login to request a seat");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await requestExchange(listing.id, user.id, user.name, user.phone);
    Alert.alert(
      "Request Sent!",
      "The seller has been notified. They will review and approve your request.",
      [{ text: "OK" }]
    );
  };

  const handleCancel = (listingId: string) => {
    Alert.alert(
      "Cancel Listing",
      "Are you sure you want to remove this listing?",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            cancelExchangeListing(listingId);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#B94A00", Colors.accent]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Seat Exchange</Text>
            <Text style={styles.headerSubtitle}>Secure peer-to-peer transfers</Text>
          </View>
          <Pressable
            style={styles.listBtn}
            onPress={() => router.push("/(tabs)/tickets")}
          >
            <Ionicons name="add" size={20} color={Colors.accent} />
            <Text style={styles.listBtnText}>List Seat</Text>
          </Pressable>
        </View>

        <View style={styles.infoCards}>
          <View style={styles.infoCard}>
            <Text style={styles.infoValue}>{available.length}</Text>
            <Text style={styles.infoLabel}>Available</Text>
          </View>
          <View style={styles.infoCardDivider} />
          <View style={styles.infoCard}>
            <Text style={styles.infoValue}>{myListings.filter(l => l.status !== "CANCELLED").length}</Text>
            <Text style={styles.infoLabel}>My Listings</Text>
          </View>
          <View style={styles.infoCardDivider} />
          <View style={styles.infoCard}>
            <Text style={styles.infoValue}>100%</Text>
            <Text style={styles.infoLabel}>Secure</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <Pressable
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark" size={14} color={Colors.info} />
          <Text style={styles.securityText}>
            Name transfers automatically on exchange completion. PNR remains the same.
          </Text>
        </View>

        {displayed.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="swap-horizontal-outline" size={56} color={Colors.border} />
            <Text style={styles.emptyTitle}>
              {activeTab === "Available" ? "No seats available" : "No listings yet"}
            </Text>
            <Text style={styles.emptySubtitle}>
              {activeTab === "Available"
                ? "Check back soon for available seats"
                : "Go to My Tickets to list a seat for exchange"}
            </Text>
            {activeTab === "My Listings" && (
              <Pressable style={styles.goBtn} onPress={() => router.push("/(tabs)/tickets")}>
                <Text style={styles.goBtnText}>View My Tickets</Text>
              </Pressable>
            )}
          </View>
        ) : (
          displayed.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              isOwn={listing.sellerId === user?.id}
              currentUserId={user?.id || ""}
              onRequest={() => handleRequest(listing)}
              onCancel={() => handleCancel(listing.id)}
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
    gap: 16,
  },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#FFF" },
  headerSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  listBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFF",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  listBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.accent },
  infoCards: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.15)",
    borderRadius: 14,
    padding: 14,
  },
  infoCard: { flex: 1, alignItems: "center", gap: 2 },
  infoCardDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.2)" },
  infoValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFF" },
  infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  tabBar: { flexDirection: "row", backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  tab: { flex: 1, paddingVertical: 14, alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: Colors.accent },
  tabText: { fontSize: 15, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  tabTextActive: { color: Colors.accent, fontFamily: "Inter_700Bold" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  securityNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#EFF6FF",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  securityText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.info, lineHeight: 18 },
  listingCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
    gap: 0,
  },
  listingHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", padding: 16, paddingBottom: 10 },
  trainInfo: {},
  listingTrainName: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  listingTrainNumber: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  listingStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  listingStatusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  routeRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingBottom: 10 },
  stationBlock: { width: 60 },
  depTime: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  stationCode: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.primary },
  routeMiddle: { flex: 1 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  routeDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: Colors.primary },
  routeTrack: { flex: 1, height: 1.5, backgroundColor: Colors.border },
  listingMeta: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingBottom: 12, flexWrap: "wrap" },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  metaText: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  priceLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textMuted },
  priceBreakdown: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  sellerPrice: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  feeText: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  totalPrice: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.accent },
  requestBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  requestBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  cancelBtn: { backgroundColor: Colors.error },
  cancelBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  requesterInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#EFF6FF",
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#BFDBFE",
  },
  requesterText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.info },
  emptyState: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center", paddingHorizontal: 24 },
  goBtn: { backgroundColor: Colors.accent, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  goBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
});
