import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Share, View } from "react-native";
import { useAgencyMovements } from "@/features/gestion/api";
import { isEntry, toCsv } from "@/features/gestion/rules";
import { useLocalData } from "@/features/local/store";
import { useOrders, useReceipts } from "@/features/purchases/api";
import { orderStatus } from "@/features/purchases/rules";
import { useRequests } from "@/features/requests/api";
import { requestStatus } from "@/features/requests/rules";
import { useProducts } from "@/features/stock/api";
import { statusText, useText } from "@/i18n";
import { Button, Choices, Row, Text } from "@/ui/kit";
import { ListPage } from "@/ui/list";

type Source = "all" | "stock" | "requests" | "orders" | "local";
type Entry = { id: string; at: string; source: Exclude<Source, "all">; title: string; detail: string; quantity?: number; open?: () => void };

/** Un seul fil pour tout ce qui s'est passé dans l'agence, du plus récent au plus ancien. */
export default function TraceScreen() {
  const { t, format } = useText();
  const router = useRouter();
  const [source, setSource] = useState<Source>("all");
  const movements = useAgencyMovements();
  const products = useProducts().data;
  const requests = useRequests();
  const orders = useOrders();
  const receipts = useReceipts();
  const { quotations, workOrders, incidents } = useLocalData();

  const entries = useMemo<Entry[]>(() => {
    const names = new Map(products?.map((product) => [product.id, product.name ?? product.sku ?? ""]));
    return [
      ...(movements.data ?? []).map((row) => ({
        id: `m-${row.id}`, at: row.occurredAt ?? "", source: "stock" as const, title: names.get(row.productId) ?? "",
        detail: [t(isEntry(row) ? "move.IN" : "move.OUT"), row.referenceNumber, row.sourceDocumentNumber].filter(Boolean).join(", "),
        quantity: (isEntry(row) ? 1 : -1) * Math.abs(Number(row.quantity ?? 0)), open: () => router.push(`/piece/${row.productId}`),
      })),
      ...(requests.data ?? []).map((row) => ({
        id: `d-${row.id}`, at: row.updatedAt ?? "", source: "requests" as const, title: row.reasonText || t("trace.request"),
        detail: `${t("trace.request")}, ${statusText(t, "request", requestStatus(row)).toLowerCase()}`, open: () => router.push(`/demande/${row.id}`),
      })),
      ...(orders.data ?? []).map((row) => ({
        id: `c-${row.id}`, at: row.updatedAt ?? row.createdAt ?? "", source: "orders" as const, title: row.supplierName ?? "",
        detail: [t("trace.order"), row.poNumber, statusText(t, "order", orderStatus(row)).toLowerCase()].filter(Boolean).join(", "), open: () => router.push(`/commande/${row.id}`),
      })),
      ...(receipts.data ?? []).map((row) => ({
        id: `r-${row.id}`, at: row.receivedAt ?? "", source: "orders" as const, title: row.receiptNumber ?? "",
        detail: [t("trace.receipt"), t(row.stockPosted ? "order.posted" : "order.notPosted").toLowerCase()].join(", "), open: row.poId ? () => router.push(`/commande/${row.poId!}`) : undefined,
      })),
      ...quotations.map((row) => ({ id: `q-${row.id}`, at: row.updatedAt, source: "local" as const, title: row.supplierName, detail: [t("quote.one"), row.number, t(`quote.status.${row.status}`).toLowerCase()].join(", "), open: () => router.push({ pathname: "/devis-detail", params: { id: row.id } }) })),
      ...workOrders.map((row) => ({ id: `o-${row.id}`, at: row.updatedAt, source: "local" as const, title: row.title, detail: [t("work.one"), t(`work.status.${row.status}`).toLowerCase()].join(", "), open: () => router.push({ pathname: "/ordre", params: { id: row.id } }) })),
      ...incidents.map((row) => ({ id: `i-${row.id}`, at: row.updatedAt, source: "local" as const, title: row.title, detail: [t("incident.one"), t(row.status === "RESOLVED" ? "incident.resolved" : "incident.open").toLowerCase()].join(", "), open: () => router.push({ pathname: "/anomalie", params: { id: row.id } }) })),
    ].sort((a, b) => b.at.localeCompare(a.at));
  }, [movements.data, products, requests.data, orders.data, receipts.data, quotations, workOrders, incidents, t, router]);

  const visible = entries.filter((entry) => source === "all" || entry.source === source);
  const share = () =>
    Share.share({
      title: t("trace.title"),
      message: toCsv([[t("trace.date"), t("trace.what"), t("field.description"), t("common.quantity")], ...visible.slice(0, 300).map((entry) => [entry.at ? format.dateTime(entry.at) : "", entry.title, entry.detail, entry.quantity ?? ""])]),
    });

  return (
    <ListPage
      query={{ ...movements, data: movements.data && visible }}
      empty={t("trace.empty")}
      search={(entry) => `${entry.title} ${entry.detail}`}
      header={
        <Choices<Source>
          value={source}
          onChange={setSource}
          options={(["all", "stock", "requests", "orders", "local"] as const).map((value) => ({ value, label: t(`trace.source.${value}`) }))}
        />
      }
      render={(entry) => (
        <Row
          title={entry.title}
          detail={[entry.at ? format.dateTime(entry.at) : null, entry.detail].filter(Boolean).join("\n")}
          onPress={entry.open}
          trailing={entry.quantity === undefined ? undefined : <Text variant="figure" style={{ fontSize: 19 }}>{`${entry.quantity > 0 ? "+" : ""}${format.number(entry.quantity)}`}</Text>}
        />
      )}
      footer={visible.length ? <View style={{ padding: 16 }}><Button kind="outline" icon="share-variant-outline" label={t("common.share")} onPress={() => void share()} /></View> : undefined}
    />
  );
}
