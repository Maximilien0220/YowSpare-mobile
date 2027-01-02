import { useRouter } from "expo-router";
import { useAgencies } from "@/features/gestion/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Row } from "@/ui/kit";
import { ListPage } from "@/ui/list";

export default function AgenciesScreen() {
  const { t } = useText();
  const router = useRouter();
  const allowed = can(useProfile().permissions, "organizations:write");
  return (
    <ListPage
      query={useAgencies()}
      empty={t("agency.empty")}
      search={(agency) => `${agency.name} ${agency.city}`}
      add={allowed ? { label: t("agency.new"), onPress: () => router.push("/agence") } : undefined}
      render={(agency) => (
        <Row
          title={agency.shortName || agency.name || agency.code || ""}
          detail={[agency.isHeadquarter ? t("agency.headquarter") : null, agency.city || agency.location, agency.active === false ? t("common.inactive") : null].filter(Boolean).join(", ")}
          onPress={() => router.push({ pathname: "/agence", params: { id: agency.id } })}
        />
      )}
    />
  );
}
