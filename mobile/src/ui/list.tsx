import { useState, type ReactElement, type ReactNode } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Button, Field, Message, QueryState } from "./kit";
import { StatusStrip } from "./status";

type Source<T> = { data: T[] | undefined; isPending: boolean; error: unknown; isRefetching?: boolean; refetch: () => unknown };

/** Liste avec recherche, rafraîchissement, état vide et bouton d'ajout. */
export function ListPage<T extends { id: string }>({
  query, empty, render, search, add, header, footer,
}: {
  query: Source<T>;
  empty: string;
  render: (item: T) => ReactElement;
  search?: (item: T) => string;
  add?: { label: string; onPress: () => void };
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useText();
  const styles = useStyles();
  const [text, setText] = useState("");
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = query.data ?? [];
  const visible = search && words.length ? rows.filter((row) => words.every((word) => search(row).toLowerCase().includes(word))) : rows;
  return (
    <View style={styles.page}>
      <StatusStrip />
      <FlatList
        data={visible}
        keyExtractor={(row) => row.id}
        renderItem={({ item }) => render(item)}
        keyboardShouldPersistTaps="handled"
        refreshing={query.isRefetching ?? false}
        onRefresh={() => void query.refetch()}
        ListHeaderComponent={
          <>
            {header}
            {search && rows.length > 6 ? (
              <View style={styles.search}>
                <Field label={t("common.search")} value={text} onChangeText={setText} autoCorrect={false} />
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={query.data ? <Message text={rows.length ? t("list.none") : empty} /> : <QueryState query={query} />}
        ListFooterComponent={footer ? <>{footer}</> : undefined}
      />
      {add ? (
        <View style={styles.footer}>
          <Button grow icon="plus" label={add.label} onPress={add.onPress} />
        </View>
      ) : null}
    </View>
  );
}

/** Même présentation pour une liste gardée sur le téléphone. */
export const localQuery = <T,>(data: T[]): Source<T> => ({ data, isPending: false, error: null, refetch: () => undefined });

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    search: { paddingBottom: 14, marginTop: -6, borderBottomWidth: 1, borderColor: c.line },
    footer: { flexDirection: "row", paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderColor: c.line },
  }),
);
