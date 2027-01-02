import { useRouter } from "expo-router";
import { useState } from "react";
import { parseDay } from "@/features/local/dates";
import { mergeLines, newId, type Priority } from "@/features/local/rules";
import { keep } from "@/features/local/store";
import { useDepartments } from "@/features/requests/api";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Form, optionalText, textOf, type Values } from "@/ui/form";
import { PartLines, readLines, type DraftLine } from "@/ui/lines";
import { showToast } from "@/ui/toast";

export default function NewWorkOrderScreen() {
  const { t } = useText();
  const router = useRouter();
  const { agencyId } = useProfile();
  const departments = useDepartments().data ?? [];
  const [items, setItems] = useState<DraftLine[]>([]);
  const names = departments.map((department) => department.name || department.code || "").filter(Boolean);

  const save = async (values: Values) => {
    const now = new Date().toISOString();
    await keep("workOrders", {
      id: newId(),
      title: textOf(values, "title"),
      department: textOf(values, "department"),
      agencyId,
      priority: textOf(values, "priority") as Priority,
      status: "OPEN",
      startsOn: parseDay(textOf(values, "starts")) ?? undefined,
      endsOn: parseDay(textOf(values, "ends")) ?? undefined,
      note: optionalText(values, "note"),
      lines: mergeLines(readLines(items)!),
      createdAt: now,
      updatedAt: now,
    });
    showToast(t("common.saved"));
    router.back();
  };

  return (
    <Form
      fields={[
        { key: "title", label: t("work.name"), required: true, maxLength: 120 },
        names.length ? { key: "department", label: t("return.department"), kind: "select", required: true, options: names.map((name) => ({ value: name, label: name })) } : { key: "department", label: t("return.department"), required: true },
        { key: "priority", label: t("priority.title"), kind: "select", required: true, options: (["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const).map((value) => ({ value, label: t(`priority.${value}`) })) },
        { key: "starts", label: t("work.starts"), kind: "date" },
        { key: "ends", label: t("work.ends"), kind: "date" },
        { key: "note", label: t("common.note"), kind: "multiline" },
      ]}
      initial={{ priority: "MEDIUM" }}
      check={(values) => {
        const [starts, ends] = [parseDay(textOf(values, "starts")), parseDay(textOf(values, "ends"))];
        if (starts && ends && ends < starts) return t("work.badDates");
        return !items.length ? t("lines.none") : readLines(items) ? null : t("lines.invalid");
      }}
      submitLabel={t("common.save")}
      onSubmit={save}
    >
      <PartLines items={items} onChange={setItems} />
    </Form>
  );
}
