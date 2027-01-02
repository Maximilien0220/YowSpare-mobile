import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { create } from "zustand";
import { createStyles, fonts, type Colors } from "@/theme";
import { Text } from "./kit";
import { Reveal } from "./motion";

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
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.place, { top: insets.top + 64 }]}>
      <Reveal key={id} from={-24} style={styles.toast}>
        <Text style={styles.text}>{text}</Text>
      </Reveal>
    </View>
  );
};

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    place: { position: "absolute", left: 16, right: 16 },
    toast: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: c.greenLine, backgroundColor: c.toast, elevation: 6 },
    text: { color: c.ok, fontFamily: fonts.medium },
  }),
);
