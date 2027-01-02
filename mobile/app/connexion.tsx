import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { Animated, Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KSM_URL, LOGIN_MODE, SERVER_URL } from "@/config";
import { CallbackError } from "@/features/session/oauth";
import { isSsoAvailable } from "@/features/session/sso";
import { chooseWorkspace, confirmSignIn, openDemo, SessionError, signIn, signInWithPassword, useSession, type PasswordStep } from "@/features/session/store";
import { errorText, useText, type TextKey, type Translate } from "@/i18n";
import { KernelApiError } from "@/kernel/kernelClient";
import { createStyles, fonts, useTheme, type Colors } from "@/theme";
import { Button, Card, Field, Icon, Row, Text } from "@/ui/kit";
import { Backdrop } from "@/ui/glass";
import { Floating, Reveal, useReducedMotion } from "@/ui/motion";

const SESSION_ERRORS: Record<SessionError["reason"], TextKey> = {
  organization: "login.noOrganization",
  agency: "login.noAgency",
  mfa: "login.mfa",
  session: "error.unknown",
};

const loginError = (t: Translate, error: unknown, refused?: TextKey) => {
  if (error instanceof SessionError) return t(SESSION_ERRORS[error.reason]);
  if (error instanceof CallbackError) return t("login.refused", { code: error.code });
  if (error instanceof KernelApiError) {
    if (/client|api_?key/i.test(error.code ?? "")) return t("login.client");
    if (error.status === 401 && refused) return t(refused);
  }
  return errorText(t, error);
};

export default function SignInScreen() {
  const { t } = useText();
  const { colors, isDark } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const expired = useSession((state) => state.expired);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsSpace, setNeedsSpace] = useState(false);
  const [step, setStep] = useState<PasswordStep | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [code, setCode] = useState("");

  const run = async (action: () => Promise<unknown>, refused?: TextKey) => {
    setBusy(true);
    setError(null);
    setNeedsSpace(false);
    try {
      await action();
    } catch (reason) {
      setError(loginError(t, reason, refused));
      setNeedsSpace(reason instanceof SessionError && (reason.reason === "organization" || reason.reason === "agency"));
    } finally {
      setBusy(false);
    }
  };

  const advance = (next: PasswordStep) => {
    setPassword("");
    setStep(next.kind === "done" ? null : next);
  };

  const startSso = (create: boolean) => {
    if (!isSsoAvailable) return setError(t("login.unavailable"));
    void run(() => signIn(create ? { prompt: "create" } : {}));
  };

  const submit = () => {
    if (!email.trim() || !password) return setError(t("login.fill"));
    void run(async () => advance(await signInWithPassword(email, password)), "login.wrong");
  };

  const restart = () => {
    setStep(null);
    setCode("");
    setError(null);
  };

  const message = error ?? (expired && !step ? t("login.expired") : null);
  const notice = message ? (
    <>
      <Text tone={error ? "danger" : "text"} accessibilityLiveRegion="polite">
        {message}
      </Text>
      {needsSpace ? <Button kind="outline" icon="open-in-new" label={t("login.openKsm")} onPress={() => void WebBrowser.openBrowserAsync(KSM_URL)} /> : null}
    </>
  ) : null;

  const sso = (
    <>
      {notice}
      <Button label={t("login.signIn")} busy={busy} onPress={() => startSso(false)} />
      <Button kind="outline" label={t("login.create")} disabled={busy} onPress={() => startSso(true)} />
      <Text variant="small" tone="muted">
        {t("login.via")}
      </Text>
    </>
  );

  const credentials = (
    <>
      <View style={styles.fields}>
        <Field
          label={t("login.identifier")}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          keyboardType="email-address"
          returnKeyType="next"
        />
        <View>
          <Field
            label={t("login.password")}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            secureTextEntry={!visible}
            returnKeyType="go"
            onSubmitEditing={submit}
            style={styles.password}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={t(visible ? "login.hide" : "login.show")} hitSlop={4} onPress={() => setVisible(!visible)} style={styles.eye}>
            <Icon name={visible ? "eye-off-outline" : "eye-outline"} color={colors.muted} />
          </Pressable>
        </View>
      </View>
      {notice}
      <Button label={t("login.signIn")} busy={busy} onPress={submit} />
      <Text variant="small" tone="muted" style={styles.center}>
        {t("login.noAccount")}
      </Text>
      <Button kind="outline" label={t("login.create")} disabled={busy} onPress={() => void WebBrowser.openBrowserAsync(`${SERVER_URL}/register`)} />
      <Text variant="small" tone="muted" style={styles.center}>
        {t("login.site")}
      </Text>
    </>
  );

  return (
    <View style={styles.page}>
    <Backdrop />
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <Reveal style={styles.brand}>
        <Floating>
          <Image source={require("../assets/logo.png")} style={styles.logo} accessibilityLabel="YowSpare" />
        </Floating>
        <Text accessibilityRole="header" style={styles.name}>YowSpare</Text>
        <Tagline />
      </Reveal>
      <Reveal delay={120}>
        <Card style={styles.card}>
          <View style={styles.actions}>
        {step ? null : <Text variant="heading" accessibilityRole="header">{t("login.title")}</Text>}
        {step?.kind === "workspace" ? (
          <>
            <Text variant="heading">{t("login.workspace")}</Text>
            <View style={styles.list}>
              {step.workspaces.map((workspace) => (
                <Row
                  key={`${workspace.contextId}:${workspace.organizationId ?? ""}`}
                  title={workspace.name}
                  disabled={busy}
                  onPress={() => void run(async () => advance(await chooseWorkspace(step.selectionToken, workspace)))}
                />
              ))}
            </View>
            {notice}
          </>
        ) : step?.kind === "code" ? (
          <>
            <Text>{t("login.codeHint")}</Text>
            <View style={styles.fields}>
              <Field label={t("login.code")} value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={10} />
            </View>
            {notice}
            <Button
              label={t("login.confirm")}
              busy={busy}
              disabled={!code.trim()}
              onPress={() => void run(async () => advance(await confirmSignIn(step, code)), "login.wrongCode")}
            />
          </>
        ) : LOGIN_MODE === "sso" ? (
          sso
        ) : (
          credentials
        )}
          </View>
        </Card>
        <View style={styles.demo}>
          {step ? (
            <Button kind="plain" label={t("login.back")} disabled={busy} onPress={restart} />
          ) : (
            <Button kind="plain" label={t("login.demo")} disabled={busy} onPress={() => void openDemo()} />
          )}
        </View>
      </Reveal>
    </ScrollView>
    </View>
  );
}

