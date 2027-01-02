import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { newId, type Incident, type Priority } from "@/features/local/rules";
import { keep, remove, useLocalData } from "@/features/local/store";
import { useText } from "@/i18n";
import { Form, textOf } from "@/ui/form";
import { showToast } from "@/ui/toast";

const TYPES: Incident["type"][] = ["STOCKOUT", "SUBSTITUTION", "SUPPLIER_DELAY", "QUALITY", "OTHER"];
const LEVELS: Priority[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export default function IncidentScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useText();
  const router = useRouter();
  const known = useLocalData((state) => state.incidents.find((incident) => incident.id === id));
  const done = () => {
    showToast(t("common.saved"));
    router.back();
  };
  return (
    <>
      <Stack.Screen options={{ title: t(known ? "incident.one" : "incident.new") }} />
      <Form
        fields={[
          { key: "title", label: t("incident.name"), required: true, maxLength: 120 },
          { key: "description", label: t("field.description"), kind: "multiline", required: true },
          { key: "type", label: t("incident.kind"), kind: "select", required: true, options: TYPES.map((value) => ({ value, label: t(`incident.type.${value}`) })) },
          { key: "severity", label: t("priority.title"), kind: "select", required: true, options: LEVELS.map((value) => ({ value, label: t(`priority.${value}`) })) },
          ...(known ? [{ key: "resolved", label: t("incident.resolved"), kind: "switch" as const }] : []),
        ]}
        initial={{ title: known?.title ?? "", description: known?.description ?? "", type: known?.type ?? "STOCKOUT", severity: known?.severity ?? "MEDIUM", resolved: known?.status === "RESOLVED" }}
        submitLabel={t("common.save")}
        onSubmit={async (values) => {
          const now = new Date().toISOString();
          await keep("incidents", {
            id: known?.id ?? newId(),
            title: textOf(values, "title"),
            description: textOf(values, "description"),
            type: values.type as Incident["type"],
            severity: values.severity as Priority,
            status: values.resolved === true ? "RESOLVED" : "OPEN",
            createdAt: known?.createdAt ?? now,
            updatedAt: now,
          });
          done();
        }}
        danger={known ? { label: t("common.delete"), text: t("common.deleteConfirm"), onPress: async () => { await remove("incidents", known.id); done(); } } : undefined}
      />
    </>
  );
}
