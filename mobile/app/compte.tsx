import { useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useOutbox } from "@/features/movements/store";
import { openAccountSecurity } from "@/features/session/sso";
import { loadContexts, SessionError, signOut, switchContext, useSession } from "@/features/session/store";
import type { WorkContext } from "@/features/session/types";
import { useSessionProfile } from "@/features/session/useProfile";
import { errorText, useText } from "@/i18n";
import { savePreferences, usePreferences } from "@/theme/preferences";
import { Button, Choices, Fact, Icon, Message, Page, Row, Section, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";

export default function AccountScreen() {
  const { t } = useText();
  const router = useRouter();
  const profile = useSessionProfile();
  const demo = useSession((state) => state.demo);
  const { lang, theme } = usePreferences();
  const waiting = useOutbox((state) => state.entries.length);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const contexts = useQuery({ queryKey: ["contexts", profile?.user.id], queryFn: loadContexts, enabled: !demo && profile !== null });

  if (!profile) return null;
  const { user, organization, agencies, agencyId } = profile;
  const others = (contexts.data ?? []).filter((context) => context.organizationId !== organization.id);

  const change = async (key: string, target: { tenantId?: string; organizationId: string; agencyId?: string }) => {
    setBusy(key);
    setError(null);
    try {
      await switchContext(target);
    } catch (failure) {
      setError(failure instanceof SessionError ? t("login.reconnect") : errorText(t, failure));
    } finally {
      setBusy(null);
    }
  };

  const openOrganization = (context: WorkContext) => {
    const main = context.agencies?.find((agency) => agency.headquarter) ?? context.agencies?.[0];
    return change(context.organizationId, { tenantId: context.tenantId, organizationId: context.organizationId, agencyId: main?.agencyId });
  };

  const leave = () => {
    if (demo || !waiting) return void signOut();
    Alert.alert(t("account.signOut"), t("account.signOutPending"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("account.signOut"), onPress: () => void signOut() },
    ]);
  };

  return (
    <Page>
      <StatusStrip />
      {error ? <Message tone="danger" text={error} /> : null}
      <Section title={[user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email || t("account.title")}>
        <Fact label={t("account.organization")} value={organization.name} />
        {user.email ? <Fact label="Email" value={user.email} /> : null}
      </Section>

      <Section title={t("account.agency")}>
        {agencies.map((agency) => (
          <Row
            key={agency.id}
            title={agency.name}
            selected={agency.id === agencyId}
            disabled={busy !== null}
            trailing={agency.id === agencyId ? undefined : <View />}
            onPress={() => void (agency.id === agencyId ? undefined : change(agency.id, { organizationId: organization.id, agencyId: agency.id }))}
          />
        ))}
      </Section>

      {others.length ? (
        <Section title={t("account.changeOrganization")}>
          {others.map((context) => (
            <Row
              key={context.organizationId}
              title={context.organizationName || context.organizationCode || context.organizationId.slice(0, 8)}
              detail={context.eligible === false ? context.reason || t("account.notEligible") : undefined}
              disabled={busy !== null || context.eligible === false}
              onPress={() => void openOrganization(context)}
            />
          ))}
        </Section>
      ) : null}

      <Section title={t("account.language")}>
        <Choices value={lang} onChange={(value) => void savePreferences({ lang: value })} options={[{ value: "fr", label: "Français" }, { value: "en", label: "English" }]} />
      </Section>
      <Section title={t("account.theme")}>
        <Choices
          value={theme}
          onChange={(value) => void savePreferences({ theme: value })}
          options={(["system", "light", "dark"] as const).map((value) => ({ value, label: t(`account.theme.${value}`) }))}
        />
      </Section>

      <Section>
        <Row title={t("profile.title")} leading={<Icon name="card-account-details-outline" />} onPress={() => router.push("/profil")} />
        {demo ? null : <Row title={t("account.security")} leading={<Icon name="shield-account-outline" />} trailing={<Icon name="open-in-new" size={20} />} onPress={() => void openAccountSecurity()} />}
        <View style={styles.leave}>
          <Button kind="outline" label={t(demo ? "account.leaveDemo" : "account.signOut")} onPress={leave} />
          <Text variant="small" tone="muted">
            {t("account.version", { version: Constants.expoConfig?.version ?? "" })}
          </Text>
        </View>
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({ leave: { padding: 16, gap: 16 } });
