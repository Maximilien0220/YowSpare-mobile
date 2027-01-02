import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { addDays, dayText, parseDay } from "@/features/local/dates";
import { mergeLines, newId, type Quotation } from "@/features/local/rules";
import { keep, useLocalData } from "@/features/local/store";
import { supplierName, useSuppliers } from "@/features/purchases/api";
import { useText } from "@/i18n";
import { Form, numberOf, optionalText, textOf, type Values } from "@/ui/form";
import { draftOf, PartLines, readLines, type DraftLine } from "@/ui/lines";
import { Page, QueryState } from "@/ui/kit";

export default function QuotationFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useText();
  const router = useRouter();
  const suppliers = useSuppliers();
  const known = useLocalData((state) => state.quotations.find((quotation) => quotation.id === id));
  const [items, setItems] = useState<DraftLine[]>(() => known?.lines.map(draftOf) ?? []);
  if (!suppliers.data) return <Page><QueryState query={suppliers} /></Page>;

  const save = async (values: Values) => {
    const supplier = suppliers.data.find((candidate) => candidate.id === values.supplier)!;
    const now = new Date().toISOString();
    const quotation: Quotation = {
      id: known?.id ?? newId(),
      number: known?.number ?? `RFQ-${addDays(0).replace(/-/g, "")}-${1000 + Math.floor(Math.random() * 9000)}`,
      status: known?.status ?? "DRAFT",
      createdAt: known?.createdAt ?? now,
      updatedAt: now,
      supplierId: supplier.id,
      supplierName: supplierName(supplier),
      payment: textOf(values, "payment"),
      discountPct: numberOf(values, "discount") ?? 0,
      vat: values.vat === true,
      withholding: values.withholding === true,
      issuedOn: known?.issuedOn ?? addDays(0),
      validUntil: parseDay(textOf(values, "valid")) ?? undefined,
      note: optionalText(values, "note"),
      lines: mergeLines(readLines(items)!),
    };
    await keep("quotations", quotation);
    router.dismissTo("/devis");
    router.push({ pathname: "/devis-detail", params: { id: quotation.id } });
  };

  return (
    <Form
      fields={[
        { key: "supplier", label: t("order.supplier"), kind: "select", required: true, options: suppliers.data.map((supplier) => ({ value: supplier.id, label: supplierName(supplier) })) },
        { key: "valid", label: t("quote.validUntil"), kind: "date", required: true },
        { key: "payment", label: t("quote.payment") },
        { key: "discount", label: t("quote.discount"), kind: "number", maxLength: 5 },
        { key: "vat", label: t("quote.applyVat"), kind: "switch" },
        { key: "withholding", label: t("quote.applyWithholding"), kind: "switch" },
        { key: "note", label: t("common.note"), kind: "multiline" },
      ]}
      initial={{
        supplier: known?.supplierId ?? "", valid: dayText(known?.validUntil ?? addDays(30)), payment: known?.payment ?? "", discount: String(known?.discountPct ?? 0),
        vat: known?.vat ?? true, withholding: known?.withholding ?? true, note: known?.note ?? "",
      }}
      check={(values) => ((numberOf(values, "discount") ?? 0) > 100 ? t("settings.badDiscount") : !items.length ? t("lines.none") : readLines(items) ? null : t("lines.invalid"))}
      submitLabel={t("common.save")}
      onSubmit={save}
    >
      <PartLines items={items} onChange={setItems} withPrice />
    </Form>
  );
}
