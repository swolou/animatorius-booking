import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  Pressable,
  ActivityIndicator,
  Platform,
  Dimensions,
} from "react-native";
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

const screenWidth = Dimensions.get("window").width;

export default function CharacterDetailScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: character, isLoading } = useQuery<Character>({
    queryKey: ["character", id],
    queryFn: () => apiFetch(`/characters/${id}`),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: topInset }]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </View>
    );
  }

  if (!character) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: topInset }]}>
        <Feather name="alert-circle" size={48} color={Colors.light.disabled} />
        <Text style={styles.errorText}>Personažas nerastas</Text>
        <Pressable onPress={() => router.back()} style={styles.retryBtn}>
          <Text style={styles.retryBtnText}>Grįžti</Text>
        </Pressable>
      </View>
    );
  }

  const getImageUri = resolvePhotoUrl;

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={Colors.light.text} />
        </Pressable>
        <Text style={styles.topBarTitle}>{character.name}</Text>
        <View style={styles.backBtn} />
      </View>

      <FlatList
        data={character.photoUrls}
        keyExtractor={(item, index) => `photo-${index}`}
        ListHeaderComponent={
          <View style={styles.headerSection}>
            <View style={styles.characterAvatar}>
              {character.photoUrls.length > 0 ? (
                <Image
                  source={{ uri: getImageUri(character.photoUrls[0]) }}
                  style={styles.avatarImage}
                />
              ) : (
                <Ionicons name="person" size={48} color={Colors.light.tint} />
              )}
            </View>
            <Text style={styles.characterName}>{character.name}</Text>
            <Text style={styles.characterDesc}>{character.description}</Text>
            {character.photoUrls.length > 0 && (
              <Text style={styles.photosTitle}>
                Nuotraukos ({character.photoUrls.length})
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.photoContainer}>
            <Image
              source={{ uri: getImageUri(item) }}
              style={styles.photo}
              resizeMode="cover"
            />
          </View>
        )}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomInset + 20 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.noPhotos}>
            <Feather name="image" size={48} color={Colors.light.disabled} />
            <Text style={styles.noPhotosText}>Nuotraukų dar nėra</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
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
  headerSection: {
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  characterAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#FFE8E8",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 16,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  characterName: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: Colors.light.text,
    marginBottom: 8,
  },
  characterDesc: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  photosTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
    alignSelf: "flex-start",
    marginTop: 24,
    marginLeft: 0,
  },
  listContent: {
    paddingHorizontal: 20,
  },
  photoContainer: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: "hidden",
  },
  photo: {
    width: "100%",
    height: 250,
    borderRadius: 12,
    backgroundColor: Colors.light.border,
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
  errorText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.light.textSecondary,
    marginTop: 12,
  },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.light.tint,
  },
  retryBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.backgroundWhite,
  },
});
