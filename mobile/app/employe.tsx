import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { inviteEmployee, removeEmployee, useAgencies, useEmployees, useRoles } from "@/features/gestion/api";
import { isStrongPassword } from "@/features/gestion/rules";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Form, textOf } from "@/ui/form";
import { Fact, Page, QueryState } from "@/ui/kit";
import { showToast } from "@/ui/toast";

export default function EmployeeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, format } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { organization, agencyId, permissions, user } = useProfile();
  const employees = useEmployees();
  const roles = useRoles();
  const agencies = useAgencies();
  if (!roles.data || !agencies.data || (id && !employees.data)) return <Page><QueryState query={!roles.data ? roles : !agencies.data ? agencies : employees} /></Page>;

  const done = async (message: string) => {
    await client.invalidateQueries({ queryKey: ["employees"] });
    showToast(message);
    router.back();
  };

  const employee = employees.data?.find((candidate) => candidate.id === id);
  if (employee) {
    // Le noyau n'offre pas de modification ici : comme sur le site, on consulte ou on retire.
    const removable = can(permissions, "hrm:employee:terminate") && employee.userId !== user.id;
    return (
      <>
        <Stack.Screen options={{ title: [employee.firstName, employee.lastName].filter(Boolean).join(" ") }} />
        <Form
          fields={[]}
          header={
            <>
              <Fact label={t("login.email")} value={employee.email} />
              <Fact label={t("employee.role")} value={employee.roleName ?? roles.data.find((role) => role.id === employee.roleId)?.name} />
              <Fact label={t("account.agency")} value={employee.agencyName ?? agencies.data.find((agency) => agency.id === employee.agencyId)?.name} />
              <Fact label={t("employee.since")} value={employee.joinedAt ? format.date(employee.joinedAt) : undefined} />
            </>
          }
          submitLabel={t("common.back")}
          onSubmit={async () => router.back()}
          danger={removable ? { label: t("employee.remove"), text: t("employee.removeText"), onPress: () => removeEmployee(employee.id).then(() => done(t("employee.removed"))) } : undefined}
        />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: t("employee.new") }} />
      <Form
        fields={[
          { key: "firstName", label: t("field.firstName"), required: true, maxLength: 80 },
          { key: "lastName", label: t("field.lastName"), required: true, maxLength: 80 },
          { key: "email", label: t("login.email"), kind: "email", required: true },
          { key: "password", label: t("employee.password"), kind: "password", required: true, hint: t("employee.passwordHint") },
          { key: "role", label: t("employee.role"), kind: "select", required: true, options: roles.data.map((role) => ({ value: role.id, label: role.name ?? role.code ?? "" })) },
          { key: "agency", label: t("account.agency"), kind: "select", required: true, options: agencies.data.map((agency) => ({ value: agency.id, label: agency.name ?? "" })) },
        ]}
        initial={{ agency: agencyId }}
        check={(values) => (isStrongPassword(String(values.password ?? "")) ? null : t("employee.passwordHint"))}
        submitLabel={t("employee.create")}
        onSubmit={async (values) => {
          await inviteEmployee(organization.id, {
            firstName: textOf(values, "firstName"), lastName: textOf(values, "lastName"), email: textOf(values, "email").toLowerCase(),
            password: String(values.password), roleId: textOf(values, "role"), agencyId: textOf(values, "agency"),
          });
          await done(t("employee.created"));
        }}
      />
    </>
  );
}
