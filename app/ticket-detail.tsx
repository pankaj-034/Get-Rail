import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import * as Haptics from "expo-haptics";
import { EXCHANGE_GST_RATE, EXCHANGE_PLATFORM_FEE } from "@/constants/trainData";

export default function TicketDetailScreen() {
  const insets = useSafeAreaInsets();
  const { ticketId, isNew } = useLocalSearchParams<{ ticketId: string; isNew?: string }>();
  const { user } = useAuth();
  const { tickets, cancelTicket, listForExchange } = useData();

  const ticket = tickets.find((t) => t.id === ticketId);

  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [sellerPriceInput, setSellerPriceInput] = useState("");
  const [listLoading, setListLoading] = useState(false);

  if (!ticket) {
    return (
      <View style={styles.errorState}>
        <Ionicons name="ticket-outline" size={48} color={Colors.border} />
        <Text style={styles.errorTitle}>Ticket not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const statusColors: Record<string, { bg: string; text: string; gradient: string[] }> = {
    CONFIRMED: { bg: "#DCFCE7", text: Colors.success, gradient: [Colors.success, "#22C55E"] },
    WAITLISTED: { bg: "#FEF9C3", text: Colors.warning, gradient: [Colors.warning, "#F59E0B"] },
    CANCELLED: { bg: "#FEE2E2", text: Colors.error, gradient: [Colors.error, "#F87171"] },
  };
  const sc = statusColors[ticket.status];

  const previewPrice = sellerPriceInput
    ? parseInt(sellerPriceInput) + Math.round(parseInt(sellerPriceInput) * EXCHANGE_GST_RATE) + EXCHANGE_PLATFORM_FEE
    : 0;

  const handleCancel = () => {
    Alert.alert(
      "Cancel Ticket",
      "This action cannot be undone. Refunds are subject to railway cancellation policy.",
      [
        { text: "Keep Ticket", style: "cancel" },
        {
          text: "Cancel Ticket",
          style: "destructive",
          onPress: () => {
            cancelTicket(ticket.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            router.back();
          },
        },
      ]
    );
  };

  const handleListForExchange = async () => {
    const price = parseInt(sellerPriceInput);
    if (!price || price < 100) {
      Alert.alert("Invalid Price", "Enter a minimum seller price of ₹100");
      return;
    }
    if (price > ticket.totalPrice) {
      Alert.alert("Price Too High", "Seller price cannot exceed the original ticket price");
      return;
    }
    setListLoading(true);
    await listForExchange({
      ticketId: ticket.id,
      pnr: ticket.pnr,
      sellerId: user?.id || "",
      sellerName: user?.name || "User",
      sellerPhone: user?.phone || "Phone",
      trainNumber: ticket.trainNumber,
      trainName: ticket.trainName,
      from: ticket.from,
      fromCode: ticket.fromCode,
      to: ticket.to,
      toCode: ticket.toCode,
      date: ticket.date,
      departure: ticket.departure,
      arrival: ticket.arrival,
      classCode: ticket.classCode,
      className: ticket.className,
      seatNumber: ticket.seatNumber,
      originalPrice: ticket.totalPrice,
      sellerPrice: price,
      passengerName: ticket.passengerName,
    });
    setListLoading(false);
    setShowExchangeModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "Listed Successfully",
      "Your seat has been listed for exchange. Other users can now request it.",
      [{ text: "View Exchange", onPress: () => router.push("/(tabs)/emergency") }, { text: "OK" }]
    );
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
        <Text style={styles.headerTitle}>
          {isNew === "true" ? "Booking Confirmed!" : "Ticket Details"}
        </Text>
        {isNew === "true" && (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
            <Text style={styles.successText}>Your ticket is booked. Check My Tickets anytime.</Text>
          </View>
        )}
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.ticketBigCard}>
          <View style={styles.pnrSection}>
            <View>
              <Text style={styles.pnrLabel}>PNR Number</Text>
              <Text style={styles.pnrValue}>{ticket.pnr}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
              <View style={[styles.statusDot, { backgroundColor: sc.text }]} />
              <Text style={[styles.statusText, { color: sc.text }]}>{ticket.status}</Text>
            </View>
          </View>

          <View style={styles.routeSection}>
            <View style={styles.routeStation}>
              <Text style={styles.routeTime}>{ticket.departure}</Text>
              <Text style={styles.routeCode}>{ticket.fromCode}</Text>
              <Text style={styles.routeCity}>{ticket.from}</Text>
            </View>
            <View style={styles.routeMiddle}>
              <Ionicons name="train" size={22} color={Colors.primary} />
              <View style={styles.routeTrack} />
              <Text style={styles.routeTrainName}>{ticket.trainNumber}</Text>
            </View>
            <View style={[styles.routeStation, { alignItems: "flex-end" }]}>
              <Text style={styles.routeTime}>{ticket.arrival}</Text>
              <Text style={styles.routeCode}>{ticket.toCode}</Text>
              <Text style={styles.routeCity}>{ticket.to}</Text>
            </View>
          </View>

          <View style={styles.ticketDivider}>
            <View style={styles.notch} />
            <View style={styles.dashes} />
            <View style={[styles.notch, styles.notchRight]} />
          </View>

          <View style={styles.detailsGrid}>
            {[
              { label: "Date", value: new Date(ticket.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }), icon: "calendar-outline" },
              { label: "Class", value: ticket.className, icon: "bookmark-outline" },
              { label: "Seat", value: ticket.seatNumber, icon: "grid-outline" },
              { label: "Train", value: ticket.trainName, icon: "train-outline" },
            ].map((item) => (
              <View key={item.label} style={styles.detailItem}>
                <Ionicons name={item.icon as any} size={14} color={Colors.textSecondary} />
                <View>
                  <Text style={styles.detailLabel}>{item.label}</Text>
                  <Text style={styles.detailValue}>{item.value}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Passengers</Text>
          {ticket.passengers.map((p, i) => (
            <View key={i} style={styles.passengerRow}>
              <View style={styles.passengerAvatar}>
                <Text style={styles.passengerAvatarText}>
                  {p.name[0]?.toUpperCase() || "?"}
                </Text>
              </View>
              <View>
                <Text style={styles.passengerName}>{p.name}</Text>
                <Text style={styles.passengerMeta}>
                  {p.age} years · {p.gender === "M" ? "Male" : p.gender === "F" ? "Female" : "Other"}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fare Details</Text>
          <View style={styles.fareCard}>
            {[
              { label: `Base Fare (${ticket.passengers.length} pax)`, value: ticket.basePrice },
              { label: "GST (5%)", value: ticket.gst },
              { label: "Platform Fee", value: ticket.platformFee },
            ].map((item) => (
              <View key={item.label} style={styles.fareRow}>
                <Text style={styles.fareLabel}>{item.label}</Text>
                <Text style={styles.fareValue}>₹{item.value.toLocaleString("en-IN")}</Text>
              </View>
            ))}
            <View style={styles.fareDivider} />
            <View style={styles.fareRow}>
              <Text style={styles.fareTotalLabel}>Total Paid</Text>
              <Text style={styles.fareTotalValue}>₹{ticket.totalPrice.toLocaleString("en-IN")}</Text>
            </View>
          </View>
        </View>

        {ticket.status === "CONFIRMED" && (
          <View style={styles.actionsSection}>
            <Pressable
              style={styles.exchangeBtn}
              onPress={() => {
                setSellerPriceInput("");
                setShowExchangeModal(true);
              }}
            >
              <Ionicons name="swap-horizontal" size={18} color={Colors.accent} />
              <Text style={styles.exchangeBtnText}>List for Seat Exchange</Text>
            </Pressable>

            <Pressable style={styles.cancelBtn} onPress={handleCancel}>
              <Ionicons name="close-circle-outline" size={18} color={Colors.error} />
              <Text style={styles.cancelBtnText}>Cancel Ticket</Text>
            </Pressable>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal
        visible={showExchangeModal}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setShowExchangeModal(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: 28 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>List for Exchange</Text>
            <Pressable onPress={() => setShowExchangeModal(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.modalContent}>
              <View style={styles.ticketSummaryBox}>
                <Text style={styles.ticketSummaryTrain}>{ticket.trainName}</Text>
                <Text style={styles.ticketSummaryRoute}>
                  {ticket.fromCode} → {ticket.toCode} · {ticket.className} · {ticket.seatNumber}
                </Text>
                <Text style={styles.ticketSummaryDate}>
                  {new Date(ticket.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                </Text>
              </View>

              <View style={styles.priceInputSection}>
                <Text style={styles.priceInputLabel}>
                  Set your selling price
                </Text>
                <Text style={styles.priceInputHint}>
                  Original ticket price: ₹{ticket.totalPrice.toLocaleString("en-IN")}
                </Text>
                <View style={styles.priceInputRow}>
                  <Text style={styles.currencySign}>₹</Text>
                  <TextInput
                    style={styles.priceInput}
                    placeholder="Enter amount"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="number-pad"
                    value={sellerPriceInput}
                    onChangeText={(v) => setSellerPriceInput(v.replace(/\D/g, ""))}
                  />
                </View>
              </View>

              {sellerPriceInput ? (
                <View style={styles.priceBreakdownCard}>
                  <Text style={styles.breakdownTitle}>Buyer will pay</Text>
                  {[
                    { label: "Your price (seller)", value: parseInt(sellerPriceInput) },
                    { label: `GST (18%)`, value: Math.round(parseInt(sellerPriceInput) * EXCHANGE_GST_RATE) },
                    { label: "Platform fee", value: EXCHANGE_PLATFORM_FEE },
                  ].map((item) => (
                    <View key={item.label} style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>{item.label}</Text>
                      <Text style={styles.breakdownValue}>₹{item.value.toLocaleString("en-IN")}</Text>
                    </View>
                  ))}
                  <View style={styles.breakdownDivider} />
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownTotal}>Buyer Total</Text>
                    <Text style={styles.breakdownTotalValue}>₹{previewPrice.toLocaleString("en-IN")}</Text>
                  </View>
                  <Text style={styles.sellerNote}>
                    You receive ₹{parseInt(sellerPriceInput).toLocaleString("en-IN")} after the buyer confirms
                  </Text>
                </View>
              ) : null}

              <View style={styles.exchangeNotice}>
                <Ionicons name="information-circle" size={16} color={Colors.info} />
                <Text style={styles.exchangeNoticeText}>
                  When a buyer requests and you approve, the ticket name will transfer to their name automatically. The PNR remains the same.
                </Text>
              </View>

              <Pressable
                style={[
                  styles.listNowBtn,
                  (!sellerPriceInput || parseInt(sellerPriceInput) < 100) && styles.listNowBtnDisabled,
                ]}
                onPress={handleListForExchange}
                disabled={!sellerPriceInput || parseInt(sellerPriceInput) < 100 || listLoading}
              >
                {listLoading ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#FFF" />
                    <Text style={styles.listNowBtnText}>List for Exchange</Text>
                  </>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  backBtn: { width: 36, height: 36, justifyContent: "center" },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFF" },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 10,
    padding: 10,
  },
  successText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#FFF" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  ticketBigCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "rgba(21,101,192,0.18)",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  pnrSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: 18,
    paddingBottom: 14,
  },
  pnrLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  pnrValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text, letterSpacing: 1 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  routeSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingBottom: 16,
    gap: 8,
  },
  routeStation: { flex: 1 },
  routeTime: { fontSize: 26, fontFamily: "Inter_700Bold", color: Colors.text },
  routeCode: { fontSize: 14, fontFamily: "Inter_700Bold", color: Colors.primary },
  routeCity: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginTop: 2 },
  routeMiddle: { flex: 1, alignItems: "center", gap: 4 },
  routeTrack: { width: "100%", height: 1.5, backgroundColor: Colors.border, marginVertical: 4 },
  routeTrainName: { fontSize: 11, fontFamily: "Inter_500Medium", color: Colors.textSecondary, textAlign: "center" },
  ticketDivider: { flexDirection: "row", alignItems: "center", overflow: "hidden" },
  notch: { width: 18, height: 18, borderRadius: 9, backgroundColor: Colors.background, marginLeft: -9, zIndex: 1 },
  notchRight: { marginLeft: 0, marginRight: -9 },
  dashes: { flex: 1, height: 1.5, backgroundColor: Colors.borderLight },
  detailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 16,
    gap: 14,
    backgroundColor: Colors.surfaceAlt,
  },
  detailItem: { width: "45%", flexDirection: "row", alignItems: "flex-start", gap: 8 },
  detailLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textMuted },
  detailValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.text },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: Colors.text },
  passengerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  passengerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  passengerAvatarText: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.primary },
  passengerName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  passengerMeta: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  fareCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  fareRow: { flexDirection: "row", justifyContent: "space-between" },
  fareLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  fareValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.text },
  fareDivider: { height: 1, backgroundColor: Colors.borderLight },
  fareTotalLabel: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.text },
  fareTotalValue: { fontSize: 17, fontFamily: "Inter_700Bold", color: Colors.primary },
  actionsSection: { gap: 10 },
  exchangeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFF4EE",
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: Colors.accent,
  },
  exchangeBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.accent },
  cancelBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FEE2E2",
    borderRadius: 14,
    paddingVertical: 14,
  },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.error },
  errorState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errorTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: Colors.text },
  backLink: { fontSize: 15, fontFamily: "Inter_500Medium", color: Colors.primary },
  modalContainer: { flex: 1, backgroundColor: Colors.background, padding: 24 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  modalContent: { gap: 16 },
  ticketSummaryBox: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    padding: 14,
    gap: 3,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  ticketSummaryTrain: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  ticketSummaryRoute: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.primary },
  ticketSummaryDate: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  priceInputSection: { gap: 8 },
  priceInputLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: Colors.text },
  priceInputHint: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  priceInputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: Colors.primary,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.surface,
    gap: 8,
  },
  currencySign: { fontSize: 24, fontFamily: "Inter_700Bold", color: Colors.primary },
  priceInput: { flex: 1, fontSize: 24, fontFamily: "Inter_700Bold", color: Colors.text },
  priceBreakdownCard: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  breakdownTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, marginBottom: 2 },
  breakdownRow: { flexDirection: "row", justifyContent: "space-between" },
  breakdownLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  breakdownValue: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.text },
  breakdownDivider: { height: 1, backgroundColor: Colors.borderLight },
  breakdownTotal: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.text },
  breakdownTotalValue: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.accent },
  sellerNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.success, fontStyle: "italic" },
  exchangeNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#EFF6FF",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  exchangeNoticeText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.info, lineHeight: 18 },
  listNowBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 16,
  },
  listNowBtnDisabled: { backgroundColor: Colors.border },
  listNowBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFF" },
});
