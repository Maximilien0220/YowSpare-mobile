import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

export type Lang = "fr" | "en";
export type ThemeChoice = "system" | "light" | "dark";

const KEY = "yowspare.preferences";

const deviceLang = (): Lang => (Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith("en") ? "en" : "fr");

export const usePreferences = create<{ lang: Lang; theme: ThemeChoice }>()(() => ({ lang: deviceLang(), theme: "system" }));

export async function loadPreferences() {
  const raw = await AsyncStorage.getItem(KEY).catch(() => null);
  if (raw) usePreferences.setState(JSON.parse(raw) as { lang: Lang; theme: ThemeChoice });
}

export async function savePreferences(patch: Partial<{ lang: Lang; theme: ThemeChoice }>) {
  usePreferences.setState(patch);
  const { lang, theme } = usePreferences.getState();
  await AsyncStorage.setItem(KEY, JSON.stringify({ lang, theme }));
}
