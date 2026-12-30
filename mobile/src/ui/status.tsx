import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import { useSession } from "@/features/session/store";
import { useText } from "@/i18n";
import { createStyles, fonts, type Colors } from "@/theme";
import { Text } from "./kit";

export const useOnline = () =>
  useSyncExternalStore(
    (notify) => onlineManager.subscribe(notify),
    () => onlineManager.isOnline(),
    () => true,
  );

/** Rappelle en permanence que l'on regarde un exemple, ou un relevé qui n'est plus à jour. */
export const StatusStrip = () => {
  const styles = useStyles();
  const { t } = useText();
  const demo = useSession((state) => state.demo);
  const online = useOnline();
  const text = demo ? t("common.demo") : online ? null : t("common.offline");
  if (!text) return null;
  return (
    <View style={styles.strip} accessibilityLiveRegion="polite">
      <Text variant="small" style={styles.text}>
        {text}
      </Text>
    </View>
  );
};

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    strip: { backgroundColor: c.sunken, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line },
    text: { fontFamily: fonts.medium },
  }),
);
