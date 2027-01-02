import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { saveOrganization, transferOrganization, useEmployees, useOrganization } from "@/features/gestion/api";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { Form, numberOf, optionalText, textOf, type FieldSpec, type Values } from "@/ui/form";
import { Icon, Page, QueryState, Row, Section } from "@/ui/kit";
import { showToast } from "@/ui/toast";

const TEXTS = ["email", "description", "legalForm", "taxNumber", "businessRegistrationNumber", "ceoName", "websiteUrl", "socialNetwork"] as const;
const NUMBERS = ["yearFounded", "numberOfEmployees"] as const;

export default function OrganizationScreen() {
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { permissions } = useProfile();
  const organization = useOrganization();
  const [transferring, setTransferring] = useState(false);
  if (!organization.data) return <Page><QueryState query={organization} /></Page>;
  const known = organization.data;
  const text = (key: string) => (known[key] === null || known[key] === undefined ? "" : String(known[key]));
  const allowed = can(permissions, "organizations:write");

  if (transferring) return <Transfer organizationId={known.id} onClose={() => setTransferring(false)} />;

  const fields: FieldSpec[] = [
    { key: "shortName", label: t("organization.shortName"), required: true },
    { key: "longName", label: t("organization.longName"), required: true },
    { key: "email", label: t("login.email"), kind: "email" },
    { key: "description", label: t("field.description"), kind: "multiline" },
    { key: "legalForm", label: t("organization.legalForm") },
    { key: "taxNumber", label: t("organization.taxNumber") },
    { key: "businessRegistrationNumber", label: t("organization.registration") },
    { key: "ceoName", label: t("organization.ceo") },
    { key: "yearFounded", label: t("organization.year"), kind: "number", maxLength: 4 },
    { key: "numberOfEmployees", label: t("organization.size"), kind: "number", maxLength: 7 },
    { key: "websiteUrl", label: t("organization.website"), kind: "url" },
    { key: "socialNetwork", label: t("organization.social"), kind: "url" },
  ];
  const save = async (values: Values) => {
    await saveOrganization(known, {
      shortName: textOf(values, "shortName"),
      longName: textOf(values, "longName"),
      ...Object.fromEntries(TEXTS.map((key) => [key, optionalText(values, key)])),
      ...Object.fromEntries(NUMBERS.map((key) => [key, numberOf(values, key) ?? undefined])),
    });
    await client.invalidateQueries({ queryKey: ["organization"] });
    showToast(t("common.saved"));
    router.back();
  };

  return (
    <Form
      readOnly={!allowed}
      fields={fields}
      initial={{ shortName: text("shortName") || text("displayName"), longName: text("longName") || text("legalName"), ...Object.fromEntries([...TEXTS, ...NUMBERS].map((key) => [key, text(key)])) }}
      submitLabel={t("common.save")}
      onSubmit={save}
    >
      {allowed ? (
        <Section>
          <Row title={t("organization.transfer")} leading={<Icon name="account-switch-outline" />} onPress={() => setTransferring(true)} />
        </Section>
      ) : null}
    </Form>
  );
}

/** Changer de propriétaire ne se fait pas par mégarde : il faut choisir la personne, puis confirmer. */
function Transfer({ organizationId, onClose }: { organizationId: string; onClose: () => void }) {
  const { t } = useText();
  const employees = useEmployees();
  const { user } = useProfile();
  const [owner, setOwner] = useState<string | null>(null);
  const options = (employees.data ?? []).filter((employee) => employee.userId && employee.userId !== user.id);
  return (
    <Form
      key={owner ?? "choix"}
      header={
        <Section title={t("organization.newOwner")}>
          <QueryState query={employees} />
          {options.map((employee) => (
            <Row key={employee.id} title={[employee.firstName, employee.lastName].filter(Boolean).join(" ") || employee.email || ""} detail={employee.email} selected={employee.userId === owner} onPress={() => setOwner(employee.userId!)} />
          ))}
        </Section>
      }
      fields={[]}
      submitLabel={t("common.back")}
      onSubmit={async () => onClose()}
      danger={
        owner
          ? {
              label: t("organization.transfer"),
              text: t("organization.transferText"),
              onPress: async () => {
                await transferOrganization(organizationId, owner);
                showToast(t("common.saved"));
                onClose();
              },
            }
          : undefined
      }
    />
  );
}
