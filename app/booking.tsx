import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { GST_RATE, PLATFORM_FEE } from "@/constants/trainData";
import { useAuth } from "@/context/AuthContext";
import { useData, Passenger } from "@/context/DataContext";
import * as Haptics from "expo-haptics";

type Gender = "M" | "F" | "O";

const GENDER_OPTIONS: { label: string; value: Gender }[] = [
  { label: "Male", value: "M" },
  { label: "Female", value: "F" },
  { label: "Other", value: "O" },
];

export default function BookingScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ trainData?: string; trainId?: string; classCode: string; date: string }>();
  const { user } = useAuth();
  const { bookTicket } = useData();

  const train = params.trainData ? JSON.parse(params.trainData) : null;
  const selectedClass = train?.classes.find((c: any) => c.code === params.classCode);

  const [passengers, setPassengers] = useState<Passenger[]>([
    { name: user?.name || "", age: "", gender: "M" },
  ]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"form" | "review">("form");

  if (!train || !selectedClass) {
    return (
      <View style={styles.errorState}>
        <Text style={styles.errorText}>Train not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const basePrice = selectedClass.price * passengers.length;
  const gst = Math.round(basePrice * GST_RATE);
  const total = basePrice + gst + PLATFORM_FEE;

  const updatePassenger = (index: number, field: keyof Passenger, value: string) => {
    setPassengers((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const addPassenger = () => {
    if (passengers.length >= 6) return;
    setPassengers((prev) => [...prev, { name: "", age: "", gender: "M" }]);
  };

  const removePassenger = (index: number) => {
    if (passengers.length <= 1) return;
    setPassengers((prev) => prev.filter((_, i) => i !== index));
  };

  const isValid = passengers.every(
    (p) => p.name.trim().length >= 2 && p.age.trim() && parseInt(p.age) > 0 && parseInt(p.age) <= 120
  );

  const handleConfirm = async () => {
    if (!user) {
      Alert.alert("Login Required", "Please login to book tickets");
      return;
    }
    setLoading(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const ticket = await bookTicket({
        train,
        selectedClass,
        date: params.date || new Date().toISOString().split("T")[0],
        passengers,
        userId: user.id,
        userPhone: user.phone,
      });
      if (!ticket || (Array.isArray(ticket) && ticket.length === 0)) throw new Error("No ticket returned");
      const ticketId = Array.isArray(ticket) ? ticket[0].id : ticket.id;
      router.replace({ pathname: "/ticket-detail", params: { ticketId, isNew: "true" } } as any);
    } catch (e) {
      Alert.alert("Error", "Booking failed. Please try again.");
      setLoading(false);
    }
  };

  const displayDate = params.date
    ? new Date(params.date).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0D47A1", "#1565C0", "#42A5F5"]}
        style={[styles.header, { paddingTop: insets.top + 16 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Pressable style={styles.backBtn} onPress={() => (step === "review" ? setStep("form") : router.back())}>
          <Ionicons name="arrow-back" size={22} color="#FFF" />
        </Pressable>
        <Text style={styles.headerTitle}>
          {step === "form" ? "Passenger Details" : "Review Booking"}
        </Text>
        <View style={styles.trainInfo}>
          <Text style={styles.trainName}>{train.name}</Text>
          <Text style={styles.routeText}>
            {train.fromCode} → {train.toCode} · {displayDate}
          </Text>
          <Text style={styles.classText}>{selectedClass.name} · ₹{selectedClass.price}/pax</Text>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === "form" ? (
          <>
            {passengers.map((p, i) => (
              <View key={i} style={styles.passengerCard}>
                <View style={styles.passengerCardHeader}>
                  <View style={styles.passengerNum}>
                    <Text style={styles.passengerNumText}>{i + 1}</Text>
                  </View>
                  <Text style={styles.passengerLabel}>
                    Passenger {i + 1}{i === 0 ? " (Primary)" : ""}
                  </Text>
                  {i > 0 && (
                    <Pressable onPress={() => removePassenger(i)} style={styles.removeBtn}>
                      <Ionicons name="close-circle" size={22} color={Colors.error} />
                    </Pressable>
                  )}
                </View>

                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Full Name</Text>
                  <View style={styles.inputRow}>
                    <Ionicons name="person-outline" size={16} color={Colors.textSecondary} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="As per ID proof"
                      placeholderTextColor={Colors.textMuted}
                      value={p.name}
                      onChangeText={(v) => updatePassenger(i, "name", v)}
                      autoCapitalize="words"
                    />
                  </View>
                </View>

                <View style={styles.formRow}>
                  <View style={[styles.formField, { flex: 1 }]}>
                    <Text style={styles.fieldLabel}>Age</Text>
                    <View style={styles.inputRow}>
                      <TextInput
                        style={styles.textInput}
                        placeholder="Years"
                        placeholderTextColor={Colors.textMuted}
                        value={p.age}
                        onChangeText={(v) => updatePassenger(i, "age", v.replace(/\D/g, ""))}
                        keyboardType="number-pad"
                        maxLength={3}
                      />
                    </View>
                  </View>
                  <View style={[styles.formField, { flex: 2 }]}>
                    <Text style={styles.fieldLabel}>Gender</Text>
                    <View style={styles.genderRow}>
                      {GENDER_OPTIONS.map((g) => (
                        <Pressable
                          key={g.value}
                          style={[
                            styles.genderChip,
                            p.gender === g.value && styles.genderChipActive,
                          ]}
                          onPress={() => updatePassenger(i, "gender", g.value)}
                        >
                          <Text style={[
                            styles.genderText,
                            p.gender === g.value && styles.genderTextActive,
                          ]}>
                            {g.label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                </View>
              </View>
            ))}

            {passengers.length < 6 && (
              <Pressable style={styles.addPassengerBtn} onPress={addPassenger}>
                <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
                <Text style={styles.addPassengerText}>Add Passenger</Text>
              </Pressable>
            )}
          </>
        ) : (
          <View style={styles.reviewSection}>
            <View style={styles.reviewCard}>
              <Text style={styles.reviewCardTitle}>Booking Summary</Text>

              <View style={styles.reviewTrainRow}>
                <Ionicons name="train" size={18} color={Colors.primary} />
                <View>
                  <Text style={styles.reviewTrainName}>{train.name} ({train.number})</Text>
                  <Text style={styles.reviewTrainRoute}>
                    {train.from} → {train.to}
                  </Text>
                  <Text style={styles.reviewTrainDate}>{displayDate} · {selectedClass.name}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text style={styles.reviewSectionLabel}>Passengers</Text>
              {passengers.map((p, i) => (
                <View key={i} style={styles.reviewPassenger}>
                  <Ionicons name="person" size={14} color={Colors.textSecondary} />
                  <Text style={styles.reviewPassengerText}>
                    {p.name} · {p.age}yrs · {p.gender === "M" ? "Male" : p.gender === "F" ? "Female" : "Other"}
                  </Text>
                </View>
              ))}

              <View style={styles.divider} />

              <Text style={styles.reviewSectionLabel}>Fare Breakdown</Text>
              <View style={styles.fareRow}>
                <Text style={styles.fareLabel}>Base Fare ({passengers.length} pax)</Text>
                <Text style={styles.fareValue}>₹{basePrice.toLocaleString("en-IN")}</Text>
              </View>
              <View style={styles.fareRow}>
                <Text style={styles.fareLabel}>GST (5%)</Text>
                <Text style={styles.fareValue}>₹{gst.toLocaleString("en-IN")}</Text>
              </View>
              <View style={styles.fareRow}>
                <Text style={styles.fareLabel}>Platform Fee</Text>
                <Text style={styles.fareValue}>₹{PLATFORM_FEE}</Text>
              </View>
              <View style={[styles.fareRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalValue}>₹{total.toLocaleString("en-IN")}</Text>
              </View>
            </View>

            <View style={styles.secureNote}>
              <Ionicons name="shield-checkmark" size={16} color={Colors.success} />
              <Text style={styles.secureText}>
                Secure booking · PNR generated instantly · Refund as per railway policy
              </Text>
            </View>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.pricePreview}>
          <Text style={styles.priceLabel}>Total</Text>
          <Text style={styles.priceValue}>₹{total.toLocaleString("en-IN")}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            !isValid && styles.actionBtnDisabled,
            pressed && isValid && { opacity: 0.88, transform: [{ scale: 0.98 }] },
          ]}
          onPress={() => {
            if (step === "form") {
              if (!isValid) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setStep("review");
            } else {
              handleConfirm();
            }
          }}
          disabled={!isValid || loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text style={styles.actionBtnText}>
              {step === "form" ? "Review Booking" : "Confirm & Pay"}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  backBtn: { width: 36, height: 36, justifyContent: "center" },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFF" },
  trainInfo: { gap: 3 },
  trainName: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  routeText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  classText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.7)" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  passengerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  passengerCardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  passengerNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  passengerNumText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#FFF" },
  passengerLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  removeBtn: { padding: 2 },
  formField: { gap: 6 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: Colors.surfaceAlt,
  },
  textInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", color: Colors.text },
  formRow: { flexDirection: "row", gap: 10 },
  genderRow: { flexDirection: "row", gap: 6 },
  genderChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    backgroundColor: Colors.surface,
  },
  genderChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  genderText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  genderTextActive: { color: "#FFF" },
  addPassengerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 12,
    borderStyle: "dashed",
    padding: 14,
  },
  addPassengerText: { fontSize: 15, fontFamily: "Inter_500Medium", color: Colors.primary },
  reviewSection: { gap: 14 },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    gap: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  reviewCardTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  reviewTrainRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  reviewTrainName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  reviewTrainRoute: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  reviewTrainDate: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  divider: { height: 1, backgroundColor: Colors.borderLight },
  reviewSectionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  reviewPassenger: { flexDirection: "row", alignItems: "center", gap: 8 },
  reviewPassengerText: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.text },
  fareRow: { flexDirection: "row", justifyContent: "space-between" },
  fareLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  fareValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.text },
  totalRow: { paddingTop: 8, borderTopWidth: 1, borderTopColor: Colors.borderLight, marginTop: 4 },
  totalLabel: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  totalValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.primary },
  secureNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#DCFCE7",
    padding: 12,
    borderRadius: 10,
  },
  secureText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.success, lineHeight: 18 },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: Colors.surface,
    padding: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
  pricePreview: { flex: 1, gap: 2 },
  priceLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  priceValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  actionBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    minWidth: 140,
    alignItems: "center",
  },
  actionBtnDisabled: { backgroundColor: Colors.border },
  actionBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  errorState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errorText: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: Colors.text },
  backLink: { fontSize: 15, fontFamily: "Inter_500Medium", color: Colors.primary },
});
