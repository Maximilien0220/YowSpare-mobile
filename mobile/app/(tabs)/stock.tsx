import { useLocalSearchParams, useRouter } from "expo-router";
import { useDeferredValue, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { searchLines } from "@/features/stock/rules";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Choices, Icon, Message, PageHeader, QueryState, Row, SearchBar } from "@/ui/kit";
import { Backdrop } from "@/ui/glass";
import { StatusStrip } from "@/ui/status";
import { useTabSpace } from "@/ui/tabbar";
import { StockRow } from "@/ui/stock";

type Filter = "all" | "low" | "out";

export default function StockScreen() {
  const { t } = useText();
  const styles = useStyles();
  const router = useRouter();
  const space = useTabSpace();
  const params = useLocalSearchParams<{ filtre?: Filter; recherche?: string }>();
  const filter = params.filtre ?? "all";
  const [text, setText] = useState(params.recherche ?? "");
  const [requested, setRequested] = useState(params.recherche);
  const search = useDeferredValue(text);
  const { lines, products, levels, refresh } = useStockLines();
  const [refreshing, setRefreshing] = useState(false);

  // Une recherche venue du scanner remplace celle qui était affichée.
  if (params.recherche !== requested) {
    setRequested(params.recherche);
    setText(params.recherche ?? "");
  }

  const visible = useMemo(
    () => searchLines(lines, search).filter((line) => filter === "all" || line.state === filter),
    [lines, search, filter],
  );

  return (
    <View style={styles.page}>
      <Backdrop />
      <StatusStrip />
      <SearchBar label={t("common.search")} placeholder={t("stock.placeholder")} value={text} onChange={setText} />
      <FlatList
        data={visible}
        contentContainerStyle={{ paddingBottom: space }}
        keyExtractor={(line) => line.product.id}
        renderItem={({ item }) => <StockRow line={item} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <>
            <PageHeader title={t("menu.inventory")} subtitle={t("page.inventory")} />
            <Choices<Filter>
              value={filter}
              onChange={(filtre) => router.setParams({ filtre })}
              options={[
                { value: "all", label: t("stock.all") },
                { value: "low", label: t("stock.low") },
                { value: "out", label: t("stock.out") },
              ]}
            />
            {levels.error && !levels.data && products.data ? (
              <Message tone="danger" text={errorText(t, levels.error)} action={{ label: t("common.retry"), onPress: () => void levels.refetch() }} />
            ) : filter === "all" && !search && lines.length ? (
              <Row title={t("count.title")} leading={<Icon name="clipboard-check-outline" />} onPress={() => router.push("/inventaire")} />
            ) : null}
          </>
        }
        ListEmptyComponent={
          products.data ? <Message text={t(products.data.length ? "stock.none" : "stock.empty")} /> : <QueryState query={products} />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void refresh().finally(() => setRefreshing(false));
            }}
          />
        }
      />
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
  }),
);
