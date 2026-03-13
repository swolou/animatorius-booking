import { Feather } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  Platform,
  ScrollView,
  Animated,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { apiFetch } from "@/lib/api";

const MONTHS_LT = [
  "Sausis", "Vasaris", "Kovas", "Balandis", "Gegužė", "Birželis",
  "Liepa", "Rugpjūtis", "Rugsėjis", "Spalis", "Lapkritis", "Gruodis",
];

function BouncePress({ children, onPress, style, disabled }: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: any;
  disabled?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.92, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 12, bounciness: 14 }).start();
  };
  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} disabled={disabled}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export default function BookingScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const params = useLocalSearchParams<{
    date: string;
    time: string;
    characterId: string;
    characterName: string;
  }>();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      return apiFetch("/bookings", {
        method: "POST",
        body: JSON.stringify({
          date: params.date,
          time: params.time,
          characterId: parseInt(params.characterId || "0"),
          clientName: name.trim(),
          clientPhone: phone.trim(),
          clientEmail: email.trim(),
          clientAddress: address.trim(),
        }),
      });
    },
    onSuccess: () => {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      queryClient.invalidateQueries({ queryKey: ["available-slots"] });
      queryClient.invalidateQueries({ queryKey: ["booked-dates"] });
      router.replace({
        pathname: "/confirmation",
        params: {
          characterName: params.characterName,
          date: params.date,
          time: params.time,
          clientName: name.trim(),
          clientAddress: address.trim(),
        },
      });
    },
    onError: (error: Error) => {
      Alert.alert("Klaida", error.message || "Nepavyko užregistruoti");
    },
  });

  const formatDisplayDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split("-");
    return `${MONTHS_LT[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
  };

  const isValid = name.trim().length >= 2 && phone.trim().length >= 6 && address.trim().length >= 5 && email.trim().includes("@");

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={Colors.light.text} />
        </Pressable>
        <Text style={styles.topBarTitle}>🎪 Registracija</Text>
        <View style={styles.backBtn} />
      </View>

      <KeyboardAwareScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + 20 }]}
        bottomOffset={40}
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryIconCircle}>
              <Feather name="user" size={18} color={Colors.light.tint} />
            </View>
            <View>
              <Text style={styles.summaryLabel}>Personažas</Text>
              <Text style={styles.summaryValue}>{params.characterName}</Text>
            </View>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <View style={styles.summaryIconCircle}>
              <Feather name="calendar" size={18} color={Colors.light.accent} />
            </View>
            <View>
              <Text style={styles.summaryLabel}>Data</Text>
              <Text style={styles.summaryValue}>{params.date ? formatDisplayDate(params.date) : ""}</Text>
            </View>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <View style={styles.summaryIconCircle}>
              <Feather name="clock" size={18} color={Colors.light.success} />
            </View>
            <View>
              <Text style={styles.summaryLabel}>Laikas</Text>
              <Text style={styles.summaryValue}>{params.time}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.formTitle}>📋 Jūsų kontaktai</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Vardas *</Text>
          <View style={styles.inputContainer}>
            <Feather name="user" size={18} color={Colors.light.textSecondary} />
            <TextInput
              style={styles.input}
              placeholder="Jūsų vardas"
              placeholderTextColor={Colors.light.disabled}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Telefonas *</Text>
          <View style={styles.inputContainer}>
            <Feather name="phone" size={18} color={Colors.light.textSecondary} />
            <TextInput
              style={styles.input}
              placeholder="+370 600 00000"
              placeholderTextColor={Colors.light.disabled}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Adresas *</Text>
          <View style={styles.inputContainer}>
            <Feather name="map-pin" size={18} color={Colors.light.textSecondary} />
            <TextInput
              style={styles.input}
              placeholder="Renginio adresas"
              placeholderTextColor={Colors.light.disabled}
              value={address}
              onChangeText={setAddress}
              autoCapitalize="sentences"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>El. paštas *</Text>
          <View style={[styles.inputContainer, email.length > 0 && !email.trim().includes("@") && styles.inputError]}>
            <Feather name="mail" size={18} color={Colors.light.textSecondary} />
            <TextInput
              style={styles.input}
              placeholder="el@pastas.lt"
              placeholderTextColor={Colors.light.disabled}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          {email.length > 0 && !email.trim().includes("@") && (
            <Text style={styles.errorText}>Įveskite teisingą el. pašto adresą</Text>
          )}
        </View>

        <BouncePress
          onPress={() => isValid && !mutation.isPending && mutation.mutate()}
          disabled={!isValid || mutation.isPending}
        >
          <LinearGradient
            colors={isValid ? [Colors.light.tint, Colors.light.funPurple] : [Colors.light.disabled, Colors.light.disabled]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.submitButton}
          >
            {mutation.isPending ? (
              <ActivityIndicator color={Colors.light.backgroundWhite} />
            ) : (
              <Text style={styles.submitButtonText}>🎉 Patvirtinti registraciją</Text>
            )}
          </LinearGradient>
        </BouncePress>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    alignItems: "center",
    justifyContent: "center",
  },
  topBarTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  summaryCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    marginBottom: 28,
    borderLeftWidth: 4,
    borderLeftColor: Colors.light.funPurple,
    shadowColor: Colors.light.funPurple,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  summaryIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.background,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
  },
  summaryValue: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
    marginTop: 1,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 14,
  },
  formTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    paddingHorizontal: 14,
    gap: 10,
  },
  inputError: {
    borderColor: "#FF6B6B",
  },
  errorText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#FF6B6B",
    marginTop: 4,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.light.text,
    paddingVertical: 14,
  },
  submitButton: {
    borderRadius: 20,
    paddingVertical: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  submitButtonText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: Colors.light.backgroundWhite,
  },
});
