import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeInDown, Layout } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useData, Transaction } from "@/context/DataContext";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout, updateProfile, upgradeSubscription, isPremium } = useAuth();
  const { getMyTickets, getMyTransactions } = useData();
  const [editModal, setEditModal] = useState(false);
  const [subModal, setSubModal] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");

  const myTickets = user ? getMyTickets(user.id) : [];
  const myTransactions = user ? getMyTransactions(user.id) : [];
  const confirmed = myTickets.filter((t) => t.status === "CONFIRMED").length;
  const refunded = myTransactions.filter((t) => t.displayStatus === "refund").length;
  const totalSpent = myTickets
    .filter((t) => t.status !== "CANCELLED")
    .reduce((sum, t) => sum + t.totalPrice, 0);

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert("Error", "Name cannot be empty");
      return;
    }
    await updateProfile({ name: editName.trim(), email: editEmail.trim() });
    setEditModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/(auth)/demo-login");
        },
      },
    ]);
  };

  const getStatusColor = (status: Transaction['displayStatus']) => ({
    confirmed: { bg: "#DCFCE7", text: "#10B981" },
    waitlist: { bg: "#FEF9C3", text: "#D97706" },
    refund: { bg: "#FEE2E2", text: "#EF4444" },
  }[status] || { bg: "#F3F4F6", text: "#6B7280" });

  const menuItems = [
    { icon: "ticket-outline", label: "My Tickets", count: myTickets.length, onPress: () => router.push("/(tabs)/tickets") },
    { icon: "card-outline", label: "Transactions", count: myTransactions.length, onPress: () => {} },
    { icon: "swap-horizontal-outline", label: "Exchange History", onPress: () => router.push("/(tabs)/emergency") },
    { icon: "help-circle-outline", label: "Help & Support", onPress: () => {} },
    { icon: "document-text-outline", label: "Terms & Privacy", onPress: () => {} },
    { icon: "star-outline", label: "Rate GetRail", onPress: () => {} },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0D47A1", "#1565C0", "#42A5F5"]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 20) }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user?.name || "U")[0].toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || "User"}</Text>
            <Text style={styles.userPhone}>+91 {user?.phone}</Text>
            {user?.email ? <Text style={styles.userEmail}>{user.email}</Text> : null}
            <View style={styles.verifiedRow}>
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={12} color="#4ADE80" />
                <Text style={styles.verifiedText}>Aadhaar Verified</Text>
              </View>
              <View style={styles.verifiedBadge}>
                <Ionicons name="shield-checkmark" size={12} color="#60A5FA" />
                <Text style={styles.verifiedText}>IRCTC Authorized</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{myTickets.length}</Text>
            <Text style={styles.statLabel}>Trips</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{confirmed}</Text>
            <Text style={styles.statLabel}>Confirmed</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{refunded}</Text>
            <Text style={styles.statLabel}>Refunds</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>₹{totalSpent.toLocaleString("en-IN")}</Text>
            <Text style={styles.statLabel}>Spent</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(600).springify()}>
          <View style={styles.memberCard}>
            <LinearGradient
              colors={isPremium ? ["#F59E0B", "#D97706"] : ["#0D47A1", "#42A5F5"]}
              style={styles.memberGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name={isPremium ? "star" : "card"} size={24} color="#FFF" />
              <View>
                <Text style={styles.memberTitle}>GetRail Member</Text>
                <Text style={styles.memberSince}>
                  Since {new Date(user?.joinedAt || Date.now()).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                </Text>
              </View>
              <View style={[
                styles.memberBadge,
                isPremium && styles.premiumBadge
              ]}>
                <Text style={styles.memberBadgeText}>{isPremium ? 'Premium' : 'Standard'}</Text>
              </View>
              {!isPremium && (
                <Pressable style={styles.upgradeBtn} onPress={() => setSubModal(true)}>
                  <Text style={styles.upgradeText}>Upgrade</Text>
                </Pressable>
              )}
            </LinearGradient>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(700).springify()}>
          <View style={styles.detailsCard}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.sectionTitle}>Personal Details</Text>
              <Pressable onPress={() => {
                setEditName(user?.name || "");
                setEditEmail(user?.email || "");
                setEditModal(true);
              }}>
                <Text style={styles.editText}>Edit</Text>
              </Pressable>
            </View>
            
            <View style={styles.detailList}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Full Name</Text>
                <Text style={styles.detailValue}>{user?.name || "User"}</Text>
              </View>
              <View style={styles.detailDivider} />
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Email ID</Text>
                <Text style={styles.detailValue}>{user?.email || "Not provided"}</Text>
              </View>
              <View style={styles.detailDivider} />
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Phone Number</Text>
                <Text style={styles.detailValue}>+91 {user?.phone}</Text>
              </View>
              <View style={styles.detailDivider} />
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Gender / Age</Text>
                <Text style={styles.detailValue}>Male, 28</Text>
              </View>
              <View style={styles.detailDivider} />
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Aadhaar Number</Text>
                <View style={styles.verifiedRowSmall}>
                  <Text style={styles.detailValue}>XXXX XXXX 1234</Text>
                  <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                </View>
              </View>
              <View style={styles.detailDivider} />
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>IRCTC User ID</Text>
                <View style={styles.verifiedRowSmall}>
                  <Text style={styles.detailValue}>smartexchange_usr</Text>
                  <Ionicons name="shield-checkmark" size={14} color="#3B82F6" />
                </View>
              </View>
            </View>
          </View>
        </Animated.View>

        {myTransactions.length > 0 && (
          <Animated.View entering={FadeInDown.duration(800).springify()} layout={Layout.springify()}>
            <View style={styles.transactionsCard}>
              <Text style={styles.sectionTitle}>Recent Transactions</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.transactionsList}>
                {myTransactions.slice(0, 5).map((trans, index) => (
                  <React.Fragment key={trans.id}>
                    <Animated.View entering={FadeIn.delay(index * 100).duration(400)}>
                      <Pressable 
                        style={styles.transCard}
                        onPress={() => router.push({ pathname: "/ticket-detail", params: { ticketId: trans.id } })}
                      >
                        <View style={styles.transHeader}>
                          <Text style={styles.transTrain}>{trans.trainName}</Text>
                          <View style={[styles.transStatus, { backgroundColor: getStatusColor(trans.displayStatus).bg }]}>
                            <Text style={[styles.transStatusText, { color: getStatusColor(trans.displayStatus).text }]}>{trans.displayStatus}</Text>
                          </View>
                        </View>
                        <Text style={styles.transDate}>{new Date(trans.bookedAt).toLocaleDateString("en-IN")}</Text>
                        <Text style={styles.transAmount}>
                          {trans.displayStatus === 'refund' ? `-₹${trans.refundAmount?.toLocaleString("en-IN")}` : `₹${trans.totalPrice.toLocaleString("en-IN")}`}
                        </Text>
                        <Text style={styles.transPnr}>PNR: {trans.pnr}</Text>
                      </Pressable>
                    </Animated.View>
                  </React.Fragment>
                ))}
              </ScrollView>
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.duration(900).springify()}>
          <Pressable style={styles.chatbotCard} onPress={() => {}}>
            <LinearGradient colors={["#ECFDF5", "#D1FAE5"]} style={styles.chatbotGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <View style={styles.chatbotIconBg}>
                <Ionicons name="chatbubbles" size={24} color="#059669" />
              </View>
              <View style={styles.chatbotContent}>
                <Text style={styles.chatbotTitle}>GetRail AI Assistant</Text>
                <Text style={styles.chatbotDesc}>24/7 help with trains, refunds & app issues</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#059669" />
            </LinearGradient>
          </Pressable>
        </Animated.View>

        <View style={styles.menuCard}>
          {menuItems.map((item, i) => (
            <Pressable
              key={item.label}
              style={[styles.menuItem, i < menuItems.length - 1 && styles.menuItemBorder]}
              onPress={item.onPress}
            >
              <View style={styles.menuIcon}>
                <Ionicons name={item.icon as any} size={20} color={Colors.primary} />
              </View>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <View style={styles.menuRight}>
                {item.count !== undefined && (
                  <View style={styles.menuCount}>
                    <Text style={styles.menuCountText}>{item.count}</Text>
                  </View>
                )}
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </View>
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>

        <View style={{ height: Platform.OS === "web" ? 100 : 120 }} />
      </ScrollView>

      <Modal
        visible={editModal}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setEditModal(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: 28 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <Pressable onPress={() => setEditModal(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <View style={styles.inputRow}>
              <Ionicons name="person-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.textInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Your full name"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="words"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Email (optional)</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.textInput}
                value={editEmail}
                onChangeText={setEditEmail}
                placeholder="Your email address"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.saveBtn,
              pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
            ]}
            onPress={handleSaveProfile}
          >
            <Text style={styles.saveBtnText}>Save Changes</Text>
          </Pressable>
        </View>
      </Modal>

      <Modal
        visible={subModal}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setSubModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Upgrade to Premium</Text>
            <Pressable onPress={() => setSubModal(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>
          <Text style={styles.benefitsTitle}>Premium Benefits</Text>
          <View style={styles.benefitsList}>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.accent} />
              <Text style={styles.benefitText}>Priority seat exchange</Text>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.accent} />
              <Text style={styles.benefitText}>Unlimited transactions</Text>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.accent} />
              <Text style={styles.benefitText}>Ad-free experience</Text>
            </View>
          </View>
          <View style={styles.plansContainer}>
            <View style={styles.planCard}>
              <Text style={styles.planTitle}>Monthly</Text>
              <Text style={styles.planPrice}>₹99
                <Text style={styles.planPeriod}>/month</Text>
              </Text>
              <Pressable style={styles.planBtn} onPress={async () => {
                await upgradeSubscription('monthly');
                setSubModal(false);
                Alert.alert('Success', 'Upgraded to Premium Monthly!');
              }}>
                <Text style={styles.planBtnText}>Subscribe</Text>
              </Pressable>
            </View>
            <View style={[styles.planCard, styles.planCardAnnual]}>
              <View style={styles.planPopular}>
                <Text style={styles.planPopularText}>Popular</Text>
              </View>
              <Text style={styles.planTitle}>Annual</Text>
              <Text style={styles.planPrice}>₹499
                <Text style={styles.planPeriod}>/year</Text>
              </Text>
              <Pressable style={[styles.planBtn, styles.planBtnPopular]} onPress={async () => {
                await upgradeSubscription('annual');
                setSubModal(false);
                Alert.alert('Success', 'Upgraded to Premium Annual!');
              }}>
                <Text style={styles.planBtnText}>Subscribe</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 20,
  },
  avatarSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: "rgba(255,255,255,0.4)",
  },
  avatarText: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  userInfo: {
    flex: 1,
    gap: 3,
  },
  userName: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  userPhone: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  userEmail: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.65)",
  },
  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  verifiedText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  statValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  memberCard: {
    borderRadius: 18,
    overflow: "hidden",
  },
  memberGradient: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
  },
  memberTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  memberSince: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
  },
  memberBadge: {
    marginLeft: "auto",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  memberBadgeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  premiumBadge: {
    backgroundColor: "#FCD34D",
    borderColor: "#F59E0B",
  },
  upgradeBtn: {
    backgroundColor: "#FCD34D",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#F59E0B",
  },
  upgradeText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#92400E",
  },
  transactionsCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  transactionsList: {
    flexDirection: "row",
    gap: 12,
  },
  transCard: {
    backgroundColor: Colors.background,
    borderRadius: 14,
    padding: 14,
    minWidth: 160,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  transHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  transTrain: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    flex: 1,
  },
  transStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  transStatusText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  transDate: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  transAmount: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  transPnr: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  detailsCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  editText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.info,
  },
  detailList: {
    gap: 0,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  verifiedRowSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  detailLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  detailDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 10,
  },
  chatbotCard: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  chatbotGradient: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
  },
  chatbotIconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#A7F3D0",
    alignItems: "center",
    justifyContent: "center",
  },
  chatbotContent: {
    flex: 1,
    gap: 2,
  },
  chatbotTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#065F46",
  },
  chatbotDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#065F46",
    opacity: 0.8,
  },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: Colors.cardShadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  menuRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  menuCount: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: "center",
  },
  menuCountText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FEE2E2",
    borderRadius: 14,
    paddingVertical: 14,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.error,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 24,
    gap: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  formGroup: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: Colors.surface,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  saveBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  benefitsTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 12,
  },
  benefitsList: {
    gap: 8,
    marginBottom: 24,
  },
  benefitItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  benefitText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  plansContainer: {
    flexDirection: "row",
    gap: 16,
    marginTop: 24,
  },
  planCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    gap: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
  },
  planCardAnnual: {
    position: "relative",
  },
  planPopular: {
    position: "absolute",
    top: -8,
    right: 12,
    backgroundColor: Colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  planPopularText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  planTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    textAlign: "center",
  },
  planPrice: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
    textAlign: "center",
  },
  planPeriod: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  planBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  planBtnPopular: {
    backgroundColor: Colors.accent,
  },
  planBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
});