const TAGLINES: TextKey[] = ["login.lead", "login.tagline.place", "login.tagline.trace", "login.tagline.flow"];

/** Le nom reste, la phrase change, comme sur la page d'accueil du site. */
function Tagline() {
  const { t } = useText();
  const styles = useStyles();
  const still = useReducedMotion();
  const [index, setIndex] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const fade = (toValue: number) => Animated.timing(opacity, { toValue, duration: 350, useNativeDriver: true });
    const timer = setInterval(() => {
      const next = () => setIndex((current) => (current + 1) % TAGLINES.length);
      if (still) return next();
      fade(0).start(({ finished }) => {
        if (!finished) return;
        next();
        fade(1).start();
      });
    }, 4_500);
    return () => clearInterval(timer);
  }, [opacity, still]);
  return (
    <Animated.View style={[styles.tagline, { opacity }]}>
      <Text tone="muted" style={styles.taglineText}>{t(TAGLINES[index]!)}</Text>
    </Animated.View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    content: { flexGrow: 1, justifyContent: "center" },
    brand: { alignItems: "center", gap: 8, paddingHorizontal: 24 },
    // Le logo est livré sur fond blanc : le rond l'assume, comme dans l'en-tête du site.
    logo: { width: 96, height: 96, borderRadius: 28, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: c.line },
    name: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 44, textAlign: "center" },
    // Deux lignes réservées : le formulaire ne bouge pas quand la phrase change.
    tagline: { height: 50, justifyContent: "flex-start" },
    taglineText: { fontSize: 17, lineHeight: 25, textAlign: "center" },
    center: { textAlign: "center" },
    card: { padding: 16, marginTop: 14 },
    actions: { gap: 12 },
    // Les champs et les lignes ont déjà leur marge : on les aligne sur les boutons.
    fields: { marginHorizontal: -16 },
    list: { marginHorizontal: -16 },
    password: { paddingRight: 52 },
    eye: { position: "absolute", right: 18, bottom: 12, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
    demo: { marginHorizontal: 16, marginTop: 10 },
  }),
);
