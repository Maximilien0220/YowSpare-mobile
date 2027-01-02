import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { submitMovement } from "@/features/movements/store";
import { dayText } from "@/features/local/dates";
import { workOrderReference } from "@/features/local/rules";
import { keep, remove, useLocalData } from "@/features/local/store";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useStockLines } from "@/features/stock/useStockLines";
import { useText } from "@/i18n";
import { Button, Fact, Message, Page, Row, Section, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { ShelfLabel } from "@/ui/stock";
import { showToast } from "@/ui/toast";

export default function WorkOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, format } = useText();
  const router = useRouter();
  const { permissions, agencies, agencyId } = useProfile();
  const { lines } = useStockLines();
  const order = useLocalData((state) => state.workOrders.find((candidate) => candidate.id === id));
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [stopped, setStopped] = useState(false);
  if (!order) return <Message text={t("list.missing")} />;

  const here = order.agencyId === agencyId;
  const stockOf = (productId: string) => lines.find((line) => line.product.id === productId);
  const lacking = here && order.status === "OPEN" && order.lines.some((line) => (stockOf(line.productId)?.quantity ?? Infinity) < line.quantity);

  /** Sort les pièces, puis clôture. Les références fixes évitent une double sortie après une coupure. */
  const close = async () => {
    setBusy(true);
    setStopped(false);
    for (const line of order.lines) {
      const left = await submitMovement(
        { type: "OUT", productId: line.productId, productName: line.name, sku: line.sku, quantity: line.quantity, agencyId: order.agencyId, notes: [t("work.one"), order.title].join(", ") },
        workOrderReference(order.id, line.productId),
      );
      if (left) {
        setBusy(false);
        return setStopped(true);
      }
    }
    await keep("workOrders", { ...order, status: "DONE", updatedAt: new Date().toISOString() });
    showToast(t("work.closed"));
    setBusy(false);
  };

  return (
    <Page footer={order.status === "OPEN" && can(permissions, "inventory:write") ? <Button grow label={t("work.close")} busy={busy} disabled={lacking} onPress={() => void close()} /> : undefined}>
      <StatusStrip />
      {stopped ? <Message tone="danger" text={t("work.stopped")} action={{ label: t("outbox.title"), onPress: () => router.push("/envois") }} /> : null}
      {lacking ? <Message tone="danger" text={t("request.lack")} /> : null}
      <Section title={order.title}>
        <Fact label={t("order.state")} value={t(`work.status.${order.status}`)} />
        <Fact label={t("priority.title")} value={t(`priority.${order.priority}`)} />
        <Fact label={t("return.department")} value={order.department} />
        <Fact label={t("account.agency")} value={agencies.find((agency) => agency.id === order.agencyId)?.name} />
        <Fact label={t("work.starts")} value={dayText(order.startsOn)} />
        <Fact label={t("work.ends")} value={dayText(order.endsOn)} />
        {order.note ? <Message text={order.note} /> : null}
      </Section>
      <Section title={t("work.parts")}>
        {order.lines.map((line) => {
          const stock = here ? stockOf(line.productId) : undefined;
          return (
            <Row
              key={line.productId}
              title={line.name}
              detail={typeof stock?.quantity === "number" ? t("request.inStock", { quantity: format.number(stock.quantity) }) : line.sku}
              leading={<ShelfLabel bin={stock?.bin} />}
              trailing={<Text variant="figure">{format.number(line.quantity)}</Text>}
            />
          );
        })}
      </Section>
      <Section>
        {deleting ? (
          <Row title={t("common.deleteConfirm")} onPress={() => { router.back(); void remove("workOrders", id); }} />
        ) : (
          <View style={{ alignItems: "flex-start" }}>
            <Button kind="plain" tone="danger" label={t("common.delete")} disabled={busy} onPress={() => setDeleting(true)} />
          </View>
        )}
      </Section>
    </Page>
  );
}
