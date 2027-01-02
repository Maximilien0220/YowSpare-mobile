import { useRouter } from "expo-router";
import { useAgencies, useAllDepartments } from "@/features/gestion/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Row } from "@/ui/kit";
import { ListPage } from "@/ui/list";

export default function DepartmentsScreen() {
  const { t } = useText();
  const router = useRouter();
  const allowed = can(useProfile().permissions, "organizations:write");
  const agencies = useAgencies().data;
  return (
    <ListPage
      query={useAllDepartments()}
      empty={t("department.empty")}
      search={(department) => `${department.name} ${department.code}`}
      add={allowed ? { label: t("department.new"), onPress: () => router.push("/service") } : undefined}
      render={(department) => (
        <Row
          title={department.name || department.code || ""}
          detail={[agencies?.find((agency) => agency.id === department.agencyId)?.name, department.active === false ? t("common.inactive") : null].filter(Boolean).join(", ")}
          onPress={() => router.push({ pathname: "/service", params: { id: department.id } })}
        />
      )}
    />
  );
}
