import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, FlatList, StyleSheet, View } from "react-native";
import { adjustmentOf, byShelf } from "@/features/inventory/rules";
import { restartCounts, useCounts, type Count } from "@/features/inventory/store";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useStockLines } from "@/features/stock/useStockLines";
import { useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Button, Choices, Message, QueryState, Row, Text } from "@/ui/kit";
import { Backdrop } from "@/ui/glass";
import { StatusStrip } from "@/ui/status";
import { ShelfLabel } from "@/ui/stock";

type Filter = "todo" | "done";
const NONE: Record<string, Count> = {};

export default function InventoryScreen() {
  const { t, format } = useText();
  const styles = useStyles();
  const router = useRouter();
  const { agencyId, permissions } = useProfile();
  const { lines, products } = useStockLines();
  const counts = useCounts((state) => state.byAgency[agencyId]) ?? NONE;
  const [filter, setFilter] = useState<Filter>("todo");

  const counted = lines.filter((line) => counts[line.product.id]);
  const gaps = counted.filter((line) => {
    const count = counts[line.product.id]!;
    return adjustmentOf(count.expected, count.counted);
  }).length;
  const visible = byShelf(filter === "done" ? counted : lines.filter((line) => !counts[line.product.id]));
  const allowed = can(permissions, "inventory:write");

  const restart = () =>
    Alert.alert(t("count.restart"), t("count.restartText"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("count.restart"), style: "destructive", onPress: () => void restartCounts(agencyId) },
    ]);

  return (
    <View style={styles.page}>
      <Backdrop />
      <StatusStrip />
      <View style={styles.progress}>
        <Text variant="strong">{t("count.progress", { done: counted.length, total: lines.length })}</Text>
        {gaps ? <Text tone="accent">{gaps === 1 ? t("count.gaps.one") : t("count.gaps.other", { count: gaps })}</Text> : null}
      </View>
      <Choices<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: "todo", label: t("count.todo") },
          { value: "done", label: t("count.counted") },
        ]}
      />
      <FlatList
        contentContainerStyle={{ paddingBottom: 24 }}
        data={visible}
        keyExtractor={(line) => line.product.id}
        ListEmptyComponent={products.data ? <Message text={t(filter === "done" ? "count.noneDone" : "count.allDone")} /> : <QueryState query={products} />}
        renderItem={({ item }) => {
          const count = counts[item.product.id];
          const gap = count ? adjustmentOf(count.expected, count.counted) : null;
          return (
            <Row
              title={item.product.name ?? item.product.sku ?? ""}
              detail={item.product.sku}
              leading={<ShelfLabel bin={item.bin} />}
              onPress={allowed ? () => router.push({ pathname: "/comptage", params: { piece: item.product.id } }) : undefined}
              trailing={
                count ? (
                  <View style={styles.count}>
                    <Text variant="figure">{format.number(count.counted)}</Text>
                    {gap ? (
                      <Text variant="small" tone="accent">
                        {`${gap.type === "IN" ? "+" : "-"}${format.number(gap.quantity)}`}
                      </Text>
                    ) : null}
                  </View>
                ) : undefined
              }
            />
          );
        }}
        ListFooterComponent={
          counted.length ? (
            <View style={styles.restart}>
              <Button kind="outline" label={t("count.restart")} onPress={restart} />
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    progress: { paddingHorizontal: 16, paddingVertical: 16, gap: 2 },
    count: { alignItems: "flex-end", minWidth: 56 },
    restart: { padding: 16 },
  }),
);
