import { useRouter } from "expo-router";
import { useCategories } from "@/features/catalog/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Row } from "@/ui/kit";
import { ListPage } from "@/ui/list";

export default function CategoriesScreen() {
  const { t } = useText();
  const router = useRouter();
  const allowed = can(useProfile().permissions, "products:write");
  const categories = useCategories();
  return (
    <ListPage
      query={categories}
      empty={t("category.empty")}
      search={(category) => category.name ?? ""}
      add={allowed ? { label: t("category.new"), onPress: () => router.push("/categorie") } : undefined}
      render={(category) => (
        <Row title={category.name ?? category.code ?? ""} detail={category.description} onPress={allowed ? () => router.push({ pathname: "/categorie", params: { id: category.id } }) : undefined} />
      )}
    />
  );
}
