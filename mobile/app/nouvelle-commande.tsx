import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { dayText, parseDay } from "@/features/local/dates";
import { useLocalData } from "@/features/local/store";
import { createOrder, supplierName, useSuppliers } from "@/features/purchases/api";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Form, optionalText, textOf, type Values } from "@/ui/form";
import { draftOf, PartLines, readLines, type DraftLine } from "@/ui/lines";
import { showToast } from "@/ui/toast";

/** Une commande peut partir de rien, d'un devis accepté ou du plan de réapprovisionnement. */
export default function NewOrderScreen() {
  const { devis, lignes } = useLocalSearchParams<{ devis?: string; lignes?: string }>();
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { agencyId } = useProfile();
  const suppliers = useSuppliers();
  const contacts = useLocalData((state) => state.contacts);
  const quotation = useLocalData((state) => state.quotations.find((candidate) => candidate.id === devis));
  const [items, setItems] = useState<DraftLine[]>(() => (quotation ? quotation.lines.map(draftOf) : lignes ? (JSON.parse(lignes) as DraftLine[]) : []));

  const save = async (values: Values) => {
    const supplier = suppliers.data?.find((candidate) => candidate.id === values.supplier);
    const expected = parseDay(textOf(values, "expected"));
    const order = await createOrder({
      supplierId: supplier?.id,
      supplierName: supplier ? supplierName(supplier) : (quotation?.supplierName ?? ""),
      supplierAddress: supplier ? contacts[supplier.id]?.address : undefined,
      agencyId,
      expectedAt: expected ? `${expected}T12:00:00Z` : undefined,
      notes: optionalText(values, "notes"),
      lines: readLines(items)!.map((line) => ({ productId: line.productId, productName: line.name, sku: line.sku, qty: line.quantity, unitPrice: line.unitPrice || undefined })),
    });
    await client.invalidateQueries({ queryKey: ["orders"] });
    showToast(t("order.created"));
    if (order?.id) router.replace(`/commande/${order.id}`);
    else router.back();
  };

  return (
    <Form
      fields={[
        { key: "supplier", label: t("order.supplier"), kind: "select", required: true, options: (suppliers.data ?? []).map((supplier) => ({ value: supplier.id, label: supplierName(supplier) })) },
        { key: "expected", label: t("order.delivery"), kind: "date" },
        { key: "notes", label: t("common.note"), kind: "multiline" },
      ]}
      initial={{ supplier: quotation?.supplierId ?? "", expected: dayText(quotation?.validUntil), notes: quotation ? t("quote.ref", { number: quotation.number }) : "" }}
      check={() => (!items.length ? t("lines.none") : readLines(items) ? null : t("lines.invalid"))}
      submitLabel={t("order.create")}
      onSubmit={save}
    >
      <PartLines items={items} onChange={setItems} withPrice />
    </Form>
  );
}
