import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  addDepartmentMember, createDepartment, deleteDepartment, removeDepartmentMember, updateDepartment, useAgencies, useAllDepartments, useDepartmentMembers, useEmployees,
} from "@/features/gestion/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { errorText, useText } from "@/i18n";
import { Form, textOf, type Values } from "@/ui/form";
import { Icon, Message, Page, QueryState, Row, Section } from "@/ui/kit";
import { showToast } from "@/ui/toast";

export default function DepartmentScreen() {
  const { id = "" } = useLocalSearchParams<{ id?: string }>();
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { agencyId, permissions } = useProfile();
  const departments = useAllDepartments();
  const agencies = useAgencies();
  const allowed = can(permissions, "organizations:write");
  if (!departments.data || !agencies.data) return <Page><QueryState query={departments.data ? agencies : departments} /></Page>;
  const department = departments.data.find((candidate) => candidate.id === id);

  const done = async () => {
    await Promise.all(["allDepartments", "departments"].map((key) => client.invalidateQueries({ queryKey: [key] })));
    showToast(t("common.saved"));
    router.back();
  };
  const save = async (values: Values) => {
    const body = { name: textOf(values, "name"), active: values.active === true };
    if (department) await updateDepartment(department.id, body);
    else await createDepartment({ ...body, agencyId: textOf(values, "agency"), code: textOf(values, "code").toUpperCase() });
    await done();
  };

  return (
    <>
      <Stack.Screen options={{ title: department?.name ?? t("department.new") }} />
      <Form
        readOnly={!allowed}
        fields={[
          { key: "name", label: t("field.name"), required: true, maxLength: 80 },
          { key: "code", label: t("field.code"), required: true, locked: Boolean(department), maxLength: 30 },
          { key: "agency", label: t("account.agency"), kind: "select", required: true, locked: Boolean(department), options: agencies.data.map((agency) => ({ value: agency.id, label: agency.name ?? "" })) },
          { key: "active", label: t("field.active"), kind: "switch" },
        ]}
        initial={{ name: department?.name ?? "", code: department?.code ?? "", agency: department?.agencyId ?? agencyId, active: department?.active !== false }}
        submitLabel={t("common.save")}
        onSubmit={save}
        danger={department ? { label: t("common.delete"), text: t("department.deleteText"), onPress: () => deleteDepartment(department.id).then(done) } : undefined}
      >
        {department ? <Members id={department.id} allowed={allowed} /> : null}
      </Form>
    </>
  );
}

function Members({ id, allowed }: { id: string; allowed: boolean }) {
  const { t } = useText();
  const members = useDepartmentMembers(id);
  const employees = useEmployees();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameOf = (userId: string) => {
    const employee = employees.data?.find((candidate) => candidate.userId === userId);
    return employee ? [employee.firstName, employee.lastName].filter(Boolean).join(" ") || employee.email : undefined;
  };
  const change = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await members.refetch();
      setAdding(false);
    } catch (failure) {
      setError(errorText(t, failure));
    }
  };
  const present = new Set(members.data?.map((member) => member.userId));
  return (
    <Section title={t("department.members")}>
      {error ? <Message tone="danger" text={error} /> : null}
      <QueryState query={members} />
      {members.data?.map((member) => (
        <Row
          key={member.userId}
          title={member.userName || nameOf(member.userId) || member.userEmail || member.userId.slice(0, 8)}
          detail={allowed ? t("department.removeHint") : undefined}
          trailing={allowed ? <Icon name="close" /> : undefined}
          onPress={allowed ? () => void change(() => removeDepartmentMember(id, member.userId)) : undefined}
        />
      ))}
      {members.data?.length === 0 ? <Message text={t("department.noMember")} /> : null}
      {allowed ? <Row title={t("department.addMember")} leading={<Icon name="account-plus-outline" />} onPress={() => setAdding(!adding)} trailing={<Icon name={adding ? "chevron-up" : "chevron-down"} />} /> : null}
      {adding
        ? (employees.data ?? [])
            .filter((employee) => employee.userId && !present.has(employee.userId))
            .map((employee) => (
              <Row key={employee.id} title={nameOf(employee.userId!) ?? ""} detail={employee.email} trailing={<Icon name="plus" />} onPress={() => void change(() => addDepartmentMember(id, employee.userId!))} />
            ))
        : null}
    </Section>
  );
}
