import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { createPart, updatePart, useCategories, withdrawPart } from "@/features/catalog/api";
import { useBusinessSettings } from "@/features/gestion/api";
import { useProfile } from "@/features/session/useProfile";
import { useProducts } from "@/features/stock/api";
import { useText } from "@/i18n";
import { Form, numberOf, optionalText, textOf, type Values } from "@/ui/form";
import { Page, QueryState } from "@/ui/kit";
import { showToast } from "@/ui/toast";

export default function PartFormScreen() {
  const { piece } = useLocalSearchParams<{ piece?: string }>();
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { organization } = useProfile();
  const products = useProducts();
  const categories = useCategories();
  const settings = useBusinessSettings();

  if (!products.data || categories.isPending) return <Page><QueryState query={products.data ? categories : products} /></Page>;
  const product = products.data.find((candidate) => candidate.id === piece);
  const currency = product?.currency || products.data.find((candidate) => candidate.currency)?.currency || String(settings.data?.defaultCurrency || "XAF");

  const done = async (message: string) => {
    await Promise.all(["products", "levels"].map((key) => client.invalidateQueries({ queryKey: [key] })));
    showToast(message);
    router.back();
  };

  const save = async (values: Values) => {
    const input = {
      name: textOf(values, "name"),
      sku: textOf(values, "sku"),
      description: optionalText(values, "description"),
      barcode: optionalText(values, "barcode"),
      unit: optionalText(values, "unit"),
      category: categories.data?.find((category) => category.id === values.category),
      min: numberOf(values, "min"),
      max: numberOf(values, "max"),
      cost: numberOf(values, "cost"),
      currency: textOf(values, "currency").toUpperCase(),
    };
    if (!product) {
      await createPart(organization.id, input);
      return done(t("article.created"));
    }
    const complete = await updatePart(product, input);
    await done(t(complete ? "article.updated" : "article.updatedNoLevels"));
  };

  return (
    <>
      <Stack.Screen options={{ title: t(product ? "article.edit" : "article.new") }} />
      <Form
        fields={[
          { key: "name", label: t("field.name"), required: true },
          { key: "sku", label: t("article.sku"), required: true, maxLength: 60 },
          { key: "category", label: t("part.category"), kind: "select", options: (categories.data ?? []).map((category) => ({ value: category.id, label: category.name ?? category.code ?? "" })) },
          { key: "description", label: t("field.description"), kind: "multiline" },
          // Le noyau ne permet plus de changer l'unité ni le code-barres d'une pièce déjà créée.
          ...(product ? [] : ([{ key: "unit", label: t("article.unit"), placeholder: "pcs", maxLength: 20 }, { key: "barcode", label: t("article.barcode"), maxLength: 60 }] as const)),
          { key: "min", label: t("part.min"), kind: "number" },
          { key: "max", label: t("part.max"), kind: "number" },
          { key: "cost", label: t("part.cost"), kind: "number" },
          { key: "currency", label: t("field.currency"), required: true, maxLength: 3 },
        ]}
        initial={{
          name: product?.name ?? "", sku: product?.sku ?? "", category: product?.categoryId ?? "", description: product?.description ?? "",
          min: product?.minStockLevel?.toString() ?? "", max: product?.maxStockLevel?.toString() ?? "", cost: product?.defaultCostPrice?.toString() ?? "", currency,
        }}
        check={(values) => {
          const [min, max] = [numberOf(values, "min"), numberOf(values, "max")];
          return min !== null && max !== null && max < min ? t("article.minMax") : null;
        }}
        submitLabel={t("common.save")}
        onSubmit={save}
        danger={
          product
            ? {
                label: t("article.withdraw"),
                text: t("article.withdrawText"),
                onPress: async () => {
                  await withdrawPart(product.id);
                  await done(t("article.withdrawn"));
                  router.dismissTo("/stock");
                },
              }
            : undefined
        }
      />
    </>
  );
}
