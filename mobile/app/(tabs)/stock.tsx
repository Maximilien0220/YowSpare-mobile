import { useLocalSearchParams, useRouter } from "expo-router";
import { useDeferredValue, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from "react-native";
import { searchLines } from "@/features/stock/rules";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, useText } from "@/i18n";
import { createStyles, fonts, useTheme, type Colors } from "@/theme";
import { Choices, Icon, Message, QueryState, Row } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { StockRow } from "@/ui/stock";

type Filter = "all" | "low" | "out";

export default function StockScreen() {
  const { t } = useText();
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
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
      <StatusStrip />
      <View style={styles.search}>
        <Icon name="magnify" color={colors.muted} />
        <TextInput
          accessibilityLabel={t("common.search")}
          placeholder={t("stock.placeholder")}
          placeholderTextColor={colors.muted}
          value={text}
          onChangeText={setText}
          autoCorrect={false}
          returnKeyType="search"
          style={styles.input}
        />
      </View>
      <Choices<Filter>
        value={filter}
        onChange={(filtre) => router.setParams({ filtre })}
        options={[
          { value: "all", label: t("stock.all") },
          { value: "low", label: t("stock.low") },
          { value: "out", label: t("stock.out") },
        ]}
      />
      <FlatList
        data={visible}
        keyExtractor={(line) => line.product.id}
        renderItem={({ item }) => <StockRow line={item} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          levels.error && !levels.data && products.data ? (
            <Message tone="danger" text={errorText(t, levels.error)} action={{ label: t("common.retry"), onPress: () => void levels.refetch() }} />
          ) : filter === "all" && !search && lines.length ? (
            <Row title={t("count.title")} leading={<Icon name="clipboard-check-outline" />} onPress={() => router.push("/inventaire")} />
          ) : undefined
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
    search: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, backgroundColor: c.sunken },
    input: { flex: 1, minHeight: 54, fontFamily: fonts.regular, fontSize: 16, color: c.text },
  }),
);
