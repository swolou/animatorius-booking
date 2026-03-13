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
  ScrollView,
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

const DAY_HEADERS = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];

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
type AdminTab = "bookings" | "calendar";

function formatDisplayDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return `${MONTHS_LT[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function BlockedDatesCalendar() {
  const queryClient = useQueryClient();
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1);

  const { data: blockedDates, isLoading } = useQuery<{ date: string; reason: string | null }[]>({
    queryKey: ["blocked-dates", calYear, calMonth],
    queryFn: () => apiFetch(`/blocked-dates?year=${calYear}&month=${calMonth}`),
  });

  const blockedSet = useMemo(() => {
    if (!blockedDates) return new Set<string>();
    return new Set(blockedDates.map((b) => b.date));
  }, [blockedDates]);

  const blockMutation = useMutation({
    mutationFn: (date: string) =>
      apiFetch("/blocked-dates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date }),
      }),
    onSuccess: () => {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      queryClient.invalidateQueries({ queryKey: ["blocked-dates"] });
    },
  });

  const unblockMutation = useMutation({
    mutationFn: (date: string) =>
      apiFetch(`/blocked-dates/${date}`, { method: "DELETE" }),
    onSuccess: () => {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      queryClient.invalidateQueries({ queryKey: ["blocked-dates"] });
    },
  });

  const handleToggle = (dateStr: string) => {
    if (blockMutation.isPending || unblockMutation.isPending) return;
    if (blockedSet.has(dateStr)) {
      unblockMutation.mutate(dateStr);
    } else {
      blockMutation.mutate(dateStr);
    }
  };

  const prevMonth = () => {
    if (calMonth === 1) {
      setCalMonth(12);
      setCalYear(calYear - 1);
    } else {
      setCalMonth(calMonth - 1);
    }
  };

  const nextMonth = () => {
    if (calMonth === 12) {
      setCalMonth(1);
      setCalYear(calYear + 1);
    } else {
      setCalMonth(calMonth + 1);
    }
  };

  const daysInMonth = new Date(calYear, calMonth, 0).getDate();
  const firstDayOfWeek = new Date(calYear, calMonth - 1, 1).getDay();
  const startOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
  const todayStr = toDateStr(now);

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <ScrollView style={styles.calendarContainer} contentContainerStyle={styles.calendarContent}>
      <Text style={styles.calendarHint}>Paspauskite ant dienos, kad ją užblokuotumėte arba atblokuotumėte</Text>

      <View style={styles.calendarCard}>
        <View style={styles.calendarNav}>
          <Pressable onPress={prevMonth} style={styles.calendarNavBtn}>
            <Feather name="chevron-left" size={20} color={Colors.light.text} />
          </Pressable>
          <Text style={styles.calendarNavTitle}>
            {MONTHS_LT[calMonth - 1]} {calYear}
          </Text>
          <Pressable onPress={nextMonth} style={styles.calendarNavBtn}>
            <Feather name="chevron-right" size={20} color={Colors.light.text} />
          </Pressable>
        </View>

        <View style={styles.calendarDayHeaders}>
          {DAY_HEADERS.map((h) => (
            <Text key={h} style={styles.calendarDayHeader}>{h}</Text>
          ))}
        </View>

        {isLoading ? (
          <ActivityIndicator color={Colors.light.tint} style={{ padding: 40 }} />
        ) : (
          <View style={styles.calendarGrid}>
            {cells.map((day, i) => {
              if (day === null) {
                return <View key={`e-${i}`} style={styles.calendarCellEmpty} />;
              }
              const ds = `${calYear}-${String(calMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const isBlocked = blockedSet.has(ds);
              const isToday = ds === todayStr;
              const isPast = ds < todayStr;

              return (
                <Pressable
                  key={ds}
                  style={[
                    styles.calendarCell,
                    isBlocked && styles.calendarCellBlocked,
                    isToday && !isBlocked && styles.calendarCellToday,
                    isPast && !isBlocked && styles.calendarCellPast,
                  ]}
                  onPress={() => handleToggle(ds)}
                >
                  <Text style={[
                    styles.calendarCellText,
                    isBlocked && styles.calendarCellTextBlocked,
                    isToday && !isBlocked && styles.calendarCellTextToday,
                    isPast && !isBlocked && styles.calendarCellTextPast,
                  ]}>
                    {day}
                  </Text>
                  {isBlocked && (
                    <Feather name="x" size={10} color="#fff" style={styles.blockedX} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#EF4444" }]} />
          <Text style={styles.legendText}>Užblokuota</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.light.accent }]} />
          <Text style={styles.legendText}>Šiandien</Text>
        </View>
      </View>

      {blockedDates && blockedDates.length > 0 && (
        <View style={styles.blockedList}>
          <Text style={styles.blockedListTitle}>Užblokuotos dienos šį mėnesį:</Text>
          {blockedDates
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((bd) => (
              <View key={bd.date} style={styles.blockedListItem}>
                <View style={styles.blockedListLeft}>
                  <View style={[styles.legendDot, { backgroundColor: "#EF4444" }]} />
                  <Text style={styles.blockedListDate}>{formatDisplayDate(bd.date)}</Text>
                </View>
                <Pressable
                  style={({ pressed }) => [styles.unblockBtn, pressed && { opacity: 0.6 }]}
                  onPress={() => unblockMutation.mutate(bd.date)}
                >
                  <Feather name="unlock" size={14} color={Colors.light.accent} />
                </Pressable>
              </View>
            ))}
        </View>
      )}
    </ScrollView>
  );
}

