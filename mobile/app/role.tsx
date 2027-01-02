import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { codeFrom } from "@/features/catalog/rules";
import { deleteRole, saveRole, usePermissions, useRoles } from "@/features/gestion/api";
import { isProtectedRole, isSparePermission } from "@/features/gestion/rules";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Form, listOf, textOf } from "@/ui/form";
import { Message, Page, QueryState } from "@/ui/kit";
import { showToast } from "@/ui/toast";

export default function RoleScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const allowed = can(useProfile().permissions, "administration:roles:write");
  const roles = useRoles();
  const permissions = usePermissions();
  if (!roles.data || !permissions.data) return <Page><QueryState query={roles.data ? permissions : roles} /></Page>;
  const role = roles.data.find((candidate) => candidate.id === id);
  const locked = role ? isProtectedRole(role) : false;
  const known = permissions.data.filter(isSparePermission);
  // Un droit déjà accordé reste visible même si YowSpare ne le propose pas, pour ne pas le retirer sans le dire.
  const extra = (role?.permissions ?? []).filter((code) => !known.some((permission) => permission.code === code));

  const done = async () => {
    await client.invalidateQueries({ queryKey: ["roles"] });
    showToast(t("common.saved"));
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: role?.name ?? t("role.new") }} />
      <Form
        readOnly={!allowed || locked}
        header={locked ? <Message text={t("role.protected")} /> : undefined}
        fields={[
          { key: "name", label: t("field.name"), required: true, maxLength: 80 },
          {
            key: "permissions",
            label: t("role.permissions"),
            kind: "multi",
            required: true,
            options: [...known.map((permission) => ({ value: permission.code, label: permission.name || permission.code, detail: permission.code })), ...extra.map((code) => ({ value: code, label: code }))],
          },
        ]}
        initial={{ name: role?.name ?? "", permissions: role?.permissions ?? [] }}
        submitLabel={t("common.save")}
        onSubmit={async (values) => {
          const name = textOf(values, "name");
          await saveRole({ name, code: role?.code ?? codeFrom(name).replace(/-/g, "_"), permissions: listOf(values, "permissions") }, role);
          await done();
        }}
        danger={role ? { label: t("common.delete"), text: t("role.deleteText"), onPress: () => deleteRole(role.id).then(done) } : undefined}
      />
    </>
  );
}
