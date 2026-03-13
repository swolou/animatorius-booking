import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
  FlatList,
  Alert,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { apiFetch } from "@/lib/api";

type Booking = {
  id: number;
  date: string;
  time: string;
  characterId: number;
  characterName: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  clientAddress: string;
  status: string;
  createdAt: string;
};

const MONTHS_LT = [
  "Sausis", "Vasaris", "Kovas", "Balandis", "Gegužė", "Birželis",
  "Liepa", "Rugpjūtis", "Rugsėjis", "Spalis", "Lapkritis", "Gruodis",
];

const STATUS_LABELS: Record<string, string> = {
  pending: "Laukiama",
  confirmed: "Patvirtinta",
  rejected: "Atmesta",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "#F59E0B",
  confirmed: "#10B981",
  rejected: "#EF4444",
};

const STATUS_BG: Record<string, string> = {
  pending: "#FEF3C7",
  confirmed: "#D1FAE5",
  rejected: "#FEE2E2",
};

type StatusFilter = "all" | "pending" | "confirmed" | "rejected";

function formatDisplayDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return `${MONTHS_LT[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function AdminScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dateFilter, setDateFilter] = useState<string | null>(null);

  const now = new Date();
  const todayStr = toDateStr(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = toDateStr(tomorrow);
  const weekStr = "__week__";

  const buildQuery = () => {
    const params: string[] = [];
    if (statusFilter !== "all") params.push(`status=${statusFilter}`);
    if (dateFilter && dateFilter !== weekStr) params.push(`date=${dateFilter}`);
    return params.length > 0 ? `?${params.join("&")}` : "";
  };

  const { data: rawBookings, isLoading, refetch, isRefetching } = useQuery<Booking[]>({
    queryKey: ["admin-bookings", statusFilter, dateFilter],
    queryFn: () => apiFetch(`/bookings${buildQuery()}`),
  });

  const bookings = useMemo(() => {
    if (!rawBookings) return undefined;
    if (dateFilter !== weekStr) return rawBookings;
    const endOfWeek = new Date(now);
    endOfWeek.setDate(endOfWeek.getDate() + 7);
    const endStr = toDateStr(endOfWeek);
    return rawBookings.filter((b) => b.date >= todayStr && b.date <= endStr);
  }, [rawBookings, dateFilter, todayStr]);

  const confirmMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/bookings/${id}/confirm`, { method: "PATCH" }),
    onSuccess: () => {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
    },
    onError: (error: Error) => {
      Alert.alert("Klaida", error.message);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/bookings/${id}/reject`, { method: "PATCH" }),
    onSuccess: () => {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
    },
    onError: (error: Error) => {
      Alert.alert("Klaida", error.message);
    },
  });

  const handleConfirm = useCallback((booking: Booking) => {
    Alert.alert(
      "Patvirtinti registraciją?",
      `${booking.clientName}\n${formatDisplayDate(booking.date)} ${booking.time}\n${booking.characterName}`,
      [
        { text: "Atšaukti", style: "cancel" },
        {
          text: "Patvirtinti",
          onPress: () => confirmMutation.mutate(booking.id),
        },
      ]
    );
  }, [confirmMutation]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/bookings/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
    },
    onError: (error: Error) => {
      Alert.alert("Klaida", error.message);
    },
  });

  const handleReject = useCallback((booking: Booking) => {
    Alert.alert(
      "Atmesti registraciją?",
      `${booking.clientName}\n${formatDisplayDate(booking.date)} ${booking.time}\n${booking.characterName}`,
      [
        { text: "Atšaukti", style: "cancel" },
        {
          text: "Atmesti",
          style: "destructive",
          onPress: () => rejectMutation.mutate(booking.id),
        },
      ]
    );
  }, [rejectMutation]);

  const handleDelete = useCallback((booking: Booking) => {
    const msg = `${booking.clientName}\n${formatDisplayDate(booking.date)} ${booking.time}\n${booking.characterName}`;
    if (Platform.OS === "web") {
      if (window.confirm(`Ištrinti registraciją?\n\n${msg}`)) {
        deleteMutation.mutate(booking.id);
      }
    } else {
      Alert.alert(
        "Ištrinti registraciją?",
        msg,
        [
          { text: "Atšaukti", style: "cancel" },
          {
            text: "Ištrinti",
            style: "destructive",
            onPress: () => deleteMutation.mutate(booking.id),
          },
        ]
      );
    }
  }, [deleteMutation]);

  const sortedBookings = useMemo(() => {
    if (!bookings) return [];
    return [...bookings].sort((a, b) => {
      const statusOrder: Record<string, number> = { pending: 0, confirmed: 1, rejected: 2 };
      const sa = statusOrder[a.status] ?? 3;
      const sb = statusOrder[b.status] ?? 3;
      if (sa !== sb) return sa - sb;
      if (a.date !== b.date) return a.date > b.date ? -1 : 1;
      return a.time > b.time ? -1 : 1;
    });
  }, [bookings]);

  const renderBooking = useCallback(({ item }: { item: Booking }) => {
    const isPending = item.status === "pending";
    const statusColor = STATUS_COLORS[item.status] || "#6B7280";
    const statusBg = STATUS_BG[item.status] || "#F3F4F6";

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {STATUS_LABELS[item.status] || item.status}
            </Text>
          </View>
          <View style={styles.cardHeaderRight}>
            <Text style={styles.cardDate}>
              {formatDisplayDate(item.date)} {item.time}
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.deleteBtn,
                pressed && styles.deleteBtnPressed,
              ]}
              onPress={() => handleDelete(item)}
              disabled={deleteMutation.isPending}
            >
              <Feather name="trash-2" size={16} color="#EF4444" />
            </Pressable>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <Feather name="user" size={14} color={Colors.light.tint} />
            <Text style={styles.infoLabel}>Personažas:</Text>
            <Text style={styles.infoValue}>{item.characterName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="user" size={14} color={Colors.light.textSecondary} />
            <Text style={styles.infoLabel}>Klientas:</Text>
            <Text style={styles.infoValue}>{item.clientName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="phone" size={14} color={Colors.light.textSecondary} />
            <Text style={styles.infoLabel}>Telefonas:</Text>
            <Text style={styles.infoValue}>{item.clientPhone}</Text>
          </View>
          {item.clientEmail && (
            <View style={styles.infoRow}>
              <Feather name="mail" size={14} color={Colors.light.textSecondary} />
              <Text style={styles.infoLabel}>El. paštas:</Text>
              <Text style={styles.infoValue}>{item.clientEmail}</Text>
            </View>
          )}
          <View style={styles.infoRow}>
            <Feather name="map-pin" size={14} color={Colors.light.textSecondary} />
            <Text style={styles.infoLabel}>Adresas:</Text>
            <Text style={styles.infoValue}>{item.clientAddress}</Text>
          </View>
        </View>

        {isPending && (
          <View style={styles.cardActions}>
            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                styles.confirmBtn,
                pressed && styles.actionBtnPressed,
              ]}
              onPress={() => handleConfirm(item)}
              disabled={confirmMutation.isPending || rejectMutation.isPending}
            >
              <Feather name="check" size={16} color="#fff" />
              <Text style={styles.actionBtnText}>Patvirtinti</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                styles.rejectBtn,
                pressed && styles.actionBtnPressed,
              ]}
              onPress={() => handleReject(item)}
              disabled={confirmMutation.isPending || rejectMutation.isPending}
            >
              <Feather name="x" size={16} color="#fff" />
              <Text style={styles.actionBtnText}>Atmesti</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  }, [handleConfirm, handleReject, handleDelete, confirmMutation.isPending, rejectMutation.isPending, deleteMutation.isPending]);

  const filterButtons: { key: StatusFilter; label: string }[] = [
    { key: "all", label: "Visos" },
    { key: "pending", label: "Laukiama" },
    { key: "confirmed", label: "Patvirtinta" },
    { key: "rejected", label: "Atmesta" },
  ];

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={Colors.light.text} />
        </Pressable>
        <Text style={styles.topBarTitle}>Registracijos</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.filterRow}>
        {filterButtons.map((f) => (
          <Pressable
            key={f.key}
            style={[
              styles.filterBtn,
              statusFilter === f.key && styles.filterBtnActive,
            ]}
            onPress={() => setStatusFilter(f.key)}
          >
            <Text
              style={[
                styles.filterBtnText,
                statusFilter === f.key && styles.filterBtnTextActive,
              ]}
            >
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.dateFilterRow}>
        <Pressable
          style={[styles.dateFilterBtn, !dateFilter && styles.dateFilterBtnActive]}
          onPress={() => setDateFilter(null)}
        >
          <Feather name="calendar" size={14} color={!dateFilter ? "#fff" : Colors.light.textSecondary} />
          <Text style={[styles.dateFilterText, !dateFilter && styles.dateFilterTextActive]}>
            Visos datos
          </Text>
        </Pressable>
        <Pressable
          style={[styles.dateFilterBtn, dateFilter === todayStr && styles.dateFilterBtnActive]}
          onPress={() => setDateFilter(todayStr)}
        >
          <Text style={[styles.dateFilterText, dateFilter === todayStr && styles.dateFilterTextActive]}>
            Šiandien
          </Text>
        </Pressable>
        <Pressable
          style={[styles.dateFilterBtn, dateFilter === tomorrowStr && styles.dateFilterBtnActive]}
          onPress={() => setDateFilter(tomorrowStr)}
        >
          <Text style={[styles.dateFilterText, dateFilter === tomorrowStr && styles.dateFilterTextActive]}>
            Rytoj
          </Text>
        </Pressable>
        <Pressable
          style={[styles.dateFilterBtn, dateFilter === weekStr && styles.dateFilterBtnActive]}
          onPress={() => setDateFilter(dateFilter === weekStr ? null : weekStr)}
        >
          <Text style={[styles.dateFilterText, dateFilter === weekStr && styles.dateFilterTextActive]}>
            Šią savaitę
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.light.tint} size="large" />
        </View>
      ) : sortedBookings.length === 0 ? (
        <View style={styles.center}>
          <Feather name="inbox" size={48} color={Colors.light.disabled} />
          <Text style={styles.emptyText}>Registracijų nėra</Text>
        </View>
      ) : (
        <FlatList
          data={sortedBookings}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderBooking}
          contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 20 }]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={Colors.light.tint}
            />
          }
        />
      )}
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
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  filterBtnActive: {
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.tint,
  },
  filterBtnText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
  },
  filterBtnTextActive: {
    color: Colors.light.backgroundWhite,
    fontFamily: "Inter_600SemiBold",
  },
  dateFilterRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  dateFilterBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 4,
  },
  dateFilterBtnActive: {
    backgroundColor: Colors.light.accent,
    borderColor: Colors.light.accent,
  },
  dateFilterText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
  },
  dateFilterTextActive: {
    color: Colors.light.backgroundWhite,
    fontFamily: "Inter_600SemiBold",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.light.disabled,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  cardHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardDate: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtnPressed: {
    opacity: 0.6,
  },
  cardBody: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 6,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
    width: 80,
  },
  infoValue: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.light.text,
    flex: 1,
  },
  cardActions: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 6,
  },
  actionBtnPressed: {
    opacity: 0.7,
  },
  confirmBtn: {
    backgroundColor: "#10B981",
  },
  rejectBtn: {
    backgroundColor: "#EF4444",
  },
  actionBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
