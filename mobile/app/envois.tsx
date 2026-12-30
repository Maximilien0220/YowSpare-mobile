import { Alert, StyleSheet, View } from "react-native";
import { discardEntry, retryEntry, flushOutbox, useOutbox } from "@/features/movements/store";
import { useText } from "@/i18n";
import { Button, Message, Page, Row, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";

export default function OutboxScreen() {
  const { t, format } = useText();
  const { entries, sending } = useOutbox();

  const discard = (reference: string) =>
    Alert.alert(t("outbox.discardTitle"), t("outbox.discardText"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("outbox.discard"), style: "destructive", onPress: () => void discardEntry(reference) },
    ]);

  return (
    <Page footer={entries.length ? <Button grow label={t(sending ? "outbox.sending" : "outbox.send")} busy={sending} onPress={() => void flushOutbox()} /> : undefined}>
      <StatusStrip />
      {entries.length ? null : <Message text={t("outbox.empty")} />}
      {entries.map((entry) => (
        <View key={entry.reference}>
          <Row
            title={`${t(`move.${entry.type}`)}, ${entry.productName}`}
            detail={`${entry.reference}, ${format.dateTime(entry.createdAt)}`}
            trailing={<Text variant="figure">{format.number(entry.quantity)}</Text>}
          >
            <Text variant="small" tone={entry.status === "failed" ? "danger" : "accent"}>
              {entry.status === "failed" ? t("outbox.failed", { reason: entry.error?.message || t("error.unknown") }) : t("outbox.waiting")}
            </Text>
          </Row>
          {entry.status === "failed" ? (
            <View style={styles.actions}>
              <Button kind="outline" label={t("common.retry")} disabled={sending} onPress={() => void retryEntry(entry.reference)} />
              <Button kind="plain" tone="danger" label={t("outbox.discard")} disabled={sending} onPress={() => discard(entry.reference)} />
            </View>
          ) : null}
        </View>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({ actions: { flexDirection: "row", gap: 10, padding: 16 } });
