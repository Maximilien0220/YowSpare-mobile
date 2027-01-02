import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { decideOrder, postReceipt, useOrders, useReceipts } from "@/features/purchases/api";
import { isReceivable, isToApprove, orderedQuantity, orderStatus, receivedByLine } from "@/features/purchases/rules";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { errorText, statusText, useText } from "@/i18n";
import { refreshStock } from "@/query";
import { Button, Fact, Message, Page, QueryState, Row, Section, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { showToast } from "@/ui/toast";

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, format } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { permissions } = useProfile();
  const orders = useOrders();
  const receipts = useReceipts();
  const [posting, setPosting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deciding, setDeciding] = useState<"SENT" | "CANCELLED" | null>(null);
  const [rejecting, setRejecting] = useState(false);

  const order = orders.data?.find((candidate) => candidate.id === id);
  if (!order) return <Page>{orders.data ? <Message text={t("order.missing")} /> : <QueryState query={orders} />}</Page>;

  const received = receivedByLine(receipts.data ?? [], id);
  const own = receipts.data?.filter((receipt) => receipt.poId === id) ?? [];
  const canWrite = can(permissions, "procurement:write");

  const post = async (receiptId: string) => {
    setPosting(receiptId);
    setError(null);
    try {
      await postReceipt(receiptId);
      refreshStock();
      showToast(t("order.posted"));
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      await client.invalidateQueries({ queryKey: ["receipts"] });
      setPosting(null);
    }
  };

  const decide = async (status: "SENT" | "CANCELLED") => {
    setDeciding(status);
    setError(null);
    try {
      await decideOrder(id, status);
      showToast(t(status === "SENT" ? "order.approved" : "order.rejected"));
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      // Après une réponse perdue, la liste relue dit ce que le serveur a retenu.
      await client.invalidateQueries({ queryKey: ["orders"] });
      setDeciding(null);
      setRejecting(false);
    }
  };

  const decision = rejecting ? (
    <>
      <Button grow kind="outline" label={t("common.cancel")} disabled={deciding !== null} onPress={() => setRejecting(false)} />
      <Button grow kind="outline" tone="danger" label={t("request.confirmReject")} busy={deciding === "CANCELLED"} onPress={() => void decide("CANCELLED")} />
    </>
  ) : (
    <>
      <Button grow kind="outline" label={t("request.reject")} disabled={deciding !== null} onPress={() => setRejecting(true)} />
      <Button grow label={t("request.approve")} busy={deciding === "SENT"} onPress={() => void decide("SENT")} />
    </>
  );

  return (
    <Page
      footer={
        isToApprove(order) && canWrite ? (
          decision
        ) :
        // Sans les bordereaux déjà enregistrés, on ne peut pas savoir ce qu'il reste à recevoir.
        isReceivable(order) && canWrite && receipts.data ? (
          <Button grow label={t("order.receive")} onPress={() => router.push({ pathname: "/reception", params: { commande: id } })} />
        ) : undefined
      }
    >
      <Stack.Screen options={{ title: order.poNumber ?? "" }} />
      <StatusStrip />
      {error ? <Message tone="danger" text={error} /> : null}
      {isToApprove(order) ? <Message tone={rejecting ? "danger" : "muted"} text={t(rejecting ? "order.rejectHint" : "order.approveHint")} /> : null}
      <Section title={order.supplierName}>
        <Fact label={t("order.state")} value={statusText(t, "order", orderStatus(order))} />
        <Fact label={t("order.delivery")} value={order.expectedAt && (isReceivable(order) || isToApprove(order)) ? format.date(order.expectedAt) : undefined} />
        <Fact label={t("order.total")} value={typeof order.totalTtc === "number" ? format.number(order.totalTtc) : undefined} />
        {order.notes ? <Message text={order.notes} /> : null}
      </Section>
      <Section title={t("order.lines")}>
        {(order.lines ?? []).map((line) => (
          <Row
            key={line.id}
            title={line.productName ?? line.sku ?? ""}
            detail={[line.sku, t("order.received", { received: format.number(received.get(line.id) ?? 0), ordered: format.number(orderedQuantity(line)) })].filter(Boolean).join(", ")}
            trailing={<Text variant="figure">{format.number(orderedQuantity(line))}</Text>}
          />
        ))}
      </Section>
      {isToApprove(order) ? null : (
      <Section title={t("order.receipts")}>
        <QueryState query={receipts} />
        {receipts.data && !own.length ? <Message text={t("order.noReceipts")} /> : null}
        {own.map((receipt) => (
          <Row
            key={receipt.id}
            title={receipt.receiptNumber ?? receipt.id.slice(0, 8)}
            detail={[receipt.receivedAt ? format.dateTime(receipt.receivedAt) : null, t(receipt.stockPosted ? "order.posted" : "order.notPosted")].filter(Boolean).join(", ")}
            trailing={
              receipt.stockPosted || !canWrite || receipt.status === "REJECTED" ? undefined : (
                <Button kind="outline" label={t("order.post")} busy={posting === receipt.id} disabled={posting !== null} onPress={() => void post(receipt.id)} />
              )
            }
          />
        ))}
      </Section>
      )}
    </Page>
  );
}
