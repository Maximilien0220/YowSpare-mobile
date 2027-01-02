import { useRouter } from "expo-router";
import { FlatList, StyleSheet, View } from "react-native";
import { useOrders } from "@/features/purchases/api";
import { isReceivable, isToApprove, orderStatus, sortOrders } from "@/features/purchases/rules";
import { statusText, useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Icon, Message, QueryState, Row, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";

export default function OrdersScreen() {
  const { t, format } = useText();
  const styles = useStyles();
  const router = useRouter();
  const orders = useOrders();
  return (
    <View style={styles.page}>
      <StatusStrip />
      <FlatList
        data={sortOrders(orders.data ?? [])}
        keyExtractor={(order) => order.id}
        refreshing={orders.isRefetching}
        onRefresh={() => void orders.refetch()}
        ListHeaderComponent={<Row title={t("order.suppliers")} leading={<Icon name="domain" />} onPress={() => router.push("/fournisseurs")} />}
        ListEmptyComponent={orders.data ? <Message text={t("order.empty")} /> : <QueryState query={orders} />}
        renderItem={({ item }) => (
          <Row
            title={item.supplierName || item.poNumber || item.id.slice(0, 8)}
            detail={[item.poNumber, item.expectedAt && isReceivable(item) ? t("order.expected", { date: format.date(item.expectedAt) }) : null].filter(Boolean).join(", ")}
            onPress={() => router.push(`/commande/${item.id}`)}
          >
            <Text variant="small" style={styles.status} tone={isReceivable(item) || isToApprove(item) ? "accent" : orderStatus(item) === "CANCELLED" ? "danger" : "muted"}>
              {statusText(t, "order", orderStatus(item))}
            </Text>
          </Row>
        )}
      />
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({ page: { flex: 1, backgroundColor: c.page }, status: { fontFamily: "Roboto-Medium", marginTop: 2 } }),
);
