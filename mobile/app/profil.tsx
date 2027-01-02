import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { saveActor, useActor } from "@/features/gestion/api";
import { useText } from "@/i18n";
import { Form, optionalText } from "@/ui/form";
import { Page, QueryState } from "@/ui/kit";
import { showToast } from "@/ui/toast";

const KEYS = ["name", "contactPhone", "privateAddress", "businessAddress", "niu", "tradeRegistryNumber", "website", "businessProfile"] as const;

export default function ProfileScreen() {
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const actor = useActor();
  if (actor.data === undefined) return <Page><QueryState query={actor} /></Page>;
  return (
    <Form
      fields={[
        { key: "name", label: t("field.name"), required: true },
        { key: "contactPhone", label: t("field.phone"), kind: "phone" },
        { key: "privateAddress", label: t("profile.privateAddress") },
        { key: "businessAddress", label: t("profile.businessAddress") },
        { key: "niu", label: t("organization.taxNumber") },
        { key: "tradeRegistryNumber", label: t("organization.registration") },
        { key: "website", label: t("organization.website"), kind: "url" },
        { key: "businessProfile", label: t("profile.activity"), kind: "multiline" },
      ]}
      initial={Object.fromEntries(KEYS.map((key) => [key, actor.data?.[key] ?? ""]))}
      submitLabel={t("common.save")}
      onSubmit={async (values) => {
        await saveActor(Object.fromEntries(KEYS.map((key) => [key, optionalText(values, key)])), actor.data !== null);
        await client.invalidateQueries({ queryKey: ["actor"] });
        showToast(t("common.saved"));
        router.back();
      }}
    />
  );
}
