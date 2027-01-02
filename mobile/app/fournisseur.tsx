import { useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Linking } from "react-native";
import { keepContact, useLocalData } from "@/features/local/store";
import { createSupplier, deleteSupplier, supplierName, updateSupplier, useSuppliers } from "@/features/purchases/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Form, optionalText, textOf, type Values } from "@/ui/form";
import { Icon, Message, Row } from "@/ui/kit";
import { showToast } from "@/ui/toast";

/** Ce que le serveur a bien gardé n'a pas besoin d'une copie sur le téléphone. */
const unsaved = (typed = "", stored?: string | null) => (typed === (stored ?? "") ? undefined : typed);

export default function SupplierScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { organization, permissions } = useProfile();
  const suppliers = useSuppliers();
  const contacts = useLocalData((state) => state.contacts);
  const supplier = suppliers.data?.find((candidate) => candidate.id === id);
  if (id && !supplier) return <Message text={t("list.missing")} />;
  const contact = id ? contacts[id] : undefined;
  const phone = contact?.phone ?? supplier?.phoneNumber;
  const email = contact?.email ?? supplier?.email;

  const done = async () => {
    await client.invalidateQueries({ queryKey: ["suppliers"] });
    showToast(t("common.saved"));
    router.back();
  };
  const save = async (values: Values) => {
    const input = { name: textOf(values, "name"), enabled: values.enabled === true, notes: optionalText(values, "notes"), phone: optionalText(values, "phone"), email: optionalText(values, "email") };
    const saved = supplier ? await updateSupplier(supplier, input) : await createSupplier(organization.id, input);
    await keepContact(supplier?.id ?? saved.id, {
      phone: unsaved(input.phone, saved?.phoneNumber),
      email: unsaved(input.email, saved?.email),
      address: optionalText(values, "address"),
    });
    await done();
  };

  return (
    <>
      <Stack.Screen options={{ title: supplier ? supplierName(supplier) : t("supplier.new") }} />
      <Form
        header={
          <>
            {phone ? <Row title={phone} leading={<Icon name="phone-outline" />} onPress={() => void Linking.openURL(`tel:${phone}`)} /> : null}
            {email ? <Row title={email} leading={<Icon name="email-outline" />} onPress={() => void Linking.openURL(`mailto:${email}`)} /> : null}
          </>
        }
        readOnly={!can(permissions, "third-parties:write")}
        fields={[
          { key: "name", label: t("field.name"), required: true },
          { key: "phone", label: t("field.phone"), kind: "phone" },
          { key: "email", label: t("login.email"), kind: "email" },
          { key: "address", label: t("field.address"), hint: t("supplier.contactHint") },
          { key: "notes", label: t("common.note"), kind: "multiline", maxLength: 200 },
          { key: "enabled", label: t("field.active"), kind: "switch" },
        ]}
        initial={{
          name: supplier ? supplierName(supplier) : "", phone: phone ?? "", email: email ?? "", address: contact?.address ?? "",
          notes: supplier?.notes ?? supplier?.segment ?? "", enabled: supplier ? supplier.enabled !== false && supplier.active !== false : true,
        }}
        submitLabel={t("common.save")}
        onSubmit={save}
        danger={
          supplier
            ? {
                label: t("common.delete"),
                text: t("supplier.deleteText"),
                onPress: async () => {
                  await deleteSupplier(supplier.id);
                  await keepContact(supplier.id, null);
                  await done();
                },
              }
            : undefined
        }
      />
    </>
  );
}
