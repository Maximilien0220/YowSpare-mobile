import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { pendingDelta } from "@/features/movements/outbox";
import { useOutbox } from "@/features/movements/store";
import { useProfile } from "@/features/session/useProfile";
import type { StockLine, StockState } from "@/features/stock/rules";
import { useText } from "@/i18n";
import { createStyles, fonts, type Colors } from "@/theme";
import { Row, Text } from "./kit";

/** L'étiquette collée sur le rayonnage : allée et travée en grand, niveau en dessous. */
export const ShelfLabel = ({ bin }: { bin?: string }) => {
  const styles = useStyles();
  const { t } = useText();
  const parts = (bin ?? "").split("-");
  const level = parts.length > 2 ? parts.pop() : undefined;
  return (
    <View style={[styles.label, !bin && styles.labelEmpty]} accessibilityLabel={bin ?? t("stock.noBin")}>
      {bin ? (
        <>
          <Text style={styles.labelMain} numberOfLines={1} adjustsFontSizeToFit>
            {parts.join("-")}
          </Text>
          {level ? <Text style={styles.labelLevel}>{level}</Text> : null}
        </>
      ) : (
        <Text variant="small" tone="muted" style={styles.labelNone}>
          {t("stock.noBin")}
        </Text>
      )}
    </View>
  );
};

/** Niveau de remplissage entre zéro et le seuil maximal. Le trait vertical marque le seuil minimal. */
export const Gauge = ({ quantity, min, max, state }: { quantity: number | null; min?: number | null; max?: number | null; state: StockState }) => {
  const styles = useStyles();
  if (typeof min !== "number" || quantity === null) return null;
  const top = Math.max(typeof max === "number" ? max : 0, min * 2, quantity, 1);
  const percent = (value: number) => `${Math.min(100, Math.max(0, (value / top) * 100))}%` as const;
  return (
    <View style={styles.gauge} importantForAccessibility="no-hide-descendants">
      <View style={[styles.gaugeFill, state !== "ok" && styles.gaugeLow, { width: percent(quantity) }]} />
      <View style={[styles.gaugeMin, { left: percent(min) }]} />
    </View>
  );
};

export const stateTone = (state: StockState) => (state === "out" ? "danger" : state === "low" ? "accent" : "muted");

export const StockRow = ({ line }: { line: StockLine }) => {
  const { t, format } = useText();
  const router = useRouter();
  const styles = useStyles();
  const { agencyId } = useProfile();
  const entries = useOutbox((state) => state.entries);
  const delta = pendingDelta(entries, line.product.id, agencyId);
  const { product, quantity, state } = line;
  return (
    <Row
      title={product.name || product.sku || product.id}
      detail={product.sku}
      leading={<ShelfLabel bin={line.bin} />}
      onPress={() => router.push(`/piece/${product.id}`)}
      trailing={
        <View style={styles.count}>
          <Text variant="figure" tone={state === "ok" || state === "unknown" ? "text" : stateTone(state)}>
            {quantity === null ? "?" : format.number(quantity + delta)}
          </Text>
          {state === "ok" ? null : (
            <Text variant="small" tone={stateTone(state)}>
              {t(`state.${state}`)}
            </Text>
          )}
        </View>
      }
    >
      <Gauge quantity={quantity} min={product.minStockLevel} max={product.maxStockLevel} state={state} />
    </Row>
  );
};

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
  label: { width: 58, height: 50, borderRadius: 3, backgroundColor: c.bar, alignItems: "center", justifyContent: "center", paddingHorizontal: 5, borderWidth: 1, borderColor: c.bar },
  labelEmpty: { backgroundColor: "transparent", borderColor: c.line },
  labelMain: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: c.onBar },
  labelLevel: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 18, color: c.onBarMuted },
  labelNone: { fontSize: 12, lineHeight: 15, textAlign: "center" },
  gauge: { height: 6, marginTop: 8, marginBottom: 2, backgroundColor: c.line, borderRadius: 1 },
  gaugeFill: { height: 6, backgroundColor: c.muted, borderRadius: 1 },
  gaugeLow: { backgroundColor: c.accent },
  gaugeMin: { position: "absolute", top: -3, width: 2, height: 12, backgroundColor: c.text },
  count: { alignItems: "flex-end", minWidth: 64 },
}),
);
