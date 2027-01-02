import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { hideCategory, saveCategory, useCategories } from "@/features/catalog/api";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Form, textOf } from "@/ui/form";
import { showToast } from "@/ui/toast";

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { organization } = useProfile();
  const category = useCategories().data?.find((candidate) => candidate.id === id);
  const done = async () => {
    await Promise.all(["categories", "products"].map((key) => client.invalidateQueries({ queryKey: [key] })));
    showToast(t("common.saved"));
    router.back();
  };
  return (
    <>
      <Stack.Screen options={{ title: t(id ? "category.edit" : "category.new") }} />
      <Form
        fields={[
          { key: "name", label: t("field.name"), required: true, maxLength: 80 },
          { key: "description", label: t("field.description"), kind: "multiline" },
        ]}
        initial={{ name: category?.name ?? "", description: category?.description ?? "" }}
        submitLabel={t("common.save")}
        onSubmit={async (values) => {
          await saveCategory(organization.id, textOf(values, "name"), textOf(values, "description"), category);
          await done();
        }}
        danger={category ? { label: t("category.remove"), text: t("category.removeText"), onPress: () => hideCategory(category).then(done) } : undefined}
      />
    </>
  );
}
