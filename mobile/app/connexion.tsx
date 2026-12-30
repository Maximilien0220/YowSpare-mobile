import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CallbackError } from "@/features/session/oauth";
import { openDemo, SessionError, signIn, useSession } from "@/features/session/store";
import { isSsoAvailable } from "@/features/session/sso";
import { errorText, useText, type Translate } from "@/i18n";
import { KernelApiError } from "@/kernel/kernelClient";
import { createStyles, useTheme, type Colors } from "@/theme";
import { Button, Text } from "@/ui/kit";

const loginError = (t: Translate, error: unknown) => {
  if (error instanceof SessionError) return t(error.reason === "agency" ? "login.noAgency" : "login.noOrganization");
  if (error instanceof CallbackError) return t("login.refused", { code: error.code });
  if (error instanceof KernelApiError && (error.code === "invalid_client" || error.code === "unauthorized_client")) return t("login.client");
  return errorText(t, error);
};

export default function SignInScreen() {
  const { t } = useText();
  const { isDark } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const expired = useSession((state) => state.expired);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async (create: boolean) => {
    if (!isSsoAvailable) return setError(t("login.unavailable"));
    setBusy(true);
    setError(null);
    try {
      await signIn(create ? { prompt: "create" } : {});
    } catch (reason) {
      setError(loginError(t, reason));
    } finally {
      setBusy(false);
    }
  };

  const message = error ?? (expired ? t("login.expired") : null);
  return (
    <View style={[styles.page, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.brand}>
        <Image source={require("../assets/logo.png")} style={styles.logo} accessibilityLabel="YowSpare" />
        <Text style={styles.name}>YowSpare</Text>
        <Text tone="muted" style={styles.lead}>
          {t("login.lead")}
        </Text>
      </View>
      <View style={styles.actions}>
        {message ? (
          <Text tone={error ? "danger" : "text"} accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}
        <Button label={t("login.signIn")} busy={busy} onPress={() => void start(false)} />
        <Button kind="outline" label={t("login.create")} disabled={busy} onPress={() => void start(true)} />
        <Text variant="small" tone="muted">
          {t("login.via")}
        </Text>
        <View style={styles.demo}>
          <Button kind="plain" label={t("login.demo")} disabled={busy} onPress={() => void openDemo()} />
        </View>
      </View>
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page, paddingHorizontal: 24, justifyContent: "space-between" },
    brand: { flex: 1, justifyContent: "center" },
    // Le logo est livré sur fond blanc : le cadre l'assume, y compris en affichage sombre.
    logo: { width: 132, height: 132, borderRadius: 4, backgroundColor: "#FFFFFF", marginLeft: -12 },
    name: { fontFamily: "Roboto-Bold", fontSize: 38, lineHeight: 46, marginTop: 16 },
    lead: { fontSize: 18, lineHeight: 26, marginTop: 6, maxWidth: 300 },
    actions: { gap: 12 },
    demo: { marginTop: 8, borderTopWidth: 1, borderColor: c.line, paddingTop: 8 },
  }),
);
