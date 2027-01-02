import { useMemo } from "react";
import { useColorScheme } from "react-native";
import { usePreferences } from "./preferences";

/** Mêmes couleurs que l'espace de travail du site (globals.css), pour que l'on reconnaisse le même produit. */
const light = {
  page: "#F6F9FB",
  /** Verre : laisse deviner le fond lumineux. */
  card: "rgba(255, 255, 255, 0.78)",
  /** Reflet sur le bord du verre. */
  edge: "#FFFFFF",
  bar: "#F8FBFE",
  solid: "#FFFFFF",
  sunken: "#ECF3F8",
  text: "#0A1723",
  muted: "#556574",
  line: "#D9E3EC",
  primary: "#2563EB",
  onPrimary: "#FFFFFF",
  link: "#1D5FD0",
  tint: "#E4EDFD",
  accent: "#B45309",
  danger: "#BE123C",
  ok: "#047857",
  toast: "#ECFDF5",
  blueCard: "#F0F6FF", blueLine: "#BFDBFE", blueText: "#1E3A8A", blueValue: "#1D4ED8",
  greenCard: "#F0FDF7", greenLine: "#A7F3D0", greenText: "#064E3B", greenValue: "#047857",
  amberCard: "#FFFBEF", amberLine: "#FDE68A", amberText: "#78350F", amberValue: "#B45309",
  violetCard: "#F8F6FF", violetLine: "#DDD6FE", violetText: "#4C1D95", violetValue: "#6D28D9",
};

const dark: typeof light = {
  page: "#050E17",
  card: "rgba(20, 37, 58, 0.66)",
  edge: "rgba(148, 190, 235, 0.22)",
  bar: "#10202F",
  solid: "#0A1723",
  sunken: "#15273A",
  text: "#E5ECF1",
  muted: "#8FA1B0",
  line: "rgba(148, 180, 210, 0.18)",
  primary: "#2563EB",
  onPrimary: "#FFFFFF",
  link: "#6CB6FF",
  tint: "#10294A",
  accent: "#FBBF24",
  danger: "#FB7185",
  ok: "#6EE7B7",
  toast: "#06251C",
  blueCard: "#0B1B3A", blueLine: "#1E3A8A", blueText: "#DBEAFE", blueValue: "#BFDBFE",
  greenCard: "#06251F", greenLine: "#064E3B", greenText: "#D1FAE5", greenValue: "#A7F3D0",
  amberCard: "#241709", amberLine: "#78350F", amberText: "#FEF3C7", amberValue: "#FDE68A",
  violetCard: "#1A1236", violetLine: "#4C1D95", violetText: "#EDE9FE", violetValue: "#DDD6FE",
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
