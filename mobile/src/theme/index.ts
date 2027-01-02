import { useMemo } from "react";
import { useColorScheme } from "react-native";
import { usePreferences } from "./preferences";

/** Marine et orange viennent du logo KSM / YowSpare. L'orange est réservé à ce qui demande une action. */
const light = {
  bar: "#12264D",
  onBar: "#FFFFFF",
  onBarMuted: "#B4C0DA",
  label: "#12264D",
  page: "#FFFFFF",
  sunken: "#F1F4F8",
  text: "#16203A",
  muted: "#56627A",
  line: "#D8DEE8",
  primary: "#12264D",
  onPrimary: "#FFFFFF",
  accent: "#D9430D",
  danger: "#B3211B",
  ok: "#1D6B45",
  onOk: "#FFFFFF",
};

const dark: typeof light = {
  bar: "#0E1A33",
  onBar: "#F2F5FB",
  onBarMuted: "#94A3C3",
  label: "#2B4273",
  page: "#0A1222",
  sunken: "#131F38",
  text: "#E9EDF6",
  muted: "#9AA7C0",
  line: "#25334F",
  primary: "#DDE5F6",
  onPrimary: "#0E1A33",
  accent: "#FF8354",
  danger: "#FF8A80",
  ok: "#7BCBA0",
  onOk: "#0A1222",
};

export type Colors = typeof light;

export const fonts = { regular: "Roboto-Regular", medium: "Roboto-Medium", bold: "Roboto-Bold" };

export const useTheme = () => {
  const choice = usePreferences((state) => state.theme);
  const system = useColorScheme();
  const isDark = (choice === "system" ? system : choice) === "dark";
  return { colors: isDark ? dark : light, isDark };
};

/** Feuille de styles recalculée seulement quand le thème change. */
export const createStyles =
  <T>(build: (colors: Colors) => T) =>
  () => {
    const { colors } = useTheme();
    return useMemo(() => build(colors), [colors]);
  };
