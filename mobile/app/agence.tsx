import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { saveAgency, useAgencies } from "@/features/gestion/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Form, textOf, type Values } from "@/ui/form";
import { Page, QueryState } from "@/ui/kit";
import { showToast } from "@/ui/toast";

export default function AgencyScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { organization, permissions } = useProfile();
  const agencies = useAgencies();
  if (!agencies.data) return <Page><QueryState query={agencies} /></Page>;
  const agency = agencies.data.find((candidate) => candidate.id === id);
  const otherSeat = agencies.data.some((candidate) => candidate.isHeadquarter && candidate.active !== false && candidate.id !== id);

  const save = async (values: Values) => {
    const seat = values.seat === true && values.active === true;
    await saveAgency(
      organization.id,
      {
        name: textOf(values, "name"),
        location: textOf(values, "location") || undefined,
        city: textOf(values, "city") || undefined,
        agencyType: agency?.agencyType || "BRANCH",
        isHeadquarter: seat,
        active: values.active === true,
      },
      agency,
    );
    await client.invalidateQueries({ queryKey: ["agencies"] });
    showToast(t("common.saved"));
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: agency?.name ?? t("agency.new") }} />
      <Form
        readOnly={!can(permissions, "organizations:write")}
        fields={[
          { key: "name", label: t("field.name"), required: true, maxLength: 80 },
          { key: "location", label: t("field.address") },
          { key: "city", label: t("field.city"), maxLength: 80 },
          { key: "seat", label: t("agency.headquarter"), kind: "switch" },
          { key: "active", label: t("field.active"), kind: "switch" },
        ]}
        initial={{ name: agency?.name ?? "", location: agency?.location ?? "", city: agency?.city ?? "", seat: agency?.isHeadquarter ?? false, active: agency?.active !== false }}
        // Le site applique les deux mêmes règles : un seul siège, et jamais aucun.
        check={(values) =>
          values.seat === true && otherSeat ? t("agency.oneSeat") : agency?.isHeadquarter && !otherSeat && (values.active !== true || values.seat !== true) ? t("agency.needSeat") : null
        }
        submitLabel={t("common.save")}
        onSubmit={save}
      />
    </>
  );
}
