import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";

const MONTHS_LT = [
  "Sausis", "Vasaris", "Kovas", "Balandis", "Gegužė", "Birželis",
  "Liepa", "Rugpjūtis", "Rugsėjis", "Spalis", "Lapkritis", "Gruodis",
];

const CONFETTI = [
  { color: Colors.light.tint, size: 12, top: 30, left: 40 },
  { color: Colors.light.funPurple, size: 8, top: 60, left: 300 },
  { color: Colors.light.funYellow, size: 16, top: 80, left: 90 },
  { color: Colors.light.funGreen, size: 10, top: 45, left: 250 },
  { color: Colors.light.funBlue, size: 14, top: 100, left: 200 },
  { color: Colors.light.funPink, size: 9, top: 120, left: 60 },
  { color: Colors.light.funOrange, size: 11, top: 90, left: 330 },
];

function PulsingEmoji() {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.15, duration: 800, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, [scale]);
  return (
    <Animated.Text style={[styles.celebrationEmoji, { transform: [{ scale }] }]}>
      🎊
    </Animated.Text>
  );
}

export default function ConfirmationScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const params = useLocalSearchParams<{
    characterName: string;
    date: string;
    time: string;
    clientName: string;
    clientAddress: string;
  }>();

  const formatDisplayDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split("-");
    return `${MONTHS_LT[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
  };

  return (
    <View style={[styles.container, { paddingTop: topInset, paddingBottom: bottomInset + 20 }]}>
      <StatusBar style="dark" />

      {CONFETTI.map((c, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            top: c.top,
            left: c.left,
            width: c.size,
            height: c.size,
            borderRadius: c.size / 2,
            backgroundColor: c.color,
            opacity: 0.5,
          }}
        />
      ))}

      <View style={styles.content}>
        <PulsingEmoji />

        <Text style={styles.title}>🥳 Registracija sėkminga!</Text>
        <Text style={styles.subtitle}>
          {params.clientName}, jūsų registracija priimta! 🎈
        </Text>

        <View style={styles.detailsCard}>
          <LinearGradient
            colors={[Colors.light.tint, Colors.light.funOrange, Colors.light.funYellow, Colors.light.funGreen, Colors.light.funBlue, Colors.light.funPurple]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.rainbowBorder}
          />
          <View style={styles.detailsInner}>
            <View style={styles.detailRow}>
              <View style={[styles.detailIconCircle, { backgroundColor: "#FFF0F0" }]}>
                <Text style={styles.detailEmoji}>🎭</Text>
              </View>
              <View>
                <Text style={styles.detailLabel}>Personažas</Text>
                <Text style={styles.detailValue}>{params.characterName}</Text>
              </View>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <View style={[styles.detailIconCircle, { backgroundColor: "#F0F0FF" }]}>
                <Text style={styles.detailEmoji}>📅</Text>
              </View>
              <View>
                <Text style={styles.detailLabel}>Data</Text>
                <Text style={styles.detailValue}>
                  {params.date ? formatDisplayDate(params.date) : ""}
                </Text>
              </View>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <View style={[styles.detailIconCircle, { backgroundColor: "#F0FFF4" }]}>
                <Text style={styles.detailEmoji}>⏰</Text>
              </View>
              <View>
                <Text style={styles.detailLabel}>Laikas</Text>
                <Text style={styles.detailValue}>{params.time}</Text>
              </View>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <View style={[styles.detailIconCircle, { backgroundColor: "#FFF8F0" }]}>
                <Text style={styles.detailEmoji}>📍</Text>
              </View>
              <View>
                <Text style={styles.detailLabel}>Adresas</Text>
                <Text style={styles.detailValue}>{params.clientAddress}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.homeButton,
          pressed && styles.homeButtonPressed,
        ]}
        onPress={() => router.replace("/")}
      >
        <Text style={styles.homeButtonText}>🏠 Grįžti į pradžią</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
    justifyContent: "space-between",
    padding: 20,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  celebrationEmoji: {
    fontSize: 72,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.light.text,
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginBottom: 32,
  },
  detailsCard: {
    width: "100%",
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: Colors.light.funPurple,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  rainbowBorder: {
    height: 5,
  },
  detailsInner: {
    backgroundColor: Colors.light.card,
    padding: 20,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  detailIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  detailEmoji: {
    fontSize: 18,
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
  },
  detailValue: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
    marginTop: 1,
  },
  detailDivider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 14,
  },
  homeButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: 20,
    paddingVertical: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  homeButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.95 }],
  },
  homeButtonText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: Colors.light.backgroundWhite,
  },
});
