import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { adjustmentOf, parseCount } from "@/features/inventory/rules";
import { recordCount } from "@/features/inventory/store";
import { pendingDelta } from "@/features/movements/outbox";
import { submitMovement, useOutbox } from "@/features/movements/store";
import { useProfile } from "@/features/session/useProfile";
import { readOnHand, useBalance } from "@/features/stock/api";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, useText } from "@/i18n";
import { KernelApiError } from "@/kernel/kernelClient";
import { Button, Message, Page, QuantityField, Row, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { ShelfLabel } from "@/ui/stock";
import { showToast } from "@/ui/toast";

export default function CountScreen() {
  const { piece } = useLocalSearchParams<{ piece: string }>();
  const { t, format } = useText();
  const router = useRouter();
  const { organization, agencyId } = useProfile();
  const { lines } = useStockLines();
  const balance = useBalance(piece);
  const entries = useOutbox((state) => state.entries);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const line = lines.find((candidate) => candidate.product.id === piece);
  if (!line) return <Message text={t("part.missing")} />;

  const { product } = line;
  // Un mouvement encore en attente d'envoi a déjà eu lieu dans le rayon.
  const withPending = (onHand: number) => onHand + pendingDelta(useOutbox.getState().entries, piece, agencyId);
  const onHand = balance.data?.onHandQuantity ?? line.quantity;
  const expected = onHand === null || onHand === undefined ? null : onHand + pendingDelta(entries, piece, agencyId);
  const counted = parseCount(text);
  const gap = expected !== null && counted !== null ? adjustmentOf(expected, counted) : null;

  const save = async () => {
    if (counted === null) return setError(t("count.invalid"));
    setBusy(true);
    setNotice(null);
    try {
      // Une correction calculée sur un relevé ancien fausserait le stock : on relit le solde d'abord.
      const fresh = withPending(await readOnHand(organization.id, agencyId, piece));
      if (fresh !== expected) {
        await balance.refetch();
        setNotice(t("count.changed"));
        return setBusy(false);
      }
      const adjustment = adjustmentOf(fresh, counted);
      const left = adjustment
        ? await submitMovement({
            ...adjustment,
            productId: product.id,
            productName: product.name ?? product.sku ?? product.id,
            sku: product.sku,
            agencyId,
            notes: t("count.note", { counted: format.number(counted), expected: format.number(fresh) }),
          })
        : undefined;
      if (left?.status === "failed") {
        setNotice(t("move.refused", { reason: left.error?.message || t("error.unknown") }));
        return setBusy(false);
      }
      await recordCount(agencyId, piece, { counted, expected: fresh, at: new Date().toISOString() });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(t(left ? "move.queued" : "count.saved"));
      router.back();
    } catch (failure) {
      setNotice(failure instanceof KernelApiError && failure.isTransient ? t("count.unread") : errorText(t, failure));
      setBusy(false);
    }
  };

  return (
    <Page footer={<Button grow label={t("count.confirm")} busy={busy} onPress={() => void save()} />}>
      <StatusStrip />
      <Row title={product.name ?? ""} detail={product.sku} leading={<ShelfLabel bin={line.bin} />} trailing={<View />} />
      {notice ? <Message tone="danger" text={notice} /> : null}
      <QuantityField
        label={t("count.field")}
        unit={product.unit}
        value={text}
        error={error}
        onChange={(value) => {
          setText(value);
          setError(undefined);
        }}
      />
      {counted !== null && expected !== null ? (
        <View style={styles.result}>
          <Text tone="muted">{t("count.expected", { quantity: format.number(expected) })}</Text>
          <Text variant="strong" tone={gap ? "accent" : "ok"}>
            {gap ? t("count.gap", { gap: `${gap.type === "IN" ? "+" : "-"}${format.number(gap.quantity)}`, quantity: format.number(counted) }) : t("count.same")}
          </Text>
        </View>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({ result: { paddingHorizontal: 16, marginTop: 14, gap: 4 } });
