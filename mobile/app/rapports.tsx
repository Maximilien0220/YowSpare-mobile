import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { useAgencyMovements } from "@/features/gestion/api";
import { reportOf, toCsv } from "@/features/gestion/rules";
import { useProducts } from "@/features/stock/api";
import { useStockLines } from "@/features/stock/useStockLines";
import { useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Button, Choices, Fact, Message, Page, QueryState, Section, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";

type Period = "7" | "30" | "90";

const Bar = ({ label, value, share, tone }: { label: string; value: string; share: number; tone?: boolean }) => {
  const styles = useStyles();
  return (
    <View style={styles.bar} accessible accessibilityLabel={`${label} : ${value}`}>
      <View style={styles.barText}>
        <Text style={styles.barLabel} numberOfLines={1}>{label}</Text>
        <Text variant="strong">{value}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, tone && styles.fillTone, { width: `${Math.round(Math.min(1, Math.max(0, share)) * 100)}%` }]} />
      </View>
    </View>
  );
};

export default function ReportScreen() {
  const { t, format } = useText();
  const [period, setPeriod] = useState<Period>("30");
  const { lines } = useStockLines();
  const movements = useAgencyMovements();
  const currency = useProducts().data?.find((product) => product.currency)?.currency ?? "";
  const report = reportOf(lines, movements.data ?? [], Number(period));
  const flow = Math.max(report.entered, report.left, 1);

  const share = () =>
    Share.share({
      title: t("report.title"),
      message: toCsv([
        [t("article.sku"), t("field.name"), t("part.bin"), t("part.onHand"), t("part.min"), t("part.cost")],
        ...lines.map((line) => [line.product.sku, line.product.name, line.bin, line.quantity, line.product.minStockLevel, line.product.defaultCostPrice]),
      ]),
    });

  return (
    <Page footer={lines.length ? <Button grow kind="outline" icon="share-variant-outline" label={t("report.share")} onPress={() => void share()} /> : undefined}>
      <StatusStrip />
      <Section title={t("report.state")}>
        <Fact label={t("report.parts")} value={format.number(report.parts)} />
        <Fact label={t("report.value")} value={`${format.number(Math.round(report.value))} ${currency}`.trim()} />
        <Bar label={t("state.ok")} value={format.number(report.ok)} share={report.ok / Math.max(1, report.parts)} />
        <Bar label={t("state.low")} value={format.number(report.low)} share={report.low / Math.max(1, report.parts)} tone />
        <Bar label={t("state.out")} value={format.number(report.out)} share={report.out / Math.max(1, report.parts)} tone />
      </Section>
      <Section title={t("report.flow")}>
        <Choices<Period> value={period} onChange={setPeriod} options={(["7", "30", "90"] as const).map((value) => ({ value, label: t("report.days", { count: value }) }))} />
        <QueryState query={movements} />
        {movements.data ? (
          <>
            <Bar label={t("report.entered")} value={format.number(report.entered)} share={report.entered / flow} />
            <Bar label={t("report.left")} value={format.number(report.left)} share={report.left / flow} />
          </>
        ) : null}
      </Section>
      <Section title={t("report.top")}>
        {report.top.map(({ line, quantity }) => (
          <Bar key={line.product.id} label={line.product.name ?? ""} value={format.number(quantity)} share={quantity / report.top[0]!.quantity} />
        ))}
        {movements.data && !report.top.length ? <Message text={t("report.noUse")} /> : null}
      </Section>
    </Page>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    bar: { paddingHorizontal: 16, paddingVertical: 10, gap: 6 },
    barText: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
    barLabel: { flex: 1 },
    track: { height: 8, backgroundColor: c.line, borderRadius: 4 },
    fill: { height: 8, backgroundColor: c.primary, borderRadius: 4 },
    fillTone: { backgroundColor: c.accent },
  }),
);
