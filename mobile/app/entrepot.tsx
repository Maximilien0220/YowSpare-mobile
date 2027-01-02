import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { saveRacks, useCategories, useRacks } from "@/features/catalog/api";
import { rackOf } from "@/features/catalog/rules";
import { byShelf } from "@/features/inventory/rules";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, useText } from "@/i18n";
import { Icon, Message, Page, QueryState, Row, Section } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { StockRow } from "@/ui/stock";
import { View } from "react-native";
import { showToast } from "@/ui/toast";

const RACKS = ["A", "B", "C", "D", "E", "F"];

/** Le plan du site sous forme de rayonnages : ce que chacun contient et la catégorie qui lui est réservée. */
export default function WarehouseScreen() {
  const { t } = useText();
  const client = useQueryClient();
  const { agencyId, permissions } = useProfile();
  const { lines, products } = useStockLines();
  const racks = useRacks();
  const categories = useCategories();
  const [open, setOpen] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowed = can(permissions, "inventory:write");
  const used = [...new Set([...RACKS, ...lines.flatMap((line) => rackOf(line.bin) ?? [])])].sort();
  const without = lines.filter((line) => !rackOf(line.bin));

  const reserve = async (rack: string, name: string | null) => {
    setError(null);
    const { [rack]: _, ...others } = racks.data ?? {};
    try {
      await saveRacks(agencyId, name ? { ...others, [rack]: name } : others);
      await client.invalidateQueries({ queryKey: ["racks"] });
      showToast(t("common.saved"));
      setChoosing(false);
    } catch (failure) {
      setError(errorText(t, failure));
    }
  };

  const count = (size: number) => (size === 1 ? t("request.items.one") : t("request.items.other", { count: size }));
  return (
    <Page>
      <StatusStrip />
      {error ? <Message tone="danger" text={error} /> : null}
      {products.data ? null : <QueryState query={products} />}
      {used.map((rack) => {
        const content = byShelf(lines.filter((line) => rackOf(line.bin) === rack));
        const shown = open === rack;
        return (
          <View key={rack}>
            <Row
              title={t("warehouse.rack", { rack })}
              detail={[racks.data?.[rack], count(content.length)].filter(Boolean).join(", ")}
              trailing={<Icon name={shown ? "chevron-up" : "chevron-down"} />}
              onPress={() => {
                setOpen(shown ? null : rack);
                setChoosing(false);
              }}
            />
            {shown ? (
              <>
                {allowed && racks.data && RACKS.includes(rack) ? (
                  <Row title={t("warehouse.reserve")} detail={racks.data[rack] ?? t("warehouse.free")} leading={<Icon name="tag-outline" />} onPress={() => setChoosing(!choosing)} />
                ) : null}
                {choosing ? (
                  <Section>
                    <Row title={t("warehouse.free")} selected={!racks.data?.[rack]} onPress={() => void reserve(rack, null)} />
                    {(categories.data ?? []).map((category) => (
                      <Row key={category.id} title={category.name ?? ""} selected={racks.data?.[rack] === category.name} onPress={() => void reserve(rack, category.name ?? null)} />
                    ))}
                  </Section>
                ) : null}
                {content.map((line) => <StockRow key={line.product.id} line={line} />)}
                {content.length ? null : <Message text={t("warehouse.empty")} />}
              </>
            ) : null}
          </View>
        );
      })}
      {without.length ? (
        <Section title={t("warehouse.without")}>
          {without.map((line) => <StockRow key={line.product.id} line={line} />)}
        </Section>
      ) : null}
    </Page>
  );
}
