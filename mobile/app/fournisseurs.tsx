import { useRouter } from "expo-router";
import { useLocalData } from "@/features/local/store";
import { supplierName, useSuppliers } from "@/features/purchases/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Row } from "@/ui/kit";
import { ListPage } from "@/ui/list";

export default function SuppliersScreen() {
  const { t } = useText();
  const router = useRouter();
  const suppliers = useSuppliers();
  const contacts = useLocalData((state) => state.contacts);
  const allowed = can(useProfile().permissions, "third-parties:write");
  return (
    <ListPage
      query={{ ...suppliers, data: suppliers.data && [...suppliers.data].sort((a, b) => supplierName(a).localeCompare(supplierName(b))) }}
      empty={t("supplier.empty")}
      search={supplierName}
      add={allowed ? { label: t("supplier.new"), onPress: () => router.push("/fournisseur") } : undefined}
      render={(supplier) => (
        <Row
          title={supplierName(supplier)}
          detail={[contacts[supplier.id]?.phone ?? supplier.phoneNumber, contacts[supplier.id]?.email ?? supplier.email].filter(Boolean).join(", ") || supplier.code}
          onPress={() => router.push({ pathname: "/fournisseur", params: { id: supplier.id } })}
        />
      )}
    />
  );
}
