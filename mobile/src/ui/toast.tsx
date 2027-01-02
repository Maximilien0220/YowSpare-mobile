import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { create } from "zustand";
import { createStyles, fonts, type Colors } from "@/theme";
import { Text } from "./kit";

const useToast = create<{ text: string | null; id: number }>()(() => ({ text: null, id: 0 }));

export const showToast = (text: string) => useToast.setState((state) => ({ text, id: state.id + 1 }));

export const Toast = () => {
  const { text, id } = useToast();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(() => useToast.setState({ text: null }), 4_000);
    return () => clearTimeout(timer);
  }, [text, id]);
  if (!text) return null;
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.toast, { top: insets.top + 64 }]}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
};

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    toast: { position: "absolute", left: 16, right: 16, padding: 16, borderRadius: 8, borderWidth: 1, borderColor: c.greenLine, backgroundColor: c.toast, elevation: 6 },
    text: { color: c.ok, fontFamily: fonts.medium },
  }),
);
