import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { pendingDelta, type MovementType } from "@/features/movements/outbox";
import { submitMovement, useOutbox } from "@/features/movements/store";
import { useProfile } from "@/features/session/useProfile";
import { useBalance } from "@/features/stock/api";
import { parseQuantity } from "@/features/stock/rules";
import { useStockLines } from "@/features/stock/useStockLines";
import { useText } from "@/i18n";
import { Button, Field, Message, Page, QuantityField, Row, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { ShelfLabel } from "@/ui/stock";
import { showToast } from "@/ui/toast";

export default function MovementScreen() {
  const { piece, type } = useLocalSearchParams<{ piece: string; type: MovementType }>();
  const { t, format } = useText();
  const router = useRouter();
  const { agencies, agencyId } = useProfile();
  const { lines } = useStockLines();
  const balance = useBalance(piece);
  const entries = useOutbox((state) => state.entries);
  const [text, setText] = useState("1");
  const [notes, setNotes] = useState("");
  const [destination, setDestination] = useState(agencies.filter((agency) => agency.id !== agencyId).length === 1 ? agencies.find((agency) => agency.id !== agencyId)!.id : "");
  const [error, setError] = useState<string>();
  const [destinationError, setDestinationError] = useState(false);
  const [busy, setBusy] = useState(false);

  const line = lines.find((candidate) => candidate.product.id === piece);
  if (!line) return <Message text={t("part.missing")} />;

  const { product } = line;
  const known = balance.data?.availableQuantity ?? balance.data?.onHandQuantity ?? line.quantity;
  const available = known === null ? null : known + pendingDelta(entries, piece, agencyId);
  const leaving = type !== "IN";
  const parsed = parseQuantity(text, leaving ? available : null);

  const submit = async () => {
    if (!parsed.ok) {
      setError(parsed.reason === "stock" ? t("move.notEnough", { quantity: format.number(available ?? 0) }) : t("move.invalid"));
      return;
    }
    if (type === "TRANSFER" && !destination) {
      setDestinationError(true);
      return;
    }
    setBusy(true);
    const left = await submitMovement({
      type,
      productId: product.id,
      productName: product.name ?? product.sku ?? product.id,
      sku: product.sku,
      quantity: parsed.value,
      agencyId,
      destinationAgencyId: type === "TRANSFER" ? destination : undefined,
      notes: notes.trim() || undefined,
    });
    void Haptics.notificationAsync(left?.status === "failed" ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success);
    if (!left) showToast(t("move.done"));
    else if (left.status === "pending") showToast(t("move.queued"));
    else showToast(t("move.refused", { reason: left.error?.message || t("error.unknown") }));
    router.back();
  };

  return (
    <Page footer={<Button grow label={t(`move.confirm.${type}`)} busy={busy} onPress={() => void submit()} />}>
      <Stack.Screen options={{ title: t(`move.${type}`) }} />
      <StatusStrip />
      <Row
        title={product.name ?? ""}
        detail={product.sku}
        leading={<ShelfLabel bin={line.bin} />}
        trailing={<Text variant="figure">{available === null ? "?" : format.number(available)}</Text>}
      />
      <QuantityField
        label={t("common.quantity")}
        unit={product.unit}
        value={text}
        error={error}
        onChange={(value) => {
          setText(value);
          setError(undefined);
        }}
      />
      {parsed.ok && available !== null ? (
        <Text tone="muted" style={styles.after}>
          {t("move.after", { quantity: format.number(available + (leaving ? -parsed.value : parsed.value)) })}
        </Text>
      ) : null}
      {type === "TRANSFER" ? (
        <View style={styles.destination}>
          <Text variant="strong" style={styles.label}>
            {t("move.destination")}
          </Text>
          {agencies.length < 2 ? <Message text={t("move.noDestination")} /> : null}
          {agencies
            .filter((agency) => agency.id !== agencyId)
            .map((agency) => (
              <Row
                key={agency.id}
                title={agency.name}
                selected={agency.id === destination}
                trailing={agency.id === destination ? undefined : <View />}
                onPress={() => {
                  setDestination(agency.id);
                  setDestinationError(false);
                }}
              />
            ))}
          {destinationError ? (
            <Text variant="small" tone="danger" style={styles.label}>
              {t("move.pickAgency")}
            </Text>
          ) : null}
        </View>
      ) : null}
      <Field label={t("common.note")} placeholder={t("move.notePlaceholder")} value={notes} onChangeText={setNotes} multiline maxLength={200} />
    </Page>
  );
}

const styles = StyleSheet.create({
  after: { paddingHorizontal: 16, marginTop: 8 },
  destination: { marginTop: 22 },
  label: { paddingHorizontal: 16, paddingVertical: 6 },
});
