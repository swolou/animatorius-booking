import { Feather, Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";

const MONTHS_LT = [
  "Sausis", "Vasaris", "Kovas", "Balandis", "Gegužė", "Birželis",
  "Liepa", "Rugpjūtis", "Rugsėjis", "Spalis", "Lapkritis", "Gruodis",
];

const CONFETTI_COLORS = [
  Colors.light.tint,
  Colors.light.funPurple,
  Colors.light.funYellow,
  Colors.light.funGreen,
  Colors.light.funBlue,
  Colors.light.funPink,
  Colors.light.funOrange,
];

function ConfettiDot({ color, size, top, left }: { color: string; size: number; top: number; left: string }) {
  return (
    <View
      style={{
        position: "absolute",
        top,
        left: left as unknown as number,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: 0.6,
      }}
    />
  );
}

function ConfettiStar({ top, left, size }: { top: number; left: string; size: number }) {
  return (
    <Text
      style={{
        position: "absolute",
        top,
        left: left as unknown as number,
        fontSize: size,
        opacity: 0.5,
      }}
    >
      ✨
    </Text>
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

      <ConfettiDot color={CONFETTI_COLORS[0]} size={12} top={30} left="10%" />
      <ConfettiDot color={CONFETTI_COLORS[1]} size={8} top={60} left="85%" />
      <ConfettiDot color={CONFETTI_COLORS[2]} size={16} top={80} left="25%" />
      <ConfettiDot color={CONFETTI_COLORS[3]} size={10} top={45} left="70%" />
      <ConfettiDot color={CONFETTI_COLORS[4]} size={14} top={100} left="55%" />
      <ConfettiDot color={CONFETTI_COLORS[5]} size={9} top={120} left="15%" />
      <ConfettiDot color={CONFETTI_COLORS[6]} size={11} top={90} left="90%" />
      <ConfettiStar top={50} left="5%" size={18} />
      <ConfettiStar top={70} left="80%" size={22} />
      <ConfettiStar top={110} left="45%" size={16} />

      <View style={styles.content}>
        <Text style={styles.celebrationEmoji}>🎊</Text>

        <Text style={styles.title}>🥳 Registracija sėkminga!</Text>
        <Text style={styles.subtitle}>
          {params.clientName}, jūsų registracija priimta! 🎈
        </Text>

        <View style={styles.detailsCard}>
          <View style={styles.rainbowBorder} />
          <View style={styles.detailsInner}>
            <View style={styles.detailRow}>
              <View style={[styles.detailIconCircle, { backgroundColor: "#FFF0F0" }]}>
                <Text style={{ fontSize: 18 }}>🎭</Text>
              </View>
              <View>
                <Text style={styles.detailLabel}>Personažas</Text>
                <Text style={styles.detailValue}>{params.characterName}</Text>
              </View>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <View style={[styles.detailIconCircle, { backgroundColor: "#F0F0FF" }]}>
                <Text style={{ fontSize: 18 }}>📅</Text>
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
                <Text style={{ fontSize: 18 }}>⏰</Text>
              </View>
              <View>
                <Text style={styles.detailLabel}>Laikas</Text>
                <Text style={styles.detailValue}>{params.time}</Text>
              </View>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <View style={[styles.detailIconCircle, { backgroundColor: "#FFF8F0" }]}>
                <Text style={{ fontSize: 18 }}>📍</Text>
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
    backgroundColor: Colors.light.tint,
    backgroundImage: `linear-gradient(90deg, ${Colors.light.tint}, ${Colors.light.funOrange}, ${Colors.light.funYellow}, ${Colors.light.funGreen}, ${Colors.light.funBlue}, ${Colors.light.funPurple})`,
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
