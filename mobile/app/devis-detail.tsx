import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { dayText } from "@/features/local/dates";
import { totalsOf, type QuotationStatus } from "@/features/local/rules";
import { keep, remove, useLocalData } from "@/features/local/store";
import { useProfile } from "@/features/session/useProfile";
import { useProducts } from "@/features/stock/api";
import { useText } from "@/i18n";
import { Button, Choices, Fact, Message, Page, Row, Section, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";

const STATUSES: QuotationStatus[] = ["DRAFT", "SENT", "ACCEPTED", "REFUSED"];

export default function QuotationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, format } = useText();
  const router = useRouter();
  const { organization } = useProfile();
  const quotation = useLocalData((state) => state.quotations.find((candidate) => candidate.id === id));
  const currency = useProducts().data?.find((product) => product.currency)?.currency ?? "";
  const [deleting, setDeleting] = useState(false);
  if (!quotation) return <Message text={t("list.missing")} />;

  const totals = totalsOf(quotation);
  const money = (value: number) => `${format.number(Math.round(value))} ${currency}`.trim();
  const rows: [string, number][] = [
    [t("quote.gross"), totals.gross],
    ...(totals.discount ? ([[t("quote.discountAmount"), -totals.discount]] as [string, number][]) : []),
    ...(quotation.vat ? ([[t("quote.vat"), totals.vat]] as [string, number][]) : []),
    [t("quote.total"), totals.total],
    ...(quotation.withholding ? ([[t("quote.withholding"), -totals.withholding]] as [string, number][]) : []),
    [t("quote.net"), totals.net],
  ];
  const share = () =>
    Share.share({
      title: quotation.number,
      message: [
        `${t("quote.request")} ${quotation.number}`,
        organization.name,
        "",
        `${t("order.supplier")} : ${quotation.supplierName}`,
        `${t("quote.validUntil")} : ${dayText(quotation.validUntil)}`,
        quotation.payment ? `${t("quote.payment")} : ${quotation.payment}` : null,
        "",
        ...quotation.lines.map((line) => `${line.quantity} x ${line.name}${line.sku ? ` (${line.sku})` : ""} : ${money(line.quantity * (line.unitPrice ?? 0))}`),
        "",
        ...rows.map(([label, value]) => `${label} : ${money(value)}`),
        quotation.note ? `\n${quotation.note}` : null,
      ].filter((line) => line !== null).join("\n"),
    });

  return (
    <Page
      footer={
        <>
          <Button grow kind="outline" icon="share-variant-outline" label={t("common.share")} onPress={() => void share()} />
          {quotation.status === "ACCEPTED" ? <Button grow label={t("quote.order")} onPress={() => router.push({ pathname: "/nouvelle-commande", params: { devis: id } })} /> : null}
        </>
      }
    >
      <Stack.Screen options={{ title: quotation.number }} />
      <StatusStrip />
      <Section title={quotation.supplierName}>
        <Choices<QuotationStatus>
          value={quotation.status}
          onChange={(status) => void keep("quotations", { ...quotation, status, updatedAt: new Date().toISOString() })}
          options={STATUSES.map((value) => ({ value, label: t(`quote.status.${value}`) }))}
        />
        <Fact label={t("quote.issuedOn")} value={dayText(quotation.issuedOn)} />
        <Fact label={t("quote.validUntil")} value={dayText(quotation.validUntil)} />
        <Fact label={t("quote.payment")} value={quotation.payment} />
      </Section>
      <Section title={t("lines.title")}>
        {quotation.lines.map((line) => (
          <Row key={line.productId} title={line.name} detail={`${format.number(line.quantity)} x ${money(line.unitPrice ?? 0)}`} trailing={<Text variant="strong">{money(line.quantity * (line.unitPrice ?? 0))}</Text>} />
        ))}
      </Section>
      <Section title={t("quote.totals")}>
        {rows.map(([label, value]) => <Fact key={label} label={label} value={money(value)} />)}
      </Section>
      {quotation.note ? <Message text={quotation.note} /> : null}
      <View style={styles.actions}>
        {deleting ? (
          <>
            <Button kind="outline" label={t("common.cancel")} onPress={() => setDeleting(false)} />
            <Button kind="outline" tone="danger" label={t("common.delete")} onPress={() => { router.back(); void remove("quotations", id); }} />
          </>
        ) : (
          <>
            <Button kind="outline" label={t("common.edit")} onPress={() => router.push({ pathname: "/devis-nouveau", params: { id } })} />
            <Button kind="plain" tone="danger" label={t("common.delete")} onPress={() => setDeleting(true)} />
          </>
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, padding: 16, marginTop: 12 } });
