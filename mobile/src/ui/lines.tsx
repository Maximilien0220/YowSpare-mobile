import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { parseQuantity, searchLines } from "@/features/stock/rules";
import { useStockLines } from "@/features/stock/useStockLines";
import type { PartLine } from "@/features/local/rules";
import { useText } from "@/i18n";
import { Button, Field, Icon, Message, QuantityField, QueryState, Row, Section } from "./kit";
import { ShelfLabel } from "./stock";

export type DraftLine = { productId: string; name: string; sku?: string; quantity: string; price: string };

/** Lignes prêtes à enregistrer, ou null si une quantité ou un prix est incorrect. */
export const readLines = (drafts: DraftLine[]): PartLine[] | null => {
  const lines: PartLine[] = [];
  for (const draft of drafts) {
    const quantity = parseQuantity(draft.quantity);
    const price = draft.price.trim() ? Number(draft.price.replace(/\s/g, "").replace(",", ".")) : undefined;
    if (!quantity.ok || (price !== undefined && !(price >= 0))) return null;
    lines.push({ productId: draft.productId, name: draft.name, sku: draft.sku, quantity: quantity.value, unitPrice: price });
  }
  return lines;
};

export const draftOf = (line: PartLine): DraftLine => ({
  productId: line.productId,
  name: line.name,
  sku: line.sku,
  quantity: String(line.quantity),
  price: line.unitPrice === undefined ? "" : String(line.unitPrice),
});

/** Choix de pièces avec leur quantité et, pour un achat, leur prix. */
export function PartLines({ items, onChange, withPrice }: { items: DraftLine[]; onChange: (items: DraftLine[]) => void; withPrice?: boolean }) {
  const { t } = useText();
  const { lines, products } = useStockLines();
  const [picking, setPicking] = useState(items.length === 0);
  const [search, setSearch] = useState("");
  const candidates = search.trim()
    ? searchLines(lines, search).filter((line) => !items.some((item) => item.productId === line.product.id)).slice(0, 6)
    : [];
  const change = (index: number, patch: Partial<DraftLine>) => onChange(items.map((item, position) => (position === index ? { ...item, ...patch } : item)));

  return (
    <Section title={t("lines.title")}>
      {items.map((item, index) => {
        const line = lines.find((candidate) => candidate.product.id === item.productId);
        return (
          <View key={item.productId} style={styles.item}>
            <Row title={item.name} detail={item.sku} leading={<ShelfLabel bin={line?.bin} />} trailing={<View />} />
            <QuantityField label={t("common.quantity")} unit={line?.product.unit} value={item.quantity} onChange={(quantity) => change(index, { quantity })} />
            {withPrice ? <Field label={t("lines.price")} keyboardType="decimal-pad" value={item.price} onChangeText={(price) => change(index, { price })} /> : null}
            <Button kind="plain" tone="danger" label={t("request.remove")} onPress={() => onChange(items.filter((_, position) => position !== index))} />
          </View>
        );
      })}
      {picking ? (
        <>
          <Field label={t("request.addPart")} placeholder={t("stock.placeholder")} value={search} onChangeText={setSearch} autoCorrect={false} />
          {products.data ? null : <QueryState query={products} />}
          {candidates.map(({ product, bin }) => (
            <Row
              key={product.id}
              title={product.name ?? ""}
              detail={product.sku}
              leading={<ShelfLabel bin={bin} />}
              trailing={<Icon name="plus" />}
              onPress={() => {
                const price = product.defaultCostPrice === undefined ? "" : String(product.defaultCostPrice);
                onChange([...items, { productId: product.id, name: product.name ?? product.sku ?? "", sku: product.sku, quantity: "1", price }]);
                setSearch("");
                setPicking(false);
              }}
            />
          ))}
          {search.trim() && products.data && !candidates.length ? <Message text={t("stock.none")} /> : null}
        </>
      ) : (
        <View style={styles.add}>
          <Button kind="outline" icon="plus" label={t("request.addPart")} onPress={() => setPicking(true)} />
        </View>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({ item: { marginBottom: 12 }, add: { paddingHorizontal: 16, marginTop: 8 } });
