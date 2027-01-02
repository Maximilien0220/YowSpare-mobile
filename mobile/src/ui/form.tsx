import { useState, type ReactNode } from "react";
import { StyleSheet, Switch, View } from "react-native";
import { errorText, useText } from "@/i18n";
import { createStyles, useTheme, type Colors } from "@/theme";
import { parseDay } from "@/features/local/dates";
import { Button, Card, Field, Icon, Message, Page, Row, Text } from "./kit";
import { StatusStrip } from "./status";

export type Option = { value: string; label: string; detail?: string };
export type FieldSpec = {
  key: string;
  label: string;
  kind?: "text" | "multiline" | "number" | "email" | "phone" | "url" | "date" | "password" | "switch" | "select" | "multi";
  options?: Option[];
  required?: boolean;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
  locked?: boolean;
};
export type Values = Record<string, string | boolean | string[]>;

export const textOf = (values: Values, key: string) => String(values[key] ?? "").trim();
/** Vide devient indéfini, pour ne pas effacer un champ que l'on n'a pas rempli. */
export const optionalText = (values: Values, key: string) => textOf(values, key) || undefined;
export const numberOf = (values: Values, key: string) => {
  const text = textOf(values, key).replace(/\s/g, "").replace(",", ".");
  return text ? Number(text) : null;
};
export const listOf = (values: Values, key: string) => (Array.isArray(values[key]) ? (values[key] as string[]) : []);

type FormProps = {
  fields: FieldSpec[];
  initial?: Values;
  submitLabel: string;
  onSubmit: (values: Values) => Promise<void>;
  /** Contrôle propre à l'écran. Renvoie le texte à afficher, ou null. */
  check?: (values: Values) => string | null;
  danger?: { label: string; text: string; onPress: () => Promise<void> };
  readOnly?: boolean;
  header?: ReactNode;
  children?: ReactNode;
};

export function Form({ fields, initial = {}, submitLabel, onSubmit, check, danger, readOnly, header, children }: FormProps) {
  const { t } = useText();
  const styles = useStyles();
  const [values, setValues] = useState<Values>(initial);
  const [wrong, setWrong] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"submit" | "danger" | null>(null);
  const [confirming, setConfirming] = useState(false);

  const set = (key: string, value: Values[string]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setWrong(({ [key]: _, ...others }) => others);
  };

  const run = async (name: "submit" | "danger", action: () => Promise<void>) => {
    setBusy(name);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      setBusy(null);
    }
  };

  const submit = () => {
    const problems: Record<string, string> = {};
    for (const field of fields) {
      const value = values[field.key];
      const empty = Array.isArray(value) ? !value.length : typeof value === "string" ? !value.trim() : value === undefined;
      if (empty) {
        if (field.required && field.kind !== "switch") problems[field.key] = t("form.required");
      } else if (field.kind === "number" && !(Number.isFinite(numberOf(values, field.key)) && numberOf(values, field.key)! >= 0)) {
        problems[field.key] = t("form.number");
      } else if (field.kind === "date" && !parseDay(String(value))) {
        problems[field.key] = t("form.date");
      } else if (field.kind === "email" && !/^\S+@\S+\.\S+$/.test(String(value).trim())) {
        problems[field.key] = t("form.email");
      }
    }
    setWrong(problems);
    const problem = Object.keys(problems).length ? t("form.check") : (check?.(values) ?? null);
    if (problem) return setError(problem);
    void run("submit", () => onSubmit(values));
  };

  const footer = readOnly ? undefined : confirming && danger ? (
    <>
      <Button grow kind="outline" label={t("common.cancel")} disabled={busy !== null} onPress={() => setConfirming(false)} />
      <Button grow kind="outline" tone="danger" label={danger.label} busy={busy === "danger"} onPress={() => void run("danger", danger.onPress)} />
    </>
  ) : (
    <Button grow label={submitLabel} busy={busy === "submit"} onPress={submit} />
  );

  return (
    <Page footer={footer}>
      <StatusStrip />
      {header}
      {error ? <Message tone="danger" text={error} /> : null}
      {confirming && danger ? <Message tone="danger" text={danger.text} /> : null}
      {fields.length ? (
        <Card style={styles.fields}>
          {fields.map((field) => (
        <FormField key={field.key} field={readOnly ? { ...field, locked: true } : field} value={values[field.key]} error={wrong[field.key]} onChange={(value) => set(field.key, value)} />
          ))}
        </Card>
      ) : null}
      {children}
      {danger && !readOnly && !confirming ? (
        <View style={styles.danger}>
          <Button kind="plain" tone="danger" label={danger.label} disabled={busy !== null} onPress={() => setConfirming(true)} />
        </View>
      ) : null}
    </Page>
  );
}

