import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import * as Haptics from "expo-haptics";

export default function PhoneScreen() {
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<TextInput>(null);

  // Animation values
  const trainAnim = useRef(new Animated.Value(-80)).current;
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const cardSlide = useRef(new Animated.Value(80)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Train runs across then logo pops in
    Animated.sequence([
      Animated.timing(trainAnim, {
        toValue: 500,
        duration: 1800,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // After train passes, reset and loop
      trainAnim.setValue(-80);
      Animated.loop(
        Animated.timing(trainAnim, {
          toValue: 500,
          duration: 3500,
          useNativeDriver: true,
        })
      ).start();
    });

    Animated.parallel([
      Animated.spring(logoScale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
      Animated.timing(logoOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(cardSlide, { toValue: 0, duration: 600, delay: 300, useNativeDriver: true }),
      Animated.timing(cardOpacity, { toValue: 1, duration: 600, delay: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  const isValid = phone.length === 10 && /^\d{10}$/.test(phone);

  const handleSendOTP = async () => {
    if (!isValid) {
      setError("Please enter a valid 10-digit mobile number");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setLoading(true);
    setError("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await new Promise((r) => setTimeout(r, 1200));
    setLoading(false);
    router.push({ pathname: "/(auth)/otp", params: { phone } });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <LinearGradient
        colors={["#0D47A1", "#1565C0", "#42A5F5"]}
        style={[styles.gradient, { paddingTop: insets.top + 20 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Animated Train Track */}
        <View style={styles.trackRow}>
          <View style={styles.trackLine} />
          <Animated.View style={[styles.trainIcon, { transform: [{ translateX: trainAnim }] }]}>
            <Ionicons name="train" size={28} color="rgba(255,255,255,0.6)" />
          </Animated.View>
          <View style={styles.trackTie} />
          <View style={styles.trackTie} />
          <View style={styles.trackTie} />
          <View style={styles.trackTie} />
          <View style={styles.trackTie} />
          <View style={styles.trackTie} />
          <View style={styles.trackTie} />
          <View style={styles.trackTie} />
        </View>

        {/* Logo Section */}
        <Animated.View
          style={[
            styles.logoSection,
            { transform: [{ scale: logoScale }], opacity: logoOpacity },
          ]}
        >
          <View style={styles.logoWrapper}>
            <Ionicons name="train" size={44} color="#FFF" />
          </View>
          <Text style={styles.appName}>GetRail</Text>
          <Text style={styles.tagline}>Your journey, simplified</Text>
        </Animated.View>

        {/* Bottom Card */}
        <Animated.View
          style={[
            styles.card,
            { paddingBottom: Math.max(insets.bottom + 24, 40) },
            { transform: [{ translateY: cardSlide }], opacity: cardOpacity },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSubtitle}>
              Enter your mobile number to continue
            </Text>
          </View>

          <View style={[styles.inputContainer, error ? styles.inputError : null]}>
            <View style={styles.countryCode}>
              <Text style={styles.flagEmoji}>🇮🇳</Text>
              <Text style={styles.countryCodeText}>+91</Text>
            </View>
            <TextInput
              ref={inputRef}
              style={styles.input}
              placeholder="Mobile Number"
              placeholderTextColor={Colors.textMuted}
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={(t) => {
                setPhone(t.replace(/\D/g, ""));
                setError("");
              }}
              autoFocus
            />
            {phone.length === 10 && (
              <Ionicons name="checkmark-circle" size={22} color={Colors.success} style={{ marginRight: 12 }} />
            )}
          </View>

          {error ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle" size={14} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.hint}>
            We'll send a 6-digit OTP to verify your number
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.sendBtn,
              !isValid && styles.sendBtnDisabled,
              pressed && isValid && { opacity: 0.85, transform: [{ scale: 0.98 }] },
            ]}
            onPress={handleSendOTP}
            disabled={!isValid || loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <>
                <Text style={styles.sendBtnText}>Send OTP</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFF" />
              </>
            )}
          </Pressable>

          <Text style={styles.terms}>
            By continuing, you agree to our Terms of Service and Privacy Policy
          </Text>
        </Animated.View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  trackRow: {
    position: "absolute",
    top: "38%",
    left: 0,
    right: 0,
    height: 30,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
  },
  trackLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  trainIcon: {
    position: "absolute",
    zIndex: 2,
  },
  trackTie: {
    width: 2,
    height: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
    marginHorizontal: 20,
  },
  logoSection: {
    alignItems: "center",
    paddingBottom: 44,
    gap: 10,
  },
  logoWrapper: {
    width: 90,
    height: 90,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
    shadowColor: "#FFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },
  appName: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
    letterSpacing: 0.3,
  },
  card: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    padding: 28,
    gap: 14,
    shadowColor: "rgba(13,71,161,0.35)",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 1,
    shadowRadius: 20,
  },
  cardHeader: { gap: 4 },
  cardTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  cardSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  inputContainer: {
    flexDirection: "row",
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: Colors.background,
    alignItems: "center",
  },
  inputError: {
    borderColor: Colors.error,
  },
  countryCode: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 16,
    borderRightWidth: 2,
    borderRightColor: Colors.border,
    backgroundColor: "#EBF5FF",
  },
  flagEmoji: {
    fontSize: 18,
  },
  countryCodeText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    letterSpacing: 2,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: -4,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.error,
  },
  hint: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    lineHeight: 18,
  },
  sendBtn: {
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
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  sendBtnDisabled: {
    backgroundColor: Colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  sendBtnText: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  terms: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
  },
});
