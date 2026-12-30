import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useOutbox } from "@/features/movements/store";
import { useOrders } from "@/features/purchases/api";
import { isReceivable } from "@/features/purchases/rules";
import { useRequests } from "@/features/requests/api";
import { requestStatus } from "@/features/requests/rules";
import { useProfile } from "@/features/session/useProfile";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Message, QueryState, Row, Section, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { StockRow } from "@/ui/stock";

export default function HomeScreen() {
  const { t, format } = useText();
  const styles = useStyles();
  const router = useRouter();
  const { organization, agencies, agencyId } = useProfile();
  const stock = useStockLines();
  const requests = useRequests();
  const orders = useOrders();
  const waiting = useOutbox((state) => state.entries.length);
  const [refreshing, setRefreshing] = useState(false);

  const short = stock.lines
    .filter((line) => line.state === "out" || line.state === "low")
    .sort((a, b) => Number(a.state !== "out") - Number(b.state !== "out"));
  const out = short.filter((line) => line.state === "out").length;
  const withStatus = (status: string) => requests.data?.filter((request) => requestStatus(request) === status).length;

  const tasks: { label: string; count: number | undefined; href: Href; urgent?: boolean }[] = [
    { label: t("home.outbox"), count: waiting || undefined, href: "/envois", urgent: true },
    { label: t("home.out"), count: stock.levels.data ? out : undefined, href: "/stock?filtre=out", urgent: out > 0 },
    { label: t("home.low"), count: stock.levels.data ? short.length - out : undefined, href: "/stock?filtre=low" },
    { label: t("home.pending"), count: withStatus("PENDING"), href: "/demandes" },
    { label: t("home.approved"), count: withStatus("APPROVED"), href: "/demandes" },
    { label: t("home.receivable"), count: orders.data?.filter(isReceivable).length, href: "/achats" },
  ];

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([stock.refresh(), requests.refetch(), orders.refetch()]);
    setRefreshing(false);
  };

  return (
    <View style={styles.page}>
      <StatusStrip />
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}>
        <View style={styles.place}>
          <Text variant="heading" style={styles.agency}>
            {agencies.find((agency) => agency.id === agencyId)?.name}
          </Text>
          <Text tone="muted">
            {[organization.name, stock.levels.dataUpdatedAt ? t("common.updated", { time: format.time(stock.levels.dataUpdatedAt) }) : null]
              .filter(Boolean)
              .join(". ")}
          </Text>
        </View>

        <Section title={t("home.todo")}>
          {tasks
            .filter((task) => task.count !== undefined)
            .map((task) => (
              <Row
                key={task.label}
                title={task.label}
                onPress={() => router.push(task.href)}
                leading={
                  <Text variant="figure" tone={task.urgent ? "accent" : task.count ? "text" : "muted"} style={styles.count}>
                    {task.count}
                  </Text>
                }
              />
            ))}
        </Section>

        <Section title={t("home.restock")}>
          <QueryState query={stock.products} />
          {stock.products.data && stock.levels.error && !stock.levels.data ? (
            <Message tone="danger" text={errorText(t, stock.levels.error)} action={{ label: t("common.retry"), onPress: () => void stock.levels.refetch() }} />
          ) : null}
          {short.slice(0, 6).map((line) => (
            <StockRow key={line.product.id} line={line} />
          ))}
          {stock.levels.data && stock.lines.length > 0 && !short.length ? <Message text={t("home.allGood")} /> : null}
          {stock.products.data?.length === 0 ? <Message text={t("stock.empty")} /> : null}
        </Section>
        <View style={styles.end} />
      </ScrollView>
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    place: { paddingHorizontal: 16, paddingTop: 20, gap: 2 },
    agency: { fontSize: 25, lineHeight: 32 },
    count: { width: 58, textAlign: "right" },
    end: { height: 28 },
  }),
);
