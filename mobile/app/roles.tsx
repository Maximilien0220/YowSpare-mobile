import { useRouter } from "expo-router";
import { useRoles } from "@/features/gestion/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Row } from "@/ui/kit";
import { ListPage } from "@/ui/list";

export default function RolesScreen() {
  const { t } = useText();
  const router = useRouter();
  const allowed = can(useProfile().permissions, "administration:roles:write");
  return (
    <ListPage
      query={useRoles()}
      empty={t("role.empty")}
      search={(role) => `${role.name} ${role.code}`}
      add={allowed ? { label: t("role.new"), onPress: () => router.push("/role") } : undefined}
      render={(role) => (
        <Row title={role.name ?? role.code ?? ""} detail={t("role.count", { count: role.permissions?.length ?? 0 })} onPress={() => router.push({ pathname: "/role", params: { id: role.id } })} />
      )}
    />
  );
}
