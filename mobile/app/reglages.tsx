import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { saveBusinessSettings, useBusinessSettings } from "@/features/gestion/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText, type TextKey } from "@/i18n";
import { Form, numberOf, optionalText, textOf } from "@/ui/form";
import { Page, QueryState } from "@/ui/kit";
import { showToast } from "@/ui/toast";

const SWITCHES = [
  "lowStockAlert", "preventiveMaintenanceAlert", "requireReturnApproval", "requireSalesOrderApproval", "negotiateSellingPrice", "sellingPriceIncludeVat", "authorizeExceptionalDiscount", "printLogo",
] as const;

export default function SettingsScreen() {
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const allowed = can(useProfile().permissions, "settings:write");
  const settings = useBusinessSettings();
  if (!settings.data) return <Page><QueryState query={settings} /></Page>;
  const known = settings.data;
  const text = (key: string, fallback = "") => String(known[key] ?? fallback);
  return (
    <Form
      readOnly={!allowed}
      fields={[
        { key: "defaultCurrency", label: t("field.currency"), required: true, maxLength: 3 },
        ...SWITCHES.map((key) => ({ key, label: t(`settings.${key}` as TextKey), kind: "switch" as const })),
        { key: "grantableDiscountRate", label: t("settings.discount"), kind: "number" },
        { key: "prefixOfVatInvoiceNumber", label: t("settings.invoicePrefix"), required: true, maxLength: 12 },
        { key: "lengthOfVatInvoiceNumber", label: t("settings.invoiceLength"), kind: "number", required: true },
        { key: "paperFormat", label: t("settings.paper"), required: true, maxLength: 10 },
        { key: "legalIdentity", label: t("settings.legalIdentity") },
        { key: "taxIdentifier", label: t("organization.taxNumber") },
      ]}
      initial={{
        defaultCurrency: text("defaultCurrency", "XAF"), grantableDiscountRate: text("grantableDiscountRate", "0"), prefixOfVatInvoiceNumber: text("prefixOfVatInvoiceNumber", "FAC"),
        lengthOfVatInvoiceNumber: text("lengthOfVatInvoiceNumber", "8"), paperFormat: text("paperFormat", "A4"), legalIdentity: text("legalIdentity"), taxIdentifier: text("taxIdentifier"),
        ...Object.fromEntries(SWITCHES.map((key) => [key, known[key] === true])),
      }}
      check={(values) => {
        const length = numberOf(values, "lengthOfVatInvoiceNumber") ?? 0;
        if (!Number.isInteger(length) || length < 1 || length > 32) return t("settings.badLength");
        return (numberOf(values, "grantableDiscountRate") ?? 0) > 100 ? t("settings.badDiscount") : null;
      }}
      submitLabel={t("common.save")}
      onSubmit={async (values) => {
        await saveBusinessSettings({
          ...Object.fromEntries(SWITCHES.map((key) => [key, values[key] === true])),
          defaultCurrency: textOf(values, "defaultCurrency").toUpperCase(),
          grantableDiscountRate: numberOf(values, "grantableDiscountRate") ?? 0,
          lengthOfVatInvoiceNumber: numberOf(values, "lengthOfVatInvoiceNumber"),
          prefixOfVatInvoiceNumber: textOf(values, "prefixOfVatInvoiceNumber").toUpperCase(),
          paperFormat: textOf(values, "paperFormat").toUpperCase(),
          legalIdentity: optionalText(values, "legalIdentity"),
          taxIdentifier: optionalText(values, "taxIdentifier"),
        });
        await client.invalidateQueries({ queryKey: ["settings"] });
        showToast(t("common.saved"));
        router.back();
      }}
    />
  );
}
