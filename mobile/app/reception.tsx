import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { receiveOrder, useOrders, useReceipts } from "@/features/purchases/api";
import { orderedQuantity, receivedByLine } from "@/features/purchases/rules";
import { useProfile } from "@/features/session/useProfile";
import { errorText, useText } from "@/i18n";
import { refreshStock } from "@/query";
import { Button, Field, Message, Page, QuantityField, Row, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { showToast } from "@/ui/toast";

export default function ReceiveScreen() {
  const { commande } = useLocalSearchParams<{ commande: string }>();
  const { t, format } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { agencyId } = useProfile();
  const order = useOrders().data?.find((candidate) => candidate.id === commande);
  const receipts = useReceipts().data;
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!order || !receipts) return <Message text={t("order.missing")} />;

  const received = receivedByLine(receipts, order.id);
  const open = (order.lines ?? [])
    .map((line) => ({ line, left: orderedQuantity(line) - (received.get(line.id) ?? 0) }))
    .filter(({ left }) => left > 0);

  const save = async () => {
    const quantities = new Map<string, number>();
    for (const { line, left } of open) {
      const quantity = Number((typed[line.id] ?? String(left)).replace(",", ".") || 0);
      if (!Number.isFinite(quantity) || quantity < 0) return setError(t("move.invalid"));
      if (quantity > left) return setError(t("order.tooMuch", { name: line.productName ?? line.sku ?? "", quantity: format.number(left) }));
      if (quantity > 0) quantities.set(line.id, quantity);
    }
    if (!quantities.size) return setError(t("order.nothing"));
    setBusy(true);
    setError(null);
    try {
      const { posted } = await receiveOrder(order, agencyId, received, quantities, note.trim());
      refreshStock();
      showToast(t(posted ? "order.saved" : "order.savedNotPosted"));
      router.back();
    } catch (failure) {
      setError(errorText(t, failure));
      setBusy(false);
    } finally {
      // Après une réponse perdue, la liste relue dit si le bordereau a bien été créé.
      void client.invalidateQueries({ queryKey: ["receipts"] });
      void client.invalidateQueries({ queryKey: ["orders"] });
    }
  };

  return (
    <Page footer={<Button grow label={t("order.saveReceipt")} busy={busy} onPress={() => void save()} />}>
      <StatusStrip />
      <Message text={t("order.receiveHint")} />
      {error ? <Message tone="danger" text={error} /> : null}
      {open.map(({ line, left }) => (
        <View key={line.id}>
          <Row title={line.productName ?? line.sku ?? ""} detail={line.sku} trailing={<Text variant="figure">{format.number(left)}</Text>} />
          <QuantityField label={t("common.quantity")} value={typed[line.id] ?? String(left)} onChange={(value) => setTyped({ ...typed, [line.id]: value })} />
        </View>
      ))}
      <Field label={t("common.note")} value={note} onChangeText={setNote} multiline maxLength={300} />
    </Page>
  );
}