const KEYBOARD = { number: "decimal-pad", email: "email-address", phone: "phone-pad", url: "url", date: "numbers-and-punctuation" } as const;

function FormField({ field, value, error, onChange }: { field: FieldSpec; value: Values[string] | undefined; error?: string; onChange: (value: Values[string]) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t } = useText();
  const kind = field.kind ?? "text";
  const hint = field.hint ? (
    <Text variant="small" tone="muted" style={styles.hint}>
      {field.hint}
    </Text>
  ) : null;
  if (kind === "switch") {
    return (
      <View style={styles.switch}>
        <Text style={styles.switchLabel}>{field.label}</Text>
        <Switch
          accessibilityLabel={field.label}
          value={value === true}
          disabled={field.locked}
          onValueChange={onChange}
          trackColor={{ true: colors.primary, false: colors.line }}
          thumbColor={value === true ? colors.onPrimary : colors.muted}
        />
      </View>
    );
  }
  if (kind === "select" || kind === "multi") {
    return <Options field={field} value={value} error={error} onChange={onChange} />;
  }
  return (
    <>
      <Field
        label={field.required ? field.label : `${field.label} ${t("form.optional")}`}
        value={String(value ?? "")}
        error={error}
        editable={!field.locked}
        placeholder={field.placeholder ?? (kind === "date" ? t("form.datePlaceholder") : undefined)}
        onChangeText={onChange}
        multiline={kind === "multiline"}
        maxLength={field.maxLength ?? (kind === "multiline" ? 500 : 160)}
        secureTextEntry={kind === "password"}
        autoCapitalize={["email", "url", "password"].includes(kind) ? "none" : "sentences"}
        autoCorrect={kind === "text" || kind === "multiline"}
        keyboardType={kind in KEYBOARD ? KEYBOARD[kind as keyof typeof KEYBOARD] : "default"}
      />
      {hint}
    </>
  );
}

function Options({ field, value, error, onChange }: { field: FieldSpec; value: Values[string] | undefined; error?: string; onChange: (value: Values[string]) => void }) {
  const { t } = useText();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const options = field.options ?? [];
  const multi = field.kind === "multi";
  const chosen = multi ? ((value as string[] | undefined) ?? []) : value ? [String(value)] : [];
  const labels = options.filter((option) => chosen.includes(option.value)).map((option) => option.label);
  const needle = search.trim().toLowerCase();
  const visible = options.filter((option) => `${option.label} ${option.detail ?? ""}`.toLowerCase().includes(needle)).slice(0, 60);

  const pick = (option: string) => {
    if (multi) return onChange(chosen.includes(option) ? chosen.filter((item) => item !== option) : [...chosen, option]);
    onChange(chosen[0] === option && !field.required ? "" : option);
    setOpen(false);
    setSearch("");
  };

  return (
    <View style={styles.options}>
      <Text variant="strong">{field.label}</Text>
      <View style={styles.box}>
        <Row
          title={multi ? t("form.selected", { count: chosen.length }) : (labels[0] ?? t("form.choose"))}
          detail={multi && labels.length ? labels.slice(0, 4).join(", ") : undefined}
          disabled={field.locked}
          onPress={() => setOpen(!open)}
          trailing={<Icon name={open ? "chevron-up" : "chevron-down"} />}
        />
        {open ? (
          <View style={styles.list}>
            {options.length > 8 ? <Field label={t("common.search")} value={search} onChangeText={setSearch} autoCorrect={false} /> : null}
            {visible.map((option) => (
              <Row key={option.value} title={option.label} detail={option.detail} selected={chosen.includes(option.value)} trailing={chosen.includes(option.value) ? undefined : <View />} onPress={() => pick(option.value)} />
            ))}
            {options.length ? null : <Message text={t("form.noOption")} />}
          </View>
        ) : null}
      </View>
        {error ? (
          <Text variant="small" tone="danger">
            {error}
          </Text>
        ) : null}
        {field.hint ? (
          <Text variant="small" tone="muted">
            {field.hint}
          </Text>
        ) : null}
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    fields: { paddingVertical: 8 },
    options: { gap: 7, paddingHorizontal: 16, marginVertical: 10 },
    box: { borderWidth: 1, borderColor: c.line, borderRadius: 12, overflow: "hidden", backgroundColor: c.page },
    list: { backgroundColor: c.sunken, paddingBottom: 8 },
    hint: { paddingHorizontal: 16, paddingBottom: 8 },
    switch: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 16, minHeight: 58 },
    switchLabel: { flex: 1 },
    danger: { marginTop: 28, alignItems: "flex-start" },
  }),
);
