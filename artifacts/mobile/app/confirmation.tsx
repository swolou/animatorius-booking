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

      <View style={styles.content}>
        <View style={styles.successIcon}>
          <Ionicons name="checkmark" size={48} color={Colors.light.backgroundWhite} />
        </View>

        <Text style={styles.title}>Registracija sėkminga!</Text>
        <Text style={styles.subtitle}>
          {params.clientName}, jūsų registracija patvirtinta.
        </Text>

        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Feather name="user" size={18} color={Colors.light.tint} />
            <View>
              <Text style={styles.detailLabel}>Personažas</Text>
              <Text style={styles.detailValue}>{params.characterName}</Text>
            </View>
          </View>
          <View style={styles.detailDivider} />
          <View style={styles.detailRow}>
            <Feather name="calendar" size={18} color={Colors.light.accent} />
            <View>
              <Text style={styles.detailLabel}>Data</Text>
              <Text style={styles.detailValue}>
                {params.date ? formatDisplayDate(params.date) : ""}
              </Text>
            </View>
          </View>
          <View style={styles.detailDivider} />
          <View style={styles.detailRow}>
            <Feather name="clock" size={18} color={Colors.light.success} />
            <View>
              <Text style={styles.detailLabel}>Laikas</Text>
              <Text style={styles.detailValue}>{params.time}</Text>
            </View>
          </View>
          <View style={styles.detailDivider} />
          <View style={styles.detailRow}>
            <Feather name="map-pin" size={18} color={Colors.light.tint} />
            <View>
              <Text style={styles.detailLabel}>Adresas</Text>
              <Text style={styles.detailValue}>{params.clientAddress}</Text>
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
        <Feather name="home" size={18} color={Colors.light.backgroundWhite} />
        <Text style={styles.homeButtonText}>Grįžti į pradžią</Text>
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
  successIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.light.success,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    shadowColor: Colors.light.success,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: Colors.light.text,
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginBottom: 32,
  },
  detailsCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 20,
    width: "100%",
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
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
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  homeButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  homeButtonText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.backgroundWhite,
  },
});
