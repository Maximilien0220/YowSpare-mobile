import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KSM_URL, LOGIN_MODE, SERVER_URL } from "@/config";
import { CallbackError } from "@/features/session/oauth";
import { isSsoAvailable } from "@/features/session/sso";
import { chooseWorkspace, confirmSignIn, openDemo, SessionError, signIn, signInWithPassword, useSession, type PasswordStep } from "@/features/session/store";
import { errorText, useText, type TextKey, type Translate } from "@/i18n";
import { KernelApiError } from "@/kernel/kernelClient";
import { createStyles, useTheme, type Colors } from "@/theme";
import { Button, Field, Row, Text } from "@/ui/kit";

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
  const { isDark } = useTheme();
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
        />
      </View>
      <View style={styles.reveal}>
        <Button kind="plain" label={t(visible ? "login.hide" : "login.show")} onPress={() => setVisible(!visible)} />
      </View>
      {notice}
      <Button label={t("login.signIn")} busy={busy} onPress={submit} />
      <Button kind="outline" label={t("login.create")} disabled={busy} onPress={() => void WebBrowser.openBrowserAsync(`${SERVER_URL}/register`)} />
      <Text variant="small" tone="muted">
        {t("login.site")}
      </Text>
    </>
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.brand}>
        <Image source={require("../assets/logo.png")} style={styles.logo} accessibilityLabel="YowSpare" />
        <Text style={styles.name}>YowSpare</Text>
        {step ? null : (
          <Text tone="muted" style={styles.lead}>
            {t("login.lead")}
          </Text>
        )}
      </View>
      <View style={styles.actions}>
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
        <View style={styles.demo}>
          {step ? (
            <Button kind="plain" label={t("login.back")} disabled={busy} onPress={restart} />
          ) : (
            <Button kind="plain" label={t("login.demo")} disabled={busy} onPress={() => void openDemo()} />
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    content: { flexGrow: 1, paddingHorizontal: 24, justifyContent: "space-between", gap: 20 },
    brand: { flexGrow: 1, justifyContent: "center" },
    // Le logo est livré sur fond blanc : le cadre l'assume, y compris en affichage sombre.
    logo: { width: 104, height: 104, borderRadius: 4, backgroundColor: "#FFFFFF", marginLeft: -8 },
    name: { fontFamily: "Roboto-Bold", fontSize: 34, lineHeight: 42, marginTop: 12 },
    lead: { fontSize: 17, lineHeight: 25, marginTop: 4, maxWidth: 300 },
    actions: { gap: 12 },
    // Les champs et les lignes ont déjà leur marge : on les aligne sur les boutons.
    fields: { marginHorizontal: -16, marginTop: -20 },
    list: { marginHorizontal: -16 },
    reveal: { alignItems: "flex-start", marginLeft: -16, marginVertical: -8 },
    demo: { marginTop: 8, borderTopWidth: 1, borderColor: c.line, paddingTop: 8 },
  }),
);
