import { useRouter } from "expo-router";
import { useAgencies, useEmployees, useRoles } from "@/features/gestion/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Row } from "@/ui/kit";
import { ListPage } from "@/ui/list";

export default function EmployeesScreen() {
  const { t } = useText();
  const router = useRouter();
  const allowed = can(useProfile().permissions, "hrm:employee:create");
  const roles = useRoles().data;
  const agencies = useAgencies().data;
  return (
    <ListPage
      query={useEmployees()}
      empty={t("employee.empty")}
      search={(employee) => `${employee.firstName} ${employee.lastName} ${employee.email}`}
      add={allowed ? { label: t("employee.new"), onPress: () => router.push("/employe") } : undefined}
      render={(employee) => (
        <Row
          title={[employee.firstName, employee.lastName].filter(Boolean).join(" ") || employee.email || ""}
          detail={[
            employee.roleName ?? roles?.find((role) => role.id === employee.roleId)?.name,
            employee.agencyName ?? agencies?.find((agency) => agency.id === employee.agencyId)?.name,
            employee.status === "PENDING" ? t("employee.pending") : employee.status && employee.status !== "ACTIVE" ? t("common.inactive") : null,
          ]
            .filter(Boolean)
            .join(", ")}
          onPress={() => router.push({ pathname: "/employe", params: { id: employee.id } })}
        />
      )}
    />
  );
}
