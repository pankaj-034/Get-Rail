import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Modal,
  FlatList,
  Platform,
  Animated,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { STATIONS } from "@/constants/trainData";
import { useData } from "@/context/DataContext";
import * as Haptics from "expo-haptics";

const CLASSES = [
  { code: "ALL", name: "All Classes" },
  { code: "1A", name: "First AC (1A)" },
  { code: "2A", name: "Second AC (2A)" },
  { code: "3A", name: "Third AC (3A)" },
  { code: "SL", name: "Sleeper (SL)" },
  { code: "CC", name: "Chair Car (CC)" },
  { code: "EC", name: "Exec Chair (EC)" },
];

interface Station {
  name: string;
  code: string;
  city: string;
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [from, setFrom] = useState<Station | null>(null);
  const [to, setTo] = useState<Station | null>(null);
  const [date, setDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split("T")[0];
  });
  const [selectedClass, setSelectedClass] = useState("ALL");
  const [stationModal, setStationModal] = useState<"from" | "to" | null>(null);
  const [stationSearch, setStationSearch] = useState("");
  const { addRecentSearch } = useData();

  // Swap animation
  const swapRotate = useRef(new Animated.Value(0)).current;

  const filteredStations = STATIONS.filter(
    (s) =>
      s.name.toLowerCase().includes(stationSearch.toLowerCase()) ||
      s.code.toLowerCase().includes(stationSearch.toLowerCase()) ||
      s.city.toLowerCase().includes(stationSearch.toLowerCase())
  );

  const swapStations = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(swapRotate, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(swapRotate, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]).start();
    const temp = from;
    setFrom(to);
    setTo(temp);
  };

  const handleSearch = () => {
    if (!from || !to) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    addRecentSearch({
      from: from.name,
      fromCode: from.code,
      to: to.name,
      toCode: to.code,
      timestamp: Date.now()
    });

    router.push({
      pathname: "/train-results",
      params: {
        from: from.name,
        fromCode: from.code,
        to: to.name,
        toCode: to.code,
        date,
        classCode: selectedClass,
      },
    });
  };

  const dateOptions = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      value: d.toISOString().split("T")[0],
    };
  });

  const swapRotateDeg = swapRotate.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });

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
            <Text style={styles.headerTitle}>Find Trains</Text>
            <Text style={styles.headerSubtitle}>Search across all routes</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="search" size={22} color="rgba(255,255,255,0.8)" />
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          {/* Station Row */}
          <View style={styles.stationRow}>
            <Pressable
              style={styles.stationInput}
              onPress={() => { setStationSearch(""); setStationModal("from"); }}
            >
              <View style={styles.stationDotFrom} />
              <View style={styles.stationInfo}>
                <Text style={styles.stationLabel}>FROM</Text>
                {from ? (
                  <>
                    <Text style={styles.stationCode}>{from.code}</Text>
                    <Text style={styles.stationName} numberOfLines={1}>{from.name}</Text>
                  </>
                ) : (
                  <Text style={styles.stationPlaceholder}>Select departure</Text>
                )}
              </View>
            </Pressable>

            <Pressable style={styles.swapBtn} onPress={swapStations}>
              <Animated.View style={{ transform: [{ rotate: swapRotateDeg }] }}>
                <Ionicons name="swap-vertical" size={20} color={Colors.primary} />
              </Animated.View>
            </Pressable>

            <Pressable
              style={[styles.stationInput, styles.stationInputRight]}
              onPress={() => { setStationSearch(""); setStationModal("to"); }}
            >
              <View style={styles.stationDotTo} />
              <View style={styles.stationInfo}>
                <Text style={styles.stationLabel}>TO</Text>
                {to ? (
                  <>
                    <Text style={styles.stationCode}>{to.code}</Text>
                    <Text style={styles.stationName} numberOfLines={1}>{to.name}</Text>
                  </>
                ) : (
                  <Text style={styles.stationPlaceholder}>Select arrival</Text>
                )}
              </View>
            </Pressable>
          </View>

          {/* Journey Line Indicator */}
          <View style={styles.journeyLine}>
            <View style={styles.journeyDotFrom} />
            <View style={styles.journeyTrack} />
            <Ionicons name="train" size={14} color={Colors.primary} />
            <View style={styles.journeyTrack} />
            <View style={styles.journeyDotTo} />
          </View>

          <View style={styles.divider} />

          {/* Date */}
          <View style={styles.fieldGroup}>
            <View style={styles.fieldLabelRow}>
              <Ionicons name="calendar-outline" size={14} color={Colors.primary} />
              <Text style={styles.fieldLabel}>Date of Journey</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
              {dateOptions.map((opt) => (
                <Pressable
                  key={opt.value}
                  style={[styles.dateChip, date === opt.value && styles.dateChipActive]}
                  onPress={() => {
                    setDate(opt.value);
                    Haptics.selectionAsync();
                  }}
                >
                  <Text style={[styles.dateChipText, date === opt.value && styles.dateChipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <View style={styles.divider} />

          {/* Class */}
          <View style={styles.fieldGroup}>
            <View style={styles.fieldLabelRow}>
              <Ionicons name="bookmark-outline" size={14} color={Colors.primary} />
              <Text style={styles.fieldLabel}>Travel Class</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classScroll}>
              {CLASSES.map((cls) => (
                <Pressable
                  key={cls.code}
                  style={[styles.classChip, selectedClass === cls.code && styles.classChipActive]}
                  onPress={() => {
                    setSelectedClass(cls.code);
                    Haptics.selectionAsync();
                  }}
                >
                  <Text style={[styles.classChipText, selectedClass === cls.code && styles.classChipTextActive]}>
                    {cls.code === "ALL" ? "All Classes" : cls.code}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.searchBtn,
              (!from || !to) && styles.searchBtnDisabled,
              pressed && from && to && { opacity: 0.88, transform: [{ scale: 0.98 }] },
            ]}
            onPress={handleSearch}
            disabled={!from || !to}
          >
            <Ionicons name="search" size={20} color="#FFF" />
            <Text style={styles.searchBtnText}>Search Trains</Text>
          </Pressable>
        </View>

        <View style={{ height: Platform.OS === "web" ? 100 : 120 }} />
      </ScrollView>

      {/* Station Modal */}
      <Modal
        visible={stationModal !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setStationModal(null)}
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top + 16 }]}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>
                {stationModal === "from" ? "Select Departure" : "Select Arrival"}
              </Text>
              <Text style={styles.modalSubtitle}>Search by name, code or city</Text>
            </View>
            <Pressable style={styles.modalCloseBtn} onPress={() => setStationModal(null)}>
              <Ionicons name="close" size={20} color={Colors.text} />
            </Pressable>
          </View>
          <View style={styles.searchInput}>
            <Ionicons name="search" size={18} color={Colors.primary} />
            <TextInput
              style={styles.searchField}
              placeholder="Search station or city..."
              placeholderTextColor={Colors.textMuted}
              value={stationSearch}
              onChangeText={setStationSearch}
              autoFocus
            />
          </View>
          <FlatList
            data={filteredStations}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                style={styles.stationListItem}
                onPress={() => {
                  if (stationModal === "from") setFrom(item);
                  else setTo(item);
                  setStationModal(null);
                  Haptics.selectionAsync();
                }}
              >
                <View style={styles.stationListCode}>
                  <Text style={styles.stationListCodeText}>{item.code}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stationListName}>{item.name}</Text>
                  <Text style={styles.stationListCity}>{item.city}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </Pressable>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 28 },
  headerContent: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  headerTitle: { fontSize: 30, fontFamily: "Inter_700Bold", color: "#FFF" },
  headerSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)", marginTop: 2 },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: 20,
    gap: 16,
    shadowColor: "rgba(21,101,192,0.15)",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 6,
    marginTop: -24,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  stationRow: { flexDirection: "row", alignItems: "stretch" },
  stationInput: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: Colors.background,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  stationInputRight: {
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    borderLeftWidth: 0,
  },
  stationDotFrom: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    marginTop: 4,
    borderWidth: 2,
    borderColor: "#90CAF9",
  },
  stationDotTo: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.accentTeal,
    marginTop: 4,
    borderWidth: 2,
    borderColor: "#80DEEA",
  },
  stationInfo: { flex: 1, gap: 2 },
  stationLabel: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  stationCode: { fontSize: 24, fontFamily: "Inter_700Bold", color: Colors.text, lineHeight: 28 },
  stationName: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  stationPlaceholder: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textMuted, marginTop: 4 },
  swapBtn: {
    width: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: Colors.border,
    zIndex: 1,
  },
  journeyLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 4,
    marginTop: -4,
  },
  journeyDotFrom: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  journeyTrack: { flex: 1, height: 1.5, backgroundColor: Colors.border },
  journeyDotTo: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.accentTeal },
  divider: { height: 1, backgroundColor: Colors.borderLight },
  fieldGroup: { gap: 10 },
  fieldLabelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.text },
  dateScroll: {},
  dateChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginRight: 8,
    backgroundColor: Colors.surface,
  },
  dateChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dateChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  dateChipTextActive: { color: "#FFF" },
  classScroll: {},
  classChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginRight: 8,
    backgroundColor: Colors.surface,
  },
  classChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  classChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  classChipTextActive: { color: "#FFF" },
  searchBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 5,
  },
  searchBtnDisabled: { backgroundColor: Colors.border, shadowOpacity: 0, elevation: 0 },
  searchBtnText: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#FFF" },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  modalTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  modalSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginTop: 2 },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  searchInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  searchField: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular", color: Colors.text },
  stationListItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  stationListCode: {
    width: 54,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  stationListCodeText: { fontSize: 12, fontFamily: "Inter_700Bold", color: Colors.primary },
  stationListName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  stationListCity: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginTop: 1 },
  separator: { height: 1, backgroundColor: Colors.borderLight, marginLeft: 88 },
});