export default function AdminScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<AdminTab>("bookings");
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
    enabled: activeTab === "bookings",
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

  const handleConfirm = useCallback((booking: Booking) => {
    if (Platform.OS === "web") {
      if (window.confirm(`Patvirtinti registraciją?\n\n${booking.clientName}\n${formatDisplayDate(booking.date)} ${booking.time}\n${booking.characterName}`)) {
        confirmMutation.mutate(booking.id);
      }
    } else {
      Alert.alert(
        "Patvirtinti registraciją?",
        `${booking.clientName}\n${formatDisplayDate(booking.date)} ${booking.time}\n${booking.characterName}`,
        [
          { text: "Atšaukti", style: "cancel" },
          { text: "Patvirtinti", onPress: () => confirmMutation.mutate(booking.id) },
        ]
      );
    }
  }, [confirmMutation]);

  const handleReject = useCallback((booking: Booking) => {
    if (Platform.OS === "web") {
      if (window.confirm(`Atmesti registraciją?\n\n${booking.clientName}\n${formatDisplayDate(booking.date)} ${booking.time}\n${booking.characterName}`)) {
        rejectMutation.mutate(booking.id);
      }
    } else {
      Alert.alert(
        "Atmesti registraciją?",
        `${booking.clientName}\n${formatDisplayDate(booking.date)} ${booking.time}\n${booking.characterName}`,
        [
          { text: "Atšaukti", style: "cancel" },
          { text: "Atmesti", style: "destructive", onPress: () => rejectMutation.mutate(booking.id) },
        ]
      );
    }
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
          { text: "Ištrinti", style: "destructive", onPress: () => deleteMutation.mutate(booking.id) },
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
    <View style={[styles.container, { paddingTop: topInset, paddingBottom: bottomInset }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={Colors.light.text} />
        </Pressable>
        <Text style={styles.topBarTitle}>Administravimas</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.tabRow}>
        <Pressable
          style={[styles.tabBtn, activeTab === "bookings" && styles.tabBtnActive]}
          onPress={() => setActiveTab("bookings")}
        >
          <Feather name="list" size={16} color={activeTab === "bookings" ? "#fff" : Colors.light.textSecondary} />
          <Text style={[styles.tabBtnText, activeTab === "bookings" && styles.tabBtnTextActive]}>
            Registracijos
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, activeTab === "calendar" && styles.tabBtnActive]}
          onPress={() => setActiveTab("calendar")}
        >
          <Feather name="calendar" size={16} color={activeTab === "calendar" ? "#fff" : Colors.light.textSecondary} />
          <Text style={[styles.tabBtnText, activeTab === "calendar" && styles.tabBtnTextActive]}>
            Laisvos dienos
          </Text>
        </Pressable>
      </View>

      {activeTab === "bookings" ? (
        <>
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
              contentContainerStyle={styles.list}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={refetch}
                  tintColor={Colors.light.tint}
                />
              }
            />
          )}
        </>
      ) : (
        <BlockedDatesCalendar />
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
  tabRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.tint,
  },
  tabBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
  },
  tabBtnTextActive: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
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
  calendarContainer: {
    flex: 1,
  },
  calendarContent: {
    padding: 16,
  },
  calendarHint: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginBottom: 16,
  },
  calendarCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 16,
  },
  calendarNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  calendarNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.background,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarNavTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
  },
  calendarDayHeaders: {
    flexDirection: "row",
    marginBottom: 8,
  },
  calendarDayHeader: {
    width: "14.28%",
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarCellEmpty: {
    width: "14.28%",
    aspectRatio: 1,
  },
  calendarCell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  calendarCellBlocked: {
    backgroundColor: "#EF4444",
    borderRadius: 20,
  },
  calendarCellToday: {
    backgroundColor: Colors.light.accent + "30",
    borderRadius: 20,
  },
  calendarCellPast: {
    opacity: 0.35,
  },
  calendarCellText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.light.text,
  },
  calendarCellTextBlocked: {
    color: "#fff",
    fontFamily: "Inter_700Bold",
  },
  calendarCellTextToday: {
    color: Colors.light.accent,
    fontFamily: "Inter_700Bold",
  },
  calendarCellTextPast: {
    color: Colors.light.textSecondary,
  },
  blockedX: {
    position: "absolute",
    top: 4,
    right: 4,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    marginTop: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
  },
  blockedList: {
    marginTop: 20,
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 16,
  },
  blockedListTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
    marginBottom: 12,
  },
  blockedListItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  blockedListLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  blockedListDate: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.light.text,
  },
  unblockBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.accent + "20",
    alignItems: "center",
    justifyContent: "center",
  },
});
