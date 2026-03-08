import React, { useState } from "react";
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
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { STATIONS } from "@/constants/trainData";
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

  const filteredStations = STATIONS.filter(
    (s) =>
      s.name.toLowerCase().includes(stationSearch.toLowerCase()) ||
      s.code.toLowerCase().includes(stationSearch.toLowerCase()) ||
      s.city.toLowerCase().includes(stationSearch.toLowerCase())
  );

  const swapStations = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const temp = from;
    setFrom(to);
    setTo(temp);
  };

  const handleSearch = () => {
    if (!from || !to) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.headerTitle}>Find Trains</Text>
        <Text style={styles.headerSubtitle}>Search across all routes</Text>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.stationRow}>
            <Pressable
              style={styles.stationInput}
              onPress={() => { setStationSearch(""); setStationModal("from"); }}
            >
              <View style={styles.stationDot} />
              <View style={styles.stationInfo}>
                <Text style={styles.stationLabel}>From</Text>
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
              <Ionicons name="swap-vertical" size={20} color={Colors.primary} />
            </Pressable>

            <Pressable
              style={[styles.stationInput, styles.stationInputRight]}
              onPress={() => { setStationSearch(""); setStationModal("to"); }}
            >
              <View style={[styles.stationDot, styles.stationDotEnd]} />
              <View style={styles.stationInfo}>
                <Text style={styles.stationLabel}>To</Text>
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

          <View style={styles.divider} />

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Date of Journey</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
              {dateOptions.map((opt) => (
                <Pressable
                  key={opt.value}
                  style={[
                    styles.dateChip,
                    date === opt.value && styles.dateChipActive,
                  ]}
                  onPress={() => {
                    setDate(opt.value);
                    Haptics.selectionAsync();
                  }}
                >
                  <Text style={[
                    styles.dateChipText,
                    date === opt.value && styles.dateChipTextActive,
                  ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Class</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classScroll}>
              {CLASSES.map((cls) => (
                <Pressable
                  key={cls.code}
                  style={[
                    styles.classChip,
                    selectedClass === cls.code && styles.classChipActive,
                  ]}
                  onPress={() => {
                    setSelectedClass(cls.code);
                    Haptics.selectionAsync();
                  }}
                >
                  <Text style={[
                    styles.classChipText,
                    selectedClass === cls.code && styles.classChipTextActive,
                  ]}>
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

      <Modal
        visible={stationModal !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setStationModal(null)}
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top + 16 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {stationModal === "from" ? "Select Departure" : "Select Arrival"}
            </Text>
            <Pressable onPress={() => setStationModal(null)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>
          <View style={styles.searchInput}>
            <Ionicons name="search" size={18} color={Colors.textSecondary} />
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
                <View>
                  <Text style={styles.stationListName}>{item.name}</Text>
                  <Text style={styles.stationListCity}>{item.city}</Text>
                </View>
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
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    gap: 16,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 4,
    marginTop: -20,
  },
  stationRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 0,
  },
  stationInput: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  stationInputRight: {
    borderLeftWidth: 0,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  stationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
    marginTop: 3,
  },
  stationDotEnd: {
    backgroundColor: Colors.accent,
  },
  stationInfo: { flex: 1, gap: 2 },
  stationLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  stationCode: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    lineHeight: 26,
  },
  stationName: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  stationPlaceholder: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 4,
  },
  swapBtn: {
    width: 36,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
  },
  divider: { height: 1, backgroundColor: Colors.borderLight },
  fieldGroup: { gap: 10 },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
  },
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
  dateChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dateChipText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  dateChipTextActive: {
    color: "#FFF",
  },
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
  classChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  classChipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  classChipTextActive: {
    color: "#FFF",
  },
  searchBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  searchBtnDisabled: {
    backgroundColor: Colors.border,
  },
  searchBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  searchInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  searchField: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
  },
  stationListItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  stationListCode: {
    width: 52,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  stationListCodeText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  stationListName: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  stationListCity: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  separator: { height: 1, backgroundColor: Colors.borderLight, marginLeft: 86 },
});
