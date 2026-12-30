import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text as NativeText, TextInput, View, type TextProps, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorText, useText } from "@/i18n";
import { createStyles, fonts, useTheme, type Colors } from "@/theme";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export const Icon = ({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) => {
  const { colors } = useTheme();
  return <MaterialCommunityIcons name={name} size={size} color={color ?? colors.text} />;
};

type Tone = "text" | "muted" | "accent" | "danger" | "ok";
type Variant = "body" | "small" | "strong" | "heading" | "figure";

export const Text = ({ variant = "body", tone = "text", style, ...props }: TextProps & { variant?: Variant; tone?: Tone }) => {
  const styles = useStyles();
  const { colors } = useTheme();
  return <NativeText {...props} style={[styles[variant], { color: colors[tone] }, style]} />;
};

export const Page = ({ children, footer }: { children: ReactNode; footer?: ReactNode }) => {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>{footer}</View> : null}
    </View>
  );
};

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: "primary" | "outline" | "plain";
  tone?: "danger";
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  grow?: boolean;
};

export const Button = ({ label, onPress, kind = "primary", tone, icon, busy, disabled, grow }: ButtonProps) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const color = tone === "danger" ? colors.danger : kind === "primary" ? colors.onPrimary : colors.primary;
  const inactive = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === "primary" && styles.buttonPrimary,
        kind === "outline" && styles.buttonOutline,
        grow && styles.grow,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      {busy ? <ActivityIndicator color={color} /> : icon ? <Icon name={icon} size={20} color={color} /> : null}
      <NativeText style={[styles.buttonLabel, { color }]}>{label}</NativeText>
    </Pressable>
  );
};

