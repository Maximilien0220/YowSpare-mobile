import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { createRequest, useDepartments } from "@/features/requests/api";
import { parseQuantity, searchLines } from "@/features/stock/rules";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, useText } from "@/i18n";
import { Button, Field, Icon, Message, Page, QuantityField, QueryState, Row, Section } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { ShelfLabel } from "@/ui/stock";
import { showToast } from "@/ui/toast";
import { StyleSheet, View } from "react-native";

type Item = { productId: string; quantity: string };

export default function NewRequestScreen() {
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const departments = useDepartments();
  const { lines, products } = useStockLines();
  const [department, setDepartment] = useState("");
  const [reason, setReason] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [picking, setPicking] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const departmentId = department || (departments.data?.length === 1 ? departments.data[0]!.id : "");
  const candidates = search.trim()
    ? searchLines(lines, search).filter((line) => !items.some((item) => item.productId === line.product.id)).slice(0, 6)
    : [];

  const send = async () => {
    const parsed = items.map((item) => ({ productId: item.productId, result: parseQuantity(item.quantity) }));
    if (!departmentId || !reason.trim() || !items.length) return setError(t("request.incomplete"));
    if (parsed.some((item) => !item.result.ok)) return setError(t("move.invalid"));
    setBusy(true);
    setError(null);
    try {
      await createRequest({
        departmentId,
        reasonText: reason.trim(),
        items: parsed.flatMap(({ productId, result }) => (result.ok ? [{ productId, quantity: result.value }] : [])),
      });
      await client.invalidateQueries({ queryKey: ["requests"] });
      showToast(t("request.sent"));
      router.back();
    } catch (failure) {
      setError(errorText(t, failure));
      setBusy(false);
    }
  };

  return (
    <Page footer={<Button grow label={t("request.send")} busy={busy} onPress={() => void send()} />}>
      <StatusStrip />
      {error ? <Message tone="danger" text={error} /> : null}
      <Section title={t("request.department")}>
        <QueryState query={departments} />
        {departments.data?.length === 0 ? <Message text={t("request.noDepartment")} /> : null}
        {departments.data?.map((option) => (
          <Row
            key={option.id}
            title={option.name || option.code || option.id.slice(0, 8)}
            selected={option.id === departmentId}
            trailing={option.id === departmentId ? undefined : <View />}
            onPress={() => setDepartment(option.id)}
          />
        ))}
      </Section>
      <Field label={t("request.reason")} placeholder={t("request.reasonPlaceholder")} value={reason} onChangeText={setReason} multiline maxLength={300} />
      <Section title={t("request.parts")}>
        {items.map((item, index) => {
          const line = lines.find((candidate) => candidate.product.id === item.productId);
          return (
            <View key={item.productId} style={styles.item}>
              <Row title={line?.product.name ?? ""} detail={line?.product.sku} leading={<ShelfLabel bin={line?.bin} />} trailing={<View />} />
              <QuantityField
                label={t("common.quantity")}
                unit={line?.product.unit}
                value={item.quantity}
                onChange={(quantity) => setItems(items.map((other, position) => (position === index ? { ...other, quantity } : other)))}
              />
              <Button kind="plain" tone="danger" label={t("request.remove")} onPress={() => setItems(items.filter((_, position) => position !== index))} />
            </View>
          );
        })}
        {picking ? (
          <>
            <Field label={t("request.addPart")} placeholder={t("stock.placeholder")} value={search} onChangeText={setSearch} autoCorrect={false} />
            {products.data ? null : <QueryState query={products} />}
            {candidates.map((line) => (
              <Row
                key={line.product.id}
                title={line.product.name ?? ""}
                detail={line.product.sku}
                leading={<ShelfLabel bin={line.bin} />}
                trailing={<Icon name="plus" />}
                onPress={() => {
                  setItems([...items, { productId: line.product.id, quantity: "1" }]);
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
    </Page>
  );
}

const styles = StyleSheet.create({ item: { marginBottom: 12 }, add: { paddingHorizontal: 16, marginTop: 8 } });
