import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Image, StyleSheet, View } from "react-native";
import { useOutbox } from "@/features/movements/store";
import { pendingDelta, type MovementType } from "@/features/movements/outbox";
import { usePhoto } from "@/features/catalog/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useBalance, useMovements } from "@/features/stock/api";
import { stockState } from "@/features/stock/rules";
import { useStockLines } from "@/features/stock/useStockLines";
import { useText } from "@/i18n";
import { imageSource } from "@/kernel/kernelClient";
import { createStyles, type Colors } from "@/theme";
import { Button, Fact, Icon, Message, Page, QueryState, Row, Section, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { Gauge, ShelfLabel, stateTone } from "@/ui/stock";

const ACTIONS: MovementType[] = ["OUT", "IN", "TRANSFER"];

export default function PartScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, format } = useText();
  const styles = useStyles();
  const router = useRouter();
  const { agencyId, agencies, permissions } = useProfile();
  const { lines, products } = useStockLines();
  const balance = useBalance(id);
  const movements = useMovements(id);
  const entries = useOutbox((state) => state.entries);

  const line = lines.find((candidate) => candidate.product.id === id);
  const photo = usePhoto(line?.product);
  if (!line) {
    return (
      <Page>
        {products.data ? <Message text={t("part.missing")} /> : <QueryState query={products} />}
      </Page>
    );
  }

  const { product, bin } = line;
  const image = photo.data ?? product.imageUrl;
  const quantity = balance.data?.onHandQuantity ?? line.quantity;
  const state = stockState(quantity, product.minStockLevel);
  const delta = pendingDelta(entries, id, agencyId);
  const withUnit = (value?: number | null) =>
    typeof value === "number" ? [format.number(value), product.unit].filter(Boolean).join(" ") : undefined;
  const reserved = balance.data?.reservedQuantity;
  const canMove = can(permissions, "inventory:write");

  return (
    <Page
      footer={
        canMove
          ? ACTIONS.filter((type) => type !== "TRANSFER" || agencies.length > 1).map((type) => (
              <Button
                key={type}
                grow
                kind={type === "OUT" ? "primary" : "outline"}
                label={t(`move.do.${type}`)}
                onPress={() => router.push({ pathname: "/mouvement", params: { piece: id, type } })}
              />
            ))
          : undefined
      }
    >
      <Stack.Screen options={{ title: product.sku ?? "" }} />
      <StatusStrip />
      {image ? <Image source={imageSource(image)} style={styles.image} resizeMode="contain" accessibilityLabel={product.name} /> : null}
      <View style={styles.head}>
        <Text style={styles.name} accessibilityRole="header">
          {product.name}
        </Text>
        {product.description ? <Text tone="muted">{product.description}</Text> : null}
        <View style={styles.stock}>
          <ShelfLabel bin={bin} />
          <View style={styles.stockText}>
            <Text style={styles.quantity} tone={state === "ok" || state === "unknown" ? "text" : stateTone(state)}>
              {quantity === null ? "?" : format.number(quantity)}
            </Text>
            <Text tone={stateTone(state)}>{[product.unit, t(`state.${state}`).toLowerCase()].filter(Boolean).join(", ")}</Text>
          </View>
        </View>
        <Gauge quantity={quantity} min={product.minStockLevel} max={product.maxStockLevel} state={state} />
        {delta ? (
          <Text variant="small" tone="accent" style={styles.pending}>
            {t("part.pending", { delta: `${delta > 0 ? "+" : ""}${format.number(delta)}` })}
          </Text>
        ) : null}
      </View>

      <View style={styles.facts}>
        <Fact label={t("part.available")} value={reserved ? withUnit(balance.data?.availableQuantity) : undefined} />
        <Fact label={t("part.reserved")} value={reserved ? withUnit(reserved) : undefined} />
        <Fact label={t("part.min")} value={withUnit(product.minStockLevel)} />
        <Fact label={t("part.max")} value={withUnit(product.maxStockLevel)} />
        <Fact label={t("part.category")} value={product.categoryName} />
        <Fact
          label={t("part.cost")}
          value={typeof product.defaultCostPrice === "number" ? [format.number(product.defaultCostPrice), product.currency].filter(Boolean).join(" ") : undefined}
        />
      </View>

      {canMove ? (
        <Section title={t("part.more")}>
          <Row title={t("return.title")} leading={<Icon name="keyboard-return" />} onPress={() => router.push({ pathname: "/retour", params: { piece: id } })} />
          <Row title={t("count.part")} leading={<Icon name="clipboard-check-outline" />} onPress={() => router.push({ pathname: "/comptage", params: { piece: id } })} />
          <Row title={t("place.title")} leading={<Icon name="map-marker-outline" />} onPress={() => router.push({ pathname: "/emplacement", params: { piece: id } })} />
        </Section>
      ) : null}

      {can(permissions, "products:write") ? (
        <Section>
          <Row title={t("article.edit")} leading={<Icon name="pencil-outline" />} onPress={() => router.push({ pathname: "/article", params: { piece: id } })} />
          <Row title={t("photo.title")} leading={<Icon name="camera-outline" />} onPress={() => router.push({ pathname: "/photo", params: { piece: id } })} />
        </Section>
      ) : null}

      <Section title={t("part.history")}>
        <QueryState query={movements} />
        {movements.data?.length === 0 ? <Message text={t("part.noHistory")} /> : null}
        {movements.data?.slice(0, 20).map((movement) => {
          const entering = /IN(BOUND)?$/.test(movement.movementType ?? "");
          return (
            <View key={movement.id} style={styles.movement}>
              <View style={styles.movementText}>
                <Text variant="strong">{t(entering ? "move.IN" : "move.OUT")}</Text>
                <Text variant="small" tone="muted">
                  {[movement.occurredAt ? format.dateTime(movement.occurredAt) : null, movement.referenceNumber].filter(Boolean).join(", ")}
                </Text>
              </View>
              <Text variant="figure" style={styles.movementCount}>
                {`${entering ? "+" : "-"}${format.number(Math.abs(Number(movement.quantity ?? 0)))}`}
              </Text>
            </View>
          );
        })}
      </Section>
    </Page>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    image: { height: 200, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: c.line },
    head: { paddingHorizontal: 16, paddingTop: 20, gap: 4 },
    name: { fontFamily: "Roboto-Bold", fontSize: 25, lineHeight: 32 },
    stock: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 16, marginBottom: 6 },
    stockText: { flex: 1, flexDirection: "row", alignItems: "baseline", gap: 10, flexWrap: "wrap" },
    quantity: { fontFamily: "Roboto-Bold", fontSize: 44, lineHeight: 52, fontVariant: ["tabular-nums"] },
    pending: { marginTop: 8 },
    facts: { marginTop: 20, borderTopWidth: 1, borderColor: c.line },
    movement: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
    movementText: { flex: 1 },
    movementCount: { fontSize: 19 },
  }),
);