export const Section = ({ title, children }: { title?: string; children: ReactNode }) => {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      {title ? (
        <Text variant="heading" accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
};

type RowProps = {
  title: string;
  detail?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  selected?: boolean;
  disabled?: boolean;
  children?: ReactNode;
};

export const Row = ({ title, detail, leading, trailing, onPress, selected, disabled, children }: RowProps) => {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityState={onPress ? { selected, disabled } : undefined}
      disabled={!onPress || disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.dimmed]}
    >
      {leading}
      <View style={styles.rowBody}>
        <Text variant="strong" numberOfLines={2}>
          {title}
        </Text>
        {detail ? (
          <Text variant="small" tone="muted" numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
        {children}
      </View>
      {trailing ?? (selected ? <Icon name="check" /> : onPress ? <Chevron /> : null)}
    </Pressable>
  );
};

const Chevron = () => {
  const { colors } = useTheme();
  return <Icon name="chevron-right" color={colors.muted} />;
};

export const Fact = ({ label, value }: { label: string; value?: string }) => {
  const styles = useStyles();
  if (!value) return null;
  return (
    <View style={styles.fact}>
      <Text tone="muted">{label}</Text>
      <Text variant="strong" style={styles.factValue}>
        {value}
      </Text>
    </View>
  );
};

export const Field = ({ label, error, style, ...props }: TextInputProps & { label: string; error?: string }) => {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <Text variant="strong">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...props}
        style={[styles.input, props.multiline && styles.inputMultiline, error ? { borderColor: colors.danger } : null, style]}
      />
      {error ? (
        <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
};

export const QuantityField = ({ label, value, onChange, error, unit }: { label: string; value: string; onChange: (value: string) => void; error?: string; unit?: string }) => {
  const styles = useStyles();
  const step = (delta: number) => {
    const current = Number(value.replace(",", ".")) || 0;
    onChange(String(Math.max(0, current + delta)));
  };
  return (
    <View style={styles.field}>
      <Text variant="strong">{unit ? `${label} (${unit})` : label}</Text>
      <View style={styles.stepper}>
        <Step icon="minus" label={`${label} -1`} onPress={() => step(-1)} />
        <TextInput
          accessibilityLabel={label}
          keyboardType="decimal-pad"
          selectTextOnFocus
          value={value}
          onChangeText={(text) => onChange(text.replace(/[^\d.,]/g, ""))}
          style={styles.stepperInput}
        />
        <Step icon="plus" label={`${label} +1`} onPress={() => step(1)} />
      </View>
      {error ? (
        <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
};

const Step = ({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) => {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
      <Icon name={icon} />
    </Pressable>
  );
};

/** Onglets de texte soulignés, pour filtrer une liste ou choisir entre quelques valeurs. */
export function Choices<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.choices} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.choice, selected && styles.choiceSelected]}
          >
            <Text variant={selected ? "strong" : "body"} tone={selected ? "text" : "muted"}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const Message = ({ text, tone = "muted", action }: { text: string; tone?: Tone; action?: { label: string; onPress: () => void } }) => {
  const styles = useStyles();
  return (
    <View style={styles.message} accessibilityLiveRegion="polite">
      <Text tone={tone}>{text}</Text>
      {action ? (
        <View style={styles.messageAction}>
          <Button kind="outline" label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
};

type QueryLike = { isPending: boolean; error: unknown; data: unknown; refetch: () => unknown };

/** Attente ou erreur d'une lecture. Ne s'affiche pas si des données, même anciennes, sont disponibles. */
export const QueryState = ({ query }: { query: QueryLike }) => {
  const { t } = useText();
  const { colors } = useTheme();
  const styles = useStyles();
  if (query.data !== undefined) return null;
  if (query.error) {
    return <Message tone="danger" text={errorText(t, query.error)} action={{ label: t("common.retry"), onPress: () => void query.refetch() }} />;
  }
  return (
    <View style={styles.message}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
};

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  strong: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  heading: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 26 },
  figure: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, fontVariant: ["tabular-nums"] },
  page: { flex: 1, backgroundColor: c.page },
  pageContent: { paddingBottom: 32 },
  footer: { flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.page },
  button: { minHeight: 50, borderRadius: 4, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  buttonPrimary: { backgroundColor: c.primary },
  buttonOutline: { borderWidth: 1.5, borderColor: c.primary },
  buttonLabel: { fontFamily: fonts.medium, fontSize: 16 },
  grow: { flex: 1 },
  dimmed: { opacity: 0.5 },
  pressed: { backgroundColor: c.sunken },
  section: { marginTop: 26 },
  sectionTitle: { paddingHorizontal: 16, paddingBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  rowBody: { flex: 1, gap: 2 },
  fact: { flexDirection: "row", justifyContent: "space-between", gap: 20, paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 1, borderColor: c.line },
  factValue: { flexShrink: 1, textAlign: "right", fontVariant: ["tabular-nums"] },
  field: { gap: 7, paddingHorizontal: 16, marginTop: 20 },
  input: { fontFamily: fonts.regular, fontSize: 16, color: c.text, minHeight: 50, borderWidth: 1, borderColor: c.muted, borderRadius: 4, paddingHorizontal: 14, backgroundColor: c.page },
  inputMultiline: { minHeight: 92, paddingVertical: 12, textAlignVertical: "top" },
  stepper: { flexDirection: "row", borderWidth: 1, borderColor: c.muted, borderRadius: 4, overflow: "hidden" },
  step: { width: 60, minHeight: 58, alignItems: "center", justifyContent: "center", backgroundColor: c.sunken },
  stepperInput: { flex: 1, minWidth: 0, textAlign: "center", fontFamily: fonts.bold, fontSize: 24, color: c.text, fontVariant: ["tabular-nums"] },
  choices: { flexDirection: "row", gap: 22, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: c.line },
  choice: { minHeight: 48, justifyContent: "center", borderBottomWidth: 3, borderColor: "transparent" },
  choiceSelected: { borderColor: c.accent },
  message: { paddingHorizontal: 16, paddingVertical: 24 },
  messageAction: { marginTop: 14, alignItems: "flex-start" },
}),
);
