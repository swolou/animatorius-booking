import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Platform,
  Image,
  Modal,
  FlatList,
  Dimensions,
  Animated,
  Alert,
} from "react-native";
import { LongPressGestureHandler, State } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { API_BASE, apiFetch } from "@/lib/api";

function resolvePhotoUrl(url: string): string {
  if (url.startsWith("http")) return url;
  const domain = process.env.EXPO_PUBLIC_DOMAIN || "";
  if (domain) {
    return `https://${domain}${url}`;
  }
  return url;
}

type Character = {
  id: number;
  name: string;
  description: string;
  photoUrls: string[];
  createdAt: string;
};

type TimeSlot = {
  time: string;
  available: boolean;
  bookingId: number | null;
};

type BookedDate = {
  date: string;
  totalSlots: number;
  bookedSlots: number;
  blocked?: boolean;
};

const DAYS_LT = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];
const MONTHS_LT = [
  "Sausis", "Vasaris", "Kovas", "Balandis", "Gegužė", "Birželis",
  "Liepa", "Rugpjūtis", "Rugsėjis", "Spalis", "Lapkritis", "Gruodis",
];

const screenWidth = Dimensions.get("window").width;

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

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [photoModalCharacter, setPhotoModalCharacter] = useState<Character | null>(null);

  const { data: characters, isLoading: charsLoading } = useQuery<Character[]>({
    queryKey: ["characters"],
    queryFn: () => apiFetch("/characters"),
  });

  const { data: bookedDates } = useQuery<BookedDate[]>({
    queryKey: ["booked-dates", currentMonth.year, currentMonth.month + 1],
    queryFn: () =>
      apiFetch(`/booked-dates?year=${currentMonth.year}&month=${currentMonth.month + 1}`),
  });

  const { data: slots, isLoading: slotsLoading } = useQuery<TimeSlot[]>({
    queryKey: ["available-slots", selectedDate],
    queryFn: () => apiFetch(`/available-slots?date=${selectedDate}`),
    enabled: !!selectedDate,
  });

  const bookedDateMap = useMemo(() => {
    const map: Record<string, BookedDate> = {};
    bookedDates?.forEach((bd) => {
      map[bd.date] = bd;
    });
    return map;
  }, [bookedDates]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.year;
    const month = currentMonth.month;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = (firstDay.getDay() + 6) % 7;
    const daysInMonth = lastDay.getDate();

    const days: (number | null)[] = [];
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      days.push(d);
    }
    return days;
  }, [currentMonth]);

  const today = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, []);

  const prevMonth = useCallback(() => {
    setCurrentMonth((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { ...prev, month: prev.month - 1 };
    });
  }, []);

  const nextMonth = useCallback(() => {
    setCurrentMonth((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { ...prev, month: prev.month + 1 };
    });
  }, []);

  const handleDateSelect = useCallback((day: number) => {
    const dateStr = `${currentMonth.year}-${String(currentMonth.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (dateStr < today) return;
    setSelectedDate(dateStr);
    setSelectedTime(null);
  }, [currentMonth, today]);

  const handleBooking = useCallback(() => {
    if (!selectedDate || !selectedTime || !selectedCharacter) return;
    router.push({
      pathname: "/booking",
      params: {
        date: selectedDate,
        time: selectedTime,
        characterId: String(selectedCharacter.id),
        characterName: selectedCharacter.name,
      },
    });
  }, [selectedDate, selectedTime, selectedCharacter]);

  const canBook = selectedDate && selectedTime && selectedCharacter;

  const formatDisplayDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split("-");
    return `${MONTHS_LT[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
  };

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + (canBook ? 100 : 20) }]}
        showsVerticalScrollIndicator={false}
      >
        <LongPressGestureHandler
          minDurationMs={800}
          onHandlerStateChange={(e) => {
            if (e.nativeEvent.state === State.ACTIVE) {
              router.push("/admin");
            }
          }}
        >
          <View>
            <LinearGradient
              colors={[Colors.light.tint, "#FF8E8E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.header}
            >
              <View style={styles.headerRow}>
                <Text style={styles.headerTitle}>🎉 Registracija</Text>
                <Text style={styles.headerStars}>✨</Text>
              </View>
              <Text style={styles.headerSubtitle}>Pasirinkite personažą, dieną ir laiką 🎈</Text>
            </LinearGradient>
          </View>
        </LongPressGestureHandler>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎭 Personažai</Text>
          {charsLoading ? (
            <ActivityIndicator color={Colors.light.tint} style={styles.loader} />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.charactersRow}
            >
              {characters?.map((char) => (
                <BouncePress
                  key={char.id}
                  style={[
                    styles.characterCard,
                    selectedCharacter?.id === char.id && styles.characterCardSelected,
                  ]}
                  onPress={() => setSelectedCharacter(char)}
                >
                  <View style={[
                    styles.characterAvatar,
                    selectedCharacter?.id === char.id && styles.characterAvatarSelected,
                  ]}>
                    {char.photoUrls.length > 0 ? (
                      <Image
                        source={{ uri: resolvePhotoUrl(char.photoUrls[0]) }}
                        style={styles.characterImage}
                      />
                    ) : (
                      <Ionicons
                        name="person"
                        size={28}
                        color={selectedCharacter?.id === char.id ? Colors.light.backgroundWhite : Colors.light.tint}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.characterName,
                      selectedCharacter?.id === char.id && styles.characterNameSelected,
                    ]}
                    numberOfLines={2}
                  >
                    {char.name}
                  </Text>
                  {char.photoUrls.length > 0 && (
                    <Pressable
                      style={styles.photoButton}
                      onPress={(e) => {
                        e.stopPropagation?.();
                        setPhotoModalCharacter(char);
                        setPhotoModalVisible(true);
                      }}
                    >
                      <Feather name="image" size={14} color={Colors.light.accent} />
                    </Pressable>
                  )}
                </BouncePress>
              ))}
            </ScrollView>
          )}
          {selectedCharacter && (
            <View style={styles.characterInfo}>
              <Text style={styles.characterInfoName}>{selectedCharacter.name}</Text>
              <Text style={styles.characterInfoDesc}>{selectedCharacter.description}</Text>
              {selectedCharacter.photoUrls.length > 0 && (
                <Pressable
                  style={styles.viewPhotosBtn}
                  onPress={() => {
                    setPhotoModalCharacter(selectedCharacter);
                    setPhotoModalVisible(true);
                  }}
                >
                  <Feather name="image" size={16} color={Colors.light.accent} />
                  <Text style={styles.viewPhotosBtnText}>Peržiūrėti nuotraukas ({selectedCharacter.photoUrls.length})</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📅 Kalendorius</Text>
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <Pressable onPress={prevMonth} style={styles.calendarNavBtn}>
                <Feather name="chevron-left" size={22} color={Colors.light.text} />
              </Pressable>
              <Text style={styles.calendarMonth}>
                {MONTHS_LT[currentMonth.month]} {currentMonth.year}
              </Text>
              <Pressable onPress={nextMonth} style={styles.calendarNavBtn}>
                <Feather name="chevron-right" size={22} color={Colors.light.text} />
              </Pressable>
            </View>

            <View style={styles.calendarWeekDays}>
              {DAYS_LT.map((day) => (
                <Text key={day} style={styles.weekDay}>{day}</Text>
              ))}
            </View>

            <View style={styles.calendarGrid}>
              {calendarDays.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} style={styles.calendarCell} />;
                }
                const dateStr = `${currentMonth.year}-${String(currentMonth.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const isPast = dateStr < today;
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === today;
                const booked = bookedDateMap[dateStr];
                const isBlocked = booked?.blocked === true;
                const fullyBooked = !isBlocked && booked && booked.totalSlots > 0 && booked.bookedSlots >= booked.totalSlots;
                const isDisabled = isPast || !!fullyBooked;

                return (
                  <Pressable
                    key={dateStr}
                    style={[
                      styles.calendarCell,
                      isToday && styles.calendarCellToday,
                      isSelected && styles.calendarCellSelected,
                      isPast && styles.calendarCellPast,
                      (fullyBooked || isBlocked) && !isPast && styles.calendarCellFull,
                    ]}
                    onPress={() => {
                      if (isBlocked && !isPast) {
                        if (Platform.OS === "web") {
                          window.alert("Atsiprašome, šią dieną nedirbame 🎭");
                        } else {
                          Alert.alert("Atsiprašome 🎭", "Šią dieną nedirbame");
                        }
                        return;
                      }
                      if (!isDisabled) handleDateSelect(day);
                    }}
                    disabled={isDisabled}
                  >
                    <Text
                      style={[
                        styles.calendarDay,
                        isToday && styles.calendarDayToday,
                        isSelected && styles.calendarDaySelected,
                        isPast && styles.calendarDayPast,
                        (fullyBooked || isBlocked) && !isPast && styles.calendarDayFull,
                      ]}
                    >
                      {day}
                    </Text>
                    {booked && !isPast && !isBlocked && (
                      <View style={[
                        styles.bookingDot,
                        fullyBooked ? styles.bookingDotFull : styles.bookingDotPartial,
                      ]} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {selectedDate && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              ⏰ Laikas — {formatDisplayDate(selectedDate)}
            </Text>
            {slotsLoading ? (
              <ActivityIndicator color={Colors.light.tint} style={styles.loader} />
            ) : (
              <View style={styles.timeSlotsGrid}>
                {slots?.map((slot) => (
                  <BouncePress
                    key={slot.time}
                    style={[
                      styles.timeSlot,
                      !slot.available && styles.timeSlotBooked,
                      selectedTime === slot.time && slot.available && styles.timeSlotSelected,
                    ]}
                    onPress={() => slot.available && setSelectedTime(slot.time)}
                    disabled={!slot.available}
                  >
                    <Text
                      style={[
                        styles.timeSlotText,
                        !slot.available && styles.timeSlotTextBooked,
                        selectedTime === slot.time && slot.available && styles.timeSlotTextSelected,
                      ]}
                    >
                      {slot.time}
                    </Text>
                    {!slot.available && (
                      <Text style={styles.timeSlotLabel}>Užimta</Text>
                    )}
                  </BouncePress>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {canBook && (
        <View style={[styles.bottomBar, { paddingBottom: bottomInset + 12 }]}>
          <View style={styles.bookingSummary}>
            <Text style={styles.bookingSummaryText}>
              {selectedCharacter.name} — {formatDisplayDate(selectedDate)} {selectedTime}
            </Text>
          </View>
          <BouncePress
            onPress={handleBooking}
          >
            <LinearGradient
              colors={[Colors.light.tint, Colors.light.funPurple]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.bookButton}
            >
              <Text style={styles.bookButtonText}>🎪 Registruotis</Text>
            </LinearGradient>
          </BouncePress>
        </View>
      )}

      <Modal
        visible={photoModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setPhotoModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: bottomInset + 16 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{photoModalCharacter?.name}</Text>
              <Pressable onPress={() => setPhotoModalVisible(false)} style={styles.modalClose}>
                <Feather name="x" size={24} color={Colors.light.text} />
              </Pressable>
            </View>
            {photoModalCharacter && photoModalCharacter.photoUrls.length > 0 ? (
              <FlatList
                data={photoModalCharacter.photoUrls}
                keyExtractor={(item, index) => `${index}`}
                renderItem={({ item }) => (
                  <Image
                    source={{ uri: resolvePhotoUrl(item) }}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />
                )}
                contentContainerStyle={styles.modalImageList}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.noPhotos}>
                <Feather name="image" size={48} color={Colors.light.disabled} />
                <Text style={styles.noPhotosText}>Nuotraukų nėra</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 28,
    backgroundColor: Colors.light.tint,
    marginHorizontal: -20,
    marginTop: -20,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 34,
    fontFamily: "Inter_700Bold",
    color: Colors.light.backgroundWhite,
  },
  headerStars: {
    fontSize: 28,
  },
  headerSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.85)",
    marginTop: 6,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.light.text,
    marginBottom: 14,
  },
  loader: {
    marginVertical: 20,
  },
  charactersRow: {
    gap: 12,
    paddingRight: 20,
  },
  characterCard: {
    alignItems: "center",
    width: 100,
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    borderWidth: 2.5,
    borderColor: "transparent",
    shadowColor: Colors.light.funPurple,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  characterCardSelected: {
    borderColor: Colors.light.tint,
    backgroundColor: "#FFF0F0",
    shadowColor: Colors.light.tint,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  characterAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFE8E8",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  characterAvatarSelected: {
    backgroundColor: Colors.light.tint,
  },
  characterImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  characterName: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.light.text,
    textAlign: "center",
    marginTop: 6,
  },
  characterNameSelected: {
    color: Colors.light.tint,
    fontFamily: "Inter_600SemiBold",
  },
  photoButton: {
    marginTop: 4,
    padding: 4,
  },
  characterInfo: {
    marginTop: 12,
    padding: 16,
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  characterInfoName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
  },
  characterInfoDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
    marginTop: 4,
    lineHeight: 20,
  },
  viewPhotosBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    gap: 6,
  },
  viewPhotosBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.light.accent,
  },
  calendarCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.funBlue,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  calendarHeader: {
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
  calendarMonth: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
  },
  calendarWeekDays: {
    flexDirection: "row",
    marginBottom: 8,
  },
  weekDay: {
    flex: 1,
    textAlign: "center",
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarCell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  calendarCellToday: {},
  calendarCellSelected: {
    backgroundColor: Colors.light.funPurple,
    borderRadius: 20,
  },
  calendarCellPast: {
    opacity: 0.3,
  },
  calendarCellFull: {
    opacity: 0.5,
  },
  calendarDay: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.light.text,
  },
  calendarDayToday: {
    color: Colors.light.funPurple,
    fontFamily: "Inter_700Bold",
  },
  calendarDaySelected: {
    color: Colors.light.backgroundWhite,
    fontFamily: "Inter_700Bold",
  },
  calendarDayPast: {
    color: Colors.light.disabled,
  },
  calendarDayFull: {
    color: Colors.light.disabled,
  },
  bookingDot: {
    position: "absolute",
    bottom: 4,
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  bookingDotPartial: {
    backgroundColor: Colors.light.accent,
  },
  bookingDotFull: {
    backgroundColor: Colors.light.tint,
  },
  timeSlotsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  timeSlot: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: Colors.light.card,
    borderWidth: 2,
    borderColor: Colors.light.funBlue + "40",
    minWidth: 90,
    alignItems: "center",
    shadowColor: Colors.light.funBlue,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  timeSlotBooked: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
    shadowOpacity: 0,
  },
  timeSlotSelected: {
    backgroundColor: Colors.light.accent,
    borderColor: Colors.light.accent,
    shadowColor: Colors.light.accent,
    shadowOpacity: 0.2,
  },
  timeSlotText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
  },
  timeSlotTextBooked: {
    color: Colors.light.disabled,
  },
  timeSlotTextSelected: {
    color: Colors.light.backgroundWhite,
  },
  timeSlotLabel: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    color: Colors.light.disabled,
    marginTop: 2,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.light.backgroundWhite,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
  },
  bookingSummary: {
    marginBottom: 10,
  },
  bookingSummaryText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
  },
  bookButton: {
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
  bookButtonText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.light.backgroundWhite,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.light.backgroundWhite,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "85%",
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.light.text,
  },
  modalClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.background,
    alignItems: "center",
    justifyContent: "center",
  },
  modalImageList: {
    paddingHorizontal: 20,
    gap: 12,
  },
  modalImage: {
    width: "100%",
    height: 250,
    borderRadius: 12,
    backgroundColor: Colors.light.background,
  },
  noPhotos: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  noPhotosText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
  },
});
