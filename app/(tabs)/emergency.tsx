import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  Alert,
  TextInput,
  Modal,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useData, ExchangeListing } from "@/context/DataContext";
import * as Haptics from "expo-haptics";
import { STATIONS, EXCHANGE_GST_RATE, EXCHANGE_PLATFORM_FEE } from "@/constants/trainData";
import { getApiUrl } from "@/lib/query-client";

const TABS = ["Available", "My Listings"];

function ListingCard({
  listing,
  isOwn,
  onRequest,
  onCancel,
}: {
  listing: ExchangeListing;
  isOwn: boolean;
  onRequest: () => void;
  onCancel: () => void;
}) {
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
            {listing.status === "AVAILABLE" ? "Open" : listing.status === "REQUESTED" ? "Requested" : "Completed"}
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
          <Text style={styles.journeyDate}>
            {new Date(listing.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
          </Text>
        </View>
        <View style={[styles.stationBlock, { alignItems: "flex-end" }]}>
          <Text style={styles.depTime}>{listing.arrival}</Text>
          <Text style={styles.stationCode}>{listing.toCode}</Text>
        </View>
      </View>

      <View style={styles.listingMeta}>
        <View style={styles.metaChip}>
          <Ionicons name="bookmark-outline" size={12} color={Colors.textSecondary} />
          <Text style={styles.metaText}>{listing.className}</Text>
        </View>
        <View style={styles.metaChip}>
          <Ionicons name="person-outline" size={12} color={Colors.textSecondary} />
          <Text style={styles.metaText}>{listing.seatNumber}</Text>
        </View>
        <View style={styles.metaChip}>
          <Ionicons name="card-outline" size={12} color={Colors.textSecondary} />
          <Text style={styles.metaText}>{listing.pnr}</Text>
        </View>
      </View>

      <View style={styles.priceRow}>
        <View>
          <Text style={styles.priceLabel}>Buyer Total</Text>
          <Text style={styles.totalPrice}>₹{listing.totalBuyerPrice}</Text>
          <Text style={styles.feeText}>
            ₹{listing.sellerPrice} + GST ₹{listing.gst} + Fee ₹{listing.platformFee}
          </Text>
        </View>
        {!isOwn && listing.status === "AVAILABLE" && (
          <Pressable
            style={({ pressed }) => [styles.requestBtn, pressed && { opacity: 0.85 }]}
            onPress={(e) => { e.stopPropagation(); onRequest(); }}
          >
            <Text style={styles.requestBtnText}>Request</Text>
          </Pressable>
        )}
        {isOwn && listing.status === "AVAILABLE" && (
          <Pressable
            style={[styles.requestBtn, styles.cancelBtn]}
            onPress={(e) => { e.stopPropagation(); onCancel(); }}
          >
            <Text style={styles.requestBtnText}>Cancel</Text>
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

const CLASSES = [
  { code: "SL", name: "Sleeper (SL)" },
  { code: "3A", name: "Third AC (3A)" },
  { code: "2A", name: "Second AC (2A)" },
  { code: "1A", name: "First AC (1A)" },
  { code: "CC", name: "Chair Car (CC)" },
  { code: "EC", name: "Exec Chair (EC)" },
];

export default function EmergencyScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { exchangeListings, requestExchange, cancelExchangeListing, listForExchange, wsConnected, refreshExchangeListings } = useData();
  const [activeTab, setActiveTab] = useState("Available");
  const [searchQuery, setSearchQuery] = useState("");
  const [showListModal, setShowListModal] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  const [trainNumber, setTrainNumber] = useState("");
  const [trainName, setTrainName] = useState("");
  const [pnr, setPnr] = useState("");
  const [selectedFrom, setSelectedFrom] = useState<{ name: string; code: string } | null>(null);
  const [selectedTo, setSelectedTo] = useState<{ name: string; code: string } | null>(null);
  const [departure, setDeparture] = useState("");
  const [arrival, setArrival] = useState("");
  const [journeyDate, setJourneyDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [selectedClass, setSelectedClass] = useState<{ code: string; name: string } | null>(null);
  const [seatNumber, setSeatNumber] = useState("");
  const [sellerPrice, setSellerPrice] = useState("");
  const [passengerName, setPassengerName] = useState(user?.name || "");
  const [stationModal, setStationModal] = useState<"from" | "to" | null>(null);
  const [stationSearch, setStationSearch] = useState("");
  const [trainSearchMode, setTrainSearchMode] = useState(false);
  const [trainSearchQuery, setTrainSearchQuery] = useState("");
  const [trainSearchResults, setTrainSearchResults] = useState<any[]>([]);
  const [trainSearchLoading, setTrainSearchLoading] = useState(false);

  const filteredListings = useCallback(() => {
    let list = exchangeListings.filter((l) => l.status !== "CANCELLED");
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (l) =>
          l.trainName.toLowerCase().includes(q) ||
          l.trainNumber.includes(q) ||
          l.fromCode.toLowerCase().includes(q) ||
          l.toCode.toLowerCase().includes(q)
      );
    }
    if (activeTab === "Available") {
      return list.filter((l) => l.status === "AVAILABLE" && l.sellerId !== user?.id);
    }
    return list.filter((l) => l.sellerId === user?.id);
  }, [exchangeListings, searchQuery, activeTab, user?.id]);

  const displayed = filteredListings();
  const available = exchangeListings.filter((l) => l.status === "AVAILABLE" && l.sellerId !== user?.id);
  const myListings = exchangeListings.filter((l) => l.sellerId === user?.id);

  const handleRequest = async (listing: ExchangeListing) => {
    if (!user) {
      Alert.alert("Login required", "Please login to request a seat");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await requestExchange(listing.id, user.id, user.name, user.phone);
      Alert.alert("Request Sent!", "The seller has been notified and will review your request.");
    } catch {
      Alert.alert("Error", "Could not send request. Please try again.");
    }
  };

  const handleCancel = (listingId: string) => {
    Alert.alert(
      "Cancel Listing",
      "Remove this seat from the exchange marketplace?",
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

  const searchTrains = async () => {
    if (!selectedFrom || !selectedTo || !journeyDate) return;
    setTrainSearchLoading(true);
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/trains/search", baseUrl);
      url.searchParams.set("fromCode", selectedFrom.code);
      url.searchParams.set("toCode", selectedTo.code);
      url.searchParams.set("date", journeyDate);
      const res = await fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        setTrainSearchResults(data.trains || []);
        setTrainSearchMode(true);
      }
    } catch {}
    setTrainSearchLoading(false);
  };

  const selectTrain = (train: any) => {
    setTrainNumber(train.number);
    setTrainName(train.name);
    setDeparture(train.departure);
    setArrival(train.arrival);
    setTrainSearchMode(false);
    setTrainSearchResults([]);
  };

  const handleListSubmit = async () => {
    if (!user) {
      Alert.alert("Login required");
      return;
    }
    const price = parseInt(sellerPrice);
    if (!trainNumber || !pnr || !selectedFrom || !selectedTo || !selectedClass || !seatNumber || !price) {
      Alert.alert("Incomplete", "Fill all fields before listing your seat.");
      return;
    }
    if (price < 100) {
      Alert.alert("Invalid Price", "Minimum seller price is ₹100");
      return;
    }
    setListLoading(true);
    try {
      await listForExchange({
        pnr,
        sellerId: user.id,
        sellerName: user.name,
        sellerPhone: user.phone,
        trainNumber,
        trainName,
        from: selectedFrom.name,
        fromCode: selectedFrom.code,
        to: selectedTo.name,
        toCode: selectedTo.code,
        date: journeyDate,
        departure,
        arrival,
        classCode: selectedClass.code,
        className: selectedClass.name,
        seatNumber,
        originalPrice: price,
        sellerPrice: price,
        passengerName: passengerName || user.name,
      });
      setShowListModal(false);
      resetForm();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Listed!", "Your seat is now visible to all users in real-time.");
    } catch {
      Alert.alert("Error", "Could not list seat. Please try again.");
    }
    setListLoading(false);
  };

  const resetForm = () => {
    setTrainNumber("");
    setTrainName("");
    setPnr("");
    setSelectedFrom(null);
    setSelectedTo(null);
    setDeparture("");
    setArrival("");
    setSelectedClass(null);
    setSeatNumber("");
    setSellerPrice("");
    setPassengerName(user?.name || "");
    setTrainSearchMode(false);
    setTrainSearchResults([]);
  };

  const filteredStations = STATIONS.filter(
    (s) =>
      s.name.toLowerCase().includes(stationSearch.toLowerCase()) ||
      s.code.toLowerCase().includes(stationSearch.toLowerCase())
  );

  const previewGst = sellerPrice ? Math.round(parseInt(sellerPrice) * EXCHANGE_GST_RATE) : 0;
  const previewTotal = sellerPrice ? parseInt(sellerPrice) + previewGst + EXCHANGE_PLATFORM_FEE : 0;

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
        colors={["#BF360C", "#E64A19", "#FF7043"]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16) }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Seat Exchange</Text>
            <View style={styles.liveRow}>
              <View style={[styles.liveDot, { backgroundColor: wsConnected ? "#4ADE80" : "#FBBF24" }]} />
              <Text style={styles.liveText}>{wsConnected ? "Live" : "Connecting..."}</Text>
            </View>
          </View>
          <Pressable
            style={styles.listBtn}
            onPress={() => { setShowListModal(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}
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
            <Text style={styles.infoValue}>{myListings.filter((l) => l.status !== "CANCELLED").length}</Text>
            <Text style={styles.infoLabel}>My Listings</Text>
          </View>
          <View style={styles.infoCardDivider} />
          <View style={styles.infoCard}>
            <Text style={styles.infoValue}>18%</Text>
            <Text style={styles.infoLabel}>GST + ₹49 Fee</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={Colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Filter by train name or number..."
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </Pressable>
        )}
      </View>

      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <Pressable
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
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
            Name transfers automatically on completion. GST 18% + ₹49 platform fee applied.
          </Text>
        </View>

        {displayed.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="swap-horizontal-outline" size={56} color={Colors.border} />
            <Text style={styles.emptyTitle}>
              {activeTab === "Available" ? "No seats available" : "No active listings"}
            </Text>
            <Text style={styles.emptySubtitle}>
              {activeTab === "Available"
                ? searchQuery ? "No seats match your search" : "Be the first to list a seat"
                : "Tap List Seat to sell your seat"}
            </Text>
            {activeTab === "Available" && (
              <Pressable
                style={styles.goBtn}
                onPress={() => { setShowListModal(true); }}
              >
                <Text style={styles.goBtnText}>List a Seat</Text>
              </Pressable>
            )}
          </View>
        ) : (
          displayed.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              isOwn={listing.sellerId === user?.id}
              onRequest={() => handleRequest(listing)}
              onCancel={() => handleCancel(listing.id)}
            />
          ))
        )}
        <View style={{ height: Platform.OS === "web" ? 100 : 120 }} />
      </ScrollView>

      <Modal
        visible={showListModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => { setShowListModal(false); resetForm(); }}
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top + 16 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>List Your Seat</Text>
            <Pressable onPress={() => { setShowListModal(false); resetForm(); }}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.formSection}>
              <Text style={styles.formSectionTitle}>Find Train</Text>

              <View style={styles.stationRow}>
                <Pressable
                  style={styles.stationPicker}
                  onPress={() => { setStationSearch(""); setStationModal("from"); }}
                >
                  <Text style={styles.stationPickerLabel}>From</Text>
                  <Text style={[styles.stationPickerValue, !selectedFrom && styles.stationPickerPlaceholder]}>
                    {selectedFrom ? `${selectedFrom.code} – ${selectedFrom.name}` : "Select station"}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.stationRow}>
                <Pressable
                  style={styles.stationPicker}
                  onPress={() => { setStationSearch(""); setStationModal("to"); }}
                >
                  <Text style={styles.stationPickerLabel}>To</Text>
                  <Text style={[styles.stationPickerValue, !selectedTo && styles.stationPickerPlaceholder]}>
                    {selectedTo ? `${selectedTo.code} – ${selectedTo.name}` : "Select station"}
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.formSectionTitle}>Journey Date</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {dateOptions.map((opt) => (
                  <Pressable
                    key={opt.value}
                    style={[styles.dateChip, journeyDate === opt.value && styles.dateChipActive]}
                    onPress={() => setJourneyDate(opt.value)}
                  >
                    <Text style={[styles.dateChipText, journeyDate === opt.value && styles.dateChipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              {selectedFrom && selectedTo && (
                <Pressable
                  style={[styles.searchTrainBtn, trainSearchLoading && { opacity: 0.7 }]}
                  onPress={searchTrains}
                  disabled={trainSearchLoading}
                >
                  {trainSearchLoading ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <Ionicons name="search" size={16} color="#FFF" />
                  )}
                  <Text style={styles.searchTrainBtnText}>Search Trains</Text>
                </Pressable>
              )}

              {trainSearchMode && trainSearchResults.length > 0 && (
                <View style={styles.trainList}>
                  <Text style={styles.trainListLabel}>Select your train</Text>
                  {trainSearchResults.map((train) => (
                    <Pressable
                      key={train.id}
                      style={[styles.trainOption, trainNumber === train.number && styles.trainOptionSelected]}
                      onPress={() => selectTrain(train)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.trainOptionName}>{train.name}</Text>
                        <Text style={styles.trainOptionSub}>#{train.number}  {train.departure} – {train.arrival}</Text>
                      </View>
                      {trainNumber === train.number && (
                        <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                      )}
                    </Pressable>
                  ))}
                </View>
              )}

              {(trainNumber || !trainSearchMode) && (
                <>
                  <Text style={styles.formSectionTitle}>Train Details</Text>

                  <View style={styles.inputRow}>
                    <View style={[styles.inputWrapper, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>Train Number</Text>
                      <TextInput
                        style={styles.textInput}
                        value={trainNumber}
                        onChangeText={setTrainNumber}
                        placeholder="e.g. 12301"
                        placeholderTextColor={Colors.textMuted}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={[styles.inputWrapper, { flex: 2 }]}>
                      <Text style={styles.inputLabel}>Train Name</Text>
                      <TextInput
                        style={styles.textInput}
                        value={trainName}
                        onChangeText={setTrainName}
                        placeholder="e.g. Rajdhani Express"
                        placeholderTextColor={Colors.textMuted}
                      />
                    </View>
                  </View>

                  <View style={styles.inputRow}>
                    <View style={[styles.inputWrapper, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>Departure</Text>
                      <TextInput
                        style={styles.textInput}
                        value={departure}
                        onChangeText={setDeparture}
                        placeholder="16:55"
                        placeholderTextColor={Colors.textMuted}
                      />
                    </View>
                    <View style={[styles.inputWrapper, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>Arrival</Text>
                      <TextInput
                        style={styles.textInput}
                        value={arrival}
                        onChangeText={setArrival}
                        placeholder="09:55"
                        placeholderTextColor={Colors.textMuted}
                      />
                    </View>
                  </View>

                  <Text style={styles.formSectionTitle}>Ticket Details</Text>

                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>PNR Number</Text>
                    <TextInput
                      style={styles.textInput}
                      value={pnr}
                      onChangeText={setPnr}
                      placeholder="10-digit PNR"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="numeric"
                      maxLength={10}
                    />
                  </View>

                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>Passenger Name (on ticket)</Text>
                    <TextInput
                      style={styles.textInput}
                      value={passengerName}
                      onChangeText={setPassengerName}
                      placeholder="As on IRCTC booking"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>

                  <Text style={styles.inputLabel}>Class</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                    {CLASSES.map((cls) => (
                      <Pressable
                        key={cls.code}
                        style={[styles.classChip, selectedClass?.code === cls.code && styles.classChipActive]}
                        onPress={() => setSelectedClass(cls)}
                      >
                        <Text style={[styles.classChipText, selectedClass?.code === cls.code && styles.classChipTextActive]}>
                          {cls.code}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>

                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>Seat / Berth Number</Text>
                    <TextInput
                      style={styles.textInput}
                      value={seatNumber}
                      onChangeText={setSeatNumber}
                      placeholder="e.g. B3 45 UB"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>

                  <Text style={styles.formSectionTitle}>Pricing</Text>

                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>Your asking price (₹)</Text>
                    <TextInput
                      style={styles.textInput}
                      value={sellerPrice}
                      onChangeText={setSellerPrice}
                      placeholder="Minimum ₹100"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="numeric"
                    />
                  </View>

                  {previewTotal > 0 && (
                    <View style={styles.pricePreview}>
                      <View style={styles.pricePreviewRow}>
                        <Text style={styles.pricePreviewLabel}>Your earnings</Text>
                        <Text style={styles.pricePreviewValue}>₹{sellerPrice}</Text>
                      </View>
                      <View style={styles.pricePreviewRow}>
                        <Text style={styles.pricePreviewLabel}>GST (18%)</Text>
                        <Text style={styles.pricePreviewValue}>₹{previewGst}</Text>
                      </View>
                      <View style={styles.pricePreviewRow}>
                        <Text style={styles.pricePreviewLabel}>Platform fee</Text>
                        <Text style={styles.pricePreviewValue}>₹{EXCHANGE_PLATFORM_FEE}</Text>
                      </View>
                      <View style={[styles.pricePreviewRow, styles.pricePreviewTotal]}>
                        <Text style={styles.pricePreviewTotalLabel}>Buyer pays</Text>
                        <Text style={styles.pricePreviewTotalValue}>₹{previewTotal}</Text>
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>

            <Pressable
              style={[styles.submitBtn, listLoading && { opacity: 0.7 }]}
              onPress={handleListSubmit}
              disabled={listLoading}
            >
              {listLoading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <Ionicons name="swap-horizontal" size={18} color="#FFF" />
                  <Text style={styles.submitBtnText}>List for Exchange</Text>
                </>
              )}
            </Pressable>

            <View style={{ height: 60 }} />
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={stationModal !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setStationModal(null)}
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top + 16 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {stationModal === "from" ? "Select Origin" : "Select Destination"}
            </Text>
            <Pressable onPress={() => setStationModal(null)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>
          <View style={styles.stationSearchBar}>
            <Ionicons name="search" size={18} color={Colors.textSecondary} />
            <TextInput
              style={styles.stationSearchInput}
              placeholder="Search station..."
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
                  if (stationModal === "from") setSelectedFrom({ name: item.name, code: item.code });
                  else setSelectedTo({ name: item.name, code: item.code });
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
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 16 },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#FFF" },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.85)" },
  listBtn: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#FFF", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  listBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.accent },
  infoCards: { flexDirection: "row", backgroundColor: "rgba(0,0,0,0.15)", borderRadius: 14, padding: 14 },
  infoCard: { flex: 1, alignItems: "center", gap: 2 },
  infoCardDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.2)" },
  infoValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFF" },
  infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.text },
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
  routeMiddle: { flex: 1, gap: 4 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  routeDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: Colors.primary },
  routeTrack: { flex: 1, height: 1.5, backgroundColor: Colors.border },
  journeyDate: { textAlign: "center", fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textMuted },
  listingMeta: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingBottom: 12, flexWrap: "wrap" },
  metaChip: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: Colors.surfaceAlt, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  metaText: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: Colors.surfaceAlt, padding: 14, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  priceLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textMuted },
  totalPrice: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  feeText: { fontSize: 11, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  requestBtn: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  requestBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  cancelBtn: { backgroundColor: Colors.error },
  requesterInfo: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#EFF6FF", padding: 12, borderTopWidth: 1, borderTopColor: "#BFDBFE" },
  requesterText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.info },
  emptyState: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: Colors.textSecondary, textAlign: "center", paddingHorizontal: 24 },
  goBtn: { backgroundColor: Colors.accent, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  goBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16 },
  modalTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  formSection: { paddingHorizontal: 20, gap: 12, paddingBottom: 12 },
  formSectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.text, marginTop: 8, marginBottom: 4 },
  stationRow: {},
  stationPicker: { backgroundColor: Colors.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14, borderWidth: 1, borderColor: Colors.border, gap: 4 },
  stationPickerLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  stationPickerValue: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text },
  stationPickerPlaceholder: { color: Colors.textMuted, fontFamily: "Inter_400Regular" },
  searchTrainBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  searchTrainBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  trainList: { gap: 8, marginBottom: 8 },
  trainListLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, marginBottom: 4 },
  trainOption: { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, borderWidth: 1.5, borderColor: Colors.borderLight, flexDirection: "row", alignItems: "center", gap: 10 },
  trainOptionSelected: { borderColor: Colors.primary, backgroundColor: "#EEF2FF" },
  trainOptionName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.text },
  trainOptionSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: Colors.textSecondary, marginTop: 2 },
  inputRow: { flexDirection: "row", gap: 10 },
  inputWrapper: { gap: 6, marginBottom: 4 },
  inputLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  textInput: { backgroundColor: Colors.surface, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular", color: Colors.text, borderWidth: 1, borderColor: Colors.border },
  dateChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, marginRight: 8, backgroundColor: Colors.surface },
  dateChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dateChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  dateChipTextActive: { color: "#FFF" },
  classChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, marginRight: 8, backgroundColor: Colors.surface },
  classChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  classChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  classChipTextActive: { color: "#FFF" },
  pricePreview: { backgroundColor: Colors.surfaceAlt, borderRadius: 12, padding: 14, gap: 8, borderWidth: 1, borderColor: Colors.borderLight },
  pricePreviewRow: { flexDirection: "row", justifyContent: "space-between" },
  pricePreviewLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  pricePreviewValue: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.text },
  pricePreviewTotal: { borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingTop: 8, marginTop: 4 },
  pricePreviewTotalLabel: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.text },
  pricePreviewTotalValue: { fontSize: 15, fontFamily: "Inter_700Bold", color: Colors.accent },
  submitBtn: { marginHorizontal: 20, marginTop: 16, backgroundColor: Colors.accent, borderRadius: 14, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  submitBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  stationSearchBar: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.surface, marginHorizontal: 16, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: Colors.border, marginBottom: 8 },
  stationSearchInput: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular", color: Colors.text },
  stationListItem: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  stationListCode: { width: 52, height: 40, borderRadius: 10, backgroundColor: Colors.surfaceAlt, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: Colors.borderLight },
  stationListCodeText: { fontSize: 12, fontFamily: "Inter_700Bold", color: Colors.primary },
  stationListName: { fontSize: 15, fontFamily: "Inter_500Medium", color: Colors.text },
  stationListCity: { fontSize: 13, fontFamily: "Inter_400Regular", color: Colors.textSecondary },
  separator: { height: 1, backgroundColor: Colors.borderLight, marginLeft: 86 },
});
