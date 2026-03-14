import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import * as Haptics from "expo-haptics";

export default function ExchangeDetailScreen() {
  const insets = useSafeAreaInsets();
  const { listingId } = useLocalSearchParams<{ listingId: string }>();
  const { user } = useAuth();
  const { exchangeListings, approveExchange, cancelExchangeListing, requestExchange } = useData();

  const listing = exchangeListings.find((l) => l.id === listingId);

  if (!listing) {
    return (
      <View style={styles.errorState}>
        <Ionicons name="swap-horizontal-outline" size={48} color={Colors.border} />
        <Text style={styles.errorTitle}>Listing not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const isOwner = listing.sellerId === user?.id;
  const isRequester = listing.requesterId === user?.id;

  const handleApprove = () => {
    Alert.alert(
      "Approve Exchange",
      `Approve ${listing.requesterName}'s request? The ticket name will transfer to ${listing.requesterName} immediately.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: async () => {
            await approveExchange(listing.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert(
              "Exchange Complete!",
              `Ticket has been successfully transferred to ${listing.requesterName}. The PNR remains the same.`,
              [{ text: "OK", onPress: () => router.back() }]
            );
          },
        },
      ]
    );
  };

  const handleReject = () => {
    Alert.alert(
      "Reject Request",
      "This will cancel the requester's request and make the seat available again.",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            await requestExchange(listing.id, "", "", "");
            cancelExchangeListing(listing.id);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.back();
          },
        },
      ]
    );
  };

  const handleRequest = async () => {
    if (!user) return;
    Alert.alert(
      "Request Seat",
      `Request this seat from ${listing.sellerName} for ₹${listing.totalBuyerPrice.toLocaleString("en-IN")}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send Request",
          onPress: async () => {
            await requestExchange(listing.id, user.id, user.name, user.phone);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert(
              "Request Sent!",
              "The seller has been notified and will review your request.",
              [{ text: "OK", onPress: () => router.back() }]
            );
          },
        },
      ]
    );
  };

  const statusConfig: Record<string, { label: string; bg: string; text: string }> = {
    AVAILABLE: { label: "Available", bg: "#DCFCE7", text: Colors.success },
    REQUESTED: { label: "Pending Approval", bg: "#FEF9C3", text: Colors.warning },
    COMPLETED: { label: "Exchanged", bg: "#EFF6FF", text: Colors.info },
    CANCELLED: { label: "Cancelled", bg: "#FEE2E2", text: Colors.error },
  };
  const sc = statusConfig[listing.status];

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
        <Text style={styles.headerTitle}>Exchange Details</Text>
        <View style={[styles.statusBadge, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
          <Text style={styles.statusText}>{sc.label}</Text>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.mainCard}>
          <Text style={styles.cardTitle}>{listing.trainName}</Text>
          <Text style={styles.trainNumber}>{listing.trainNumber}</Text>

          <View style={styles.routeRow}>
            <View style={styles.stationBlock}>
              <Text style={styles.time}>{listing.departure}</Text>
              <Text style={styles.code}>{listing.fromCode}</Text>
              <Text style={styles.city}>{listing.from}</Text>
            </View>
            <View style={styles.routeMiddle}>
              <View style={styles.routeLine}>
                <View style={styles.routeDot} />
                <View style={styles.routeTrack} />
                <Ionicons name="train" size={18} color={Colors.accent} />
                <View style={styles.routeTrack} />
                <View style={[styles.routeDot, { backgroundColor: Colors.error }]} />
              </View>
            </View>
            <View style={[styles.stationBlock, { alignItems: "flex-end" }]}>
              <Text style={styles.time}>{listing.arrival}</Text>
              <Text style={styles.code}>{listing.toCode}</Text>
              <Text style={styles.city}>{listing.to}</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            {[
              { icon: "calendar-outline", label: new Date(listing.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) },
              { icon: "bookmark-outline", label: listing.className },
              { icon: "grid-outline", label: listing.seatNumber },
            ].map((m) => (
              <View key={m.label} style={styles.metaItem}>
                <Ionicons name={m.icon as any} size={14} color={Colors.textSecondary} />
                <Text style={styles.metaText}>{m.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pricing Breakdown</Text>
          <View style={styles.priceCard}>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Seller's price</Text>
              <Text style={styles.priceValue}>₹{listing.sellerPrice.toLocaleString("en-IN")}</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>GST (18%)</Text>
              <Text style={styles.priceValue}>₹{listing.gst.toLocaleString("en-IN")}</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Platform fee</Text>
              <Text style={styles.priceValue}>₹{listing.platformFee}</Text>
            </View>
            <View style={styles.priceDivider} />
            <View style={styles.priceRow}>
              <Text style={styles.priceTotalLabel}>Total Buyer Pays</Text>
              <Text style={styles.priceTotalValue}>₹{listing.totalBuyerPrice.toLocaleString("en-IN")}</Text>
            </View>
            <Text style={styles.originalPriceNote}>
              Original ticket price: ₹{listing.originalPrice.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Parties</Text>
          <View style={styles.partiesCard}>
            <View style={styles.partyRow}>
              <View style={styles.partyAvatar}>
                <Ionicons name="person" size={18} color={Colors.primary} />
              </View>
              <View style={styles.partyInfo}>
                <Text style={styles.partyRole}>Seller (Current Holder)</Text>
                <Text style={styles.partyName}>{listing.sellerName}</Text>
                <Text style={styles.partyPhone}>+91 {listing.sellerPhone}</Text>
              </View>
              <View style={[styles.partyBadge, { backgroundColor: "#EFF6FF" }]}>
                <Text style={[styles.partyBadgeText, { color: Colors.primary }]}>Seller</Text>
              </View>
            </View>

            {listing.requesterName ? (
              <>
                <View style={styles.partyDivider} />
                <View style={styles.partyRow}>
                  <View style={[styles.partyAvatar, { backgroundColor: "#FFF4EE" }]}>
                    <Ionicons name="person-add" size={18} color={Colors.accent} />
                  </View>
                  <View style={styles.partyInfo}>
                    <Text style={styles.partyRole}>Buyer (Requester)</Text>
                    <Text style={styles.partyName}>{listing.requesterName}</Text>
                    <Text style={styles.partyPhone}>+91 {listing.requesterPhone}</Text>
                  </View>
                  <View style={[styles.partyBadge, { backgroundColor: "#FFF4EE" }]}>
                    <Text style={[styles.partyBadgeText, { color: Colors.accent }]}>Buyer</Text>
                  </View>
                </View>
              </>
            ) : null}
          </View>
        </View>

        {listing.status === "COMPLETED" && (
          <View style={styles.completedNote}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
            <Text style={styles.completedText}>
              Exchange completed on {listing.completedAt ? new Date(listing.completedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : ""}. The ticket is now in {listing.requesterName}'s name.
            </Text>
          </View>
        )}

        <View style={styles.infoNote}>
          <Ionicons name="shield-checkmark" size={16} color={Colors.info} />
          <Text style={styles.infoNoteText}>
            Name transfer happens automatically upon approval. PNR ({listing.pnr}) stays the same. Both parties are verified via mobile OTP.
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {isOwner && listing.status === "REQUESTED" && (
        <View style={[styles.actionBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Pressable style={styles.rejectBtn} onPress={handleReject}>
            <Ionicons name="close" size={18} color={Colors.error} />
            <Text style={styles.rejectBtnText}>Reject</Text>
          </Pressable>
          <Pressable style={styles.approveBtn} onPress={handleApprove}>
            <Ionicons name="checkmark" size={18} color="#FFF" />
            <Text style={styles.approveBtnText}>Approve Exchange</Text>
          </Pressable>
        </View>
      )}

      {!isOwner && !isRequester && listing.status === "AVAILABLE" && (
        <View style={[styles.actionBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.buyerPriceInfo}>
            <Text style={styles.buyerPriceLabel}>You pay</Text>
            <Text style={styles.buyerPrice}>₹{listing.totalBuyerPrice.toLocaleString("en-IN")}</Text>
          </View>
          <Pressable style={styles.approveBtn} onPress={handleRequest}>
            <Text style={styles.approveBtnText}>Request This Seat</Text>
          </Pressable>
        </View>
      )}

      {isRequester && listing.status === "REQUESTED" && (
        <View style={[styles.pendingBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Ionicons name="time-outline" size={18} color={Colors.warning} />
          <Text style={styles.pendingText}>Waiting for seller approval...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
  backBtn: { width: 36, height: 36, justifyContent: "center" },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFF" },
  statusBadge: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  statusText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  mainCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 14,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  trainNumber: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginTop: -10 },
  routeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  stationBlock: { flex: 1 },
  time: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  code: { fontSize: 14, fontFamily: "Inter_700Bold", color: Colors.accent },
  city: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  routeMiddle: { flex: 1, alignItems: "center" },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 4, width: "100%" },
  routeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.accent },
  routeTrack: { flex: 1, height: 1.5, backgroundColor: Colors.border },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  metaText: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: Colors.text },
  priceCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  priceRow: { flexDirection: "row", justifyContent: "space-between" },
  priceLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  priceValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.text },
  priceDivider: { height: 1, backgroundColor: Colors.borderLight },
  priceTotalLabel: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  priceTotalValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.accent },
  originalPriceNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textMuted, fontStyle: "italic" },
  partiesCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  partyRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  partyAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  partyInfo: { flex: 1 },
  partyRole: { fontSize: 11, fontFamily: "Inter_500Medium", color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  partyName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  partyPhone: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  partyBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  partyBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  partyDivider: { height: 1, backgroundColor: Colors.borderLight },
  completedNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#DCFCE7",
    padding: 14,
    borderRadius: 12,
  },
  completedText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.success, lineHeight: 20 },
  infoNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#EFF6FF",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  infoNoteText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.info, lineHeight: 18 },
  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.surface,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  rejectBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1.5,
    borderColor: Colors.error,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  rejectBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.error },
  approveBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.success,
    borderRadius: 12,
    paddingVertical: 14,
  },
  approveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  buyerPriceInfo: { flex: 1, gap: 2 },
  buyerPriceLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  buyerPrice: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  pendingBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#FEF9C3",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  pendingText: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.warning },
  errorState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errorTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: Colors.text },
  backLink: { fontSize: 15, fontFamily: "Inter_500Medium", color: Colors.primary },
});
