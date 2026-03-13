import { Platform } from "react-native";

const domain = process.env.EXPO_PUBLIC_DOMAIN || "";

function getBaseUrl(): string {
  if (Platform.OS === "web") {
    return "/api";
  }
  if (!domain) {
    return "/api";
  }
  return `https://${domain}/api`;
}

export const API_BASE = getBaseUrl();

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: "Unknown error" }));
    throw new Error(body.message || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}
