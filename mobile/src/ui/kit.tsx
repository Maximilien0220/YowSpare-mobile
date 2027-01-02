import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text as NativeText, TextInput, View, type TextProps, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorText, useText } from "@/i18n";
import { createStyles, fonts, useTheme, type Colors } from "@/theme";
import { Backdrop, Sheen } from "./glass";
import { Touch } from "./motion";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export const Icon = ({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) => {
  const { colors } = useTheme();
  return <MaterialCommunityIcons name={name} size={size} color={color ?? colors.text} />;
};

type Tone = "text" | "muted" | "link" | "accent" | "danger" | "ok";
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
      <Backdrop />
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
  const color = tone === "danger" ? colors.danger : kind === "primary" ? colors.onPrimary : kind === "plain" ? colors.link : colors.text;
  const inactive = busy || disabled;
  return (
    <Touch
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      haptic={kind !== "plain"}
      onPress={onPress}
      outer={[kind === "primary" && styles.buttonShadow, grow && styles.grow, disabled && styles.dimmed]}
      style={[styles.button, kind === "primary" && styles.buttonPrimary, kind === "outline" && styles.buttonOutline]}
    >
      {kind === "primary" ? <Sheen strong /> : null}
      {busy ? <ActivityIndicator color={color} /> : icon ? <Icon name={icon} size={20} color={color} /> : null}
      <NativeText style={[styles.buttonLabel, { color }]}>{label}</NativeText>
    </Touch>
  );
};

export const Section = ({ title, children }: { title?: string; children: ReactNode }) => {
  const styles = useStyles();
  return (
    <Card>
      {title ? (
        <Text variant="heading" accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </Text>
      ) : null}
      {children}
    </Card>
  );
};

const InCard = createContext(false);

/** La carte du site. Une ligne posée hors d'une carte devient elle-même une carte. */
export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const styles = useStyles();
  return (
    <InCard value>
      <View style={[styles.card, style]}>
        <Sheen />
        <View style={styles.cardContent}>{children}</View>
      </View>
    </InCard>
  );
};

/** En-tête de page du site : titre, sous-titre et, au besoin, actions. */
export const PageHeader = ({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) => {
  const styles = useStyles();
  return (
    <Card style={styles.pageHeader}>
      <Text accessibilityRole="header" style={styles.pageTitle}>
        {title}
      </Text>
      {subtitle ? (
        <Text variant="small" tone="muted">
          {subtitle}
        </Text>
      ) : null}
      {children}
    </Card>
  );
};

/** La recherche arrondie de l'en-tête du site. */
export const SearchBar = ({ value, onChange, label, placeholder }: { value: string; onChange: (value: string) => void; label: string; placeholder: string }) => {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.search}>
      <Icon name="magnify" color={colors.muted} />
      <TextInput
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
        returnKeyType="search"
        style={styles.searchInput}
      />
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
  const { colors } = useTheme();
  const inCard = useContext(InCard);
  const access = { accessibilityRole: onPress ? ("button" as const) : undefined, accessibilityState: onPress ? { selected, disabled } : undefined };
  const content = (
    <>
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
      {trailing ?? (selected ? <Icon name="check" color={colors.link} /> : onPress ? <Chevron /> : null)}
    </>
  );
  // Dans une carte, la ligne s'éclaire. Seule, c'est toute la carte qui s'enfonce.
  return inCard ? (
    <Pressable {...access} disabled={!onPress || disabled} onPress={onPress} style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed, disabled && styles.dimmed]}>
      {content}
    </Pressable>
  ) : (
    <Touch {...access} depth={0.975} disabled={!onPress || disabled} onPress={onPress} style={[styles.row, styles.rowCard, selected && styles.selected, disabled && styles.dimmed]}>
      {content}
    </Touch>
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

/** Les onglets encadrés du site, pour filtrer une liste ou choisir entre quelques valeurs. */
export function Choices<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.choices} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Touch
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.choice, selected && styles.choiceSelected]}
          >
            <Text variant="small" tone={selected ? "link" : "muted"} style={styles.choiceLabel}>
              {option.label}
            </Text>
          </Touch>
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
  heading: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 24 },
  figure: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, fontVariant: ["tabular-nums"] },
  page: { flex: 1, backgroundColor: c.page },
  pageContent: { paddingBottom: 28 },
  card: { marginHorizontal: 16, marginTop: 14, borderRadius: 18, borderWidth: 1, borderColor: c.line, borderTopColor: c.edge, backgroundColor: c.card, overflow: "hidden" },
  // Le filet de la dernière ligne passe sous le bord de la carte.
  cardContent: { marginBottom: -1 },
  pageHeader: { paddingHorizontal: 16, paddingVertical: 16 },
  pageTitle: { fontFamily: fonts.medium, fontSize: 21, lineHeight: 28 },
  search: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 16, marginTop: 10, paddingHorizontal: 16, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  searchInput: { flex: 1, minWidth: 0, minHeight: 46, fontFamily: fonts.regular, fontSize: 16, color: c.text },
  footer: { flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.bar },
  button: { minHeight: 50, borderRadius: 25, overflow: "hidden", paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  buttonPrimary: { backgroundColor: c.primary, borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.22)" },
  buttonShadow: { borderRadius: 25, backgroundColor: c.primary, shadowColor: "#2563EB", shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  buttonOutline: { borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  buttonLabel: { fontFamily: fonts.medium, fontSize: 16 },
  grow: { flex: 1 },
  dimmed: { opacity: 0.5 },
  pressed: { backgroundColor: c.sunken },
  selected: { backgroundColor: c.tint },
  sectionTitle: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  rowCard: { marginHorizontal: 16, marginTop: 10, borderWidth: 1, borderRadius: 16, borderTopColor: c.edge, backgroundColor: c.card },
  rowBody: { flex: 1, gap: 2 },
  fact: { flexDirection: "row", justifyContent: "space-between", gap: 20, paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 1, borderColor: c.line },
  factValue: { flexShrink: 1, textAlign: "right", fontVariant: ["tabular-nums"] },
  field: { gap: 7, paddingHorizontal: 16, marginVertical: 10 },
  input: { fontFamily: fonts.regular, fontSize: 16, color: c.text, minHeight: 48, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14, backgroundColor: c.page },
  inputMultiline: { minHeight: 92, paddingVertical: 12, textAlignVertical: "top" },
  stepper: { flexDirection: "row", borderWidth: 1, borderColor: c.line, borderRadius: 12, overflow: "hidden" },
  step: { width: 60, minHeight: 56, alignItems: "center", justifyContent: "center", backgroundColor: c.sunken },
  stepperInput: { flex: 1, minWidth: 0, textAlign: "center", fontFamily: fonts.bold, fontSize: 24, color: c.text, backgroundColor: c.page, fontVariant: ["tabular-nums"] },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  choice: { minHeight: 42, justifyContent: "center", paddingHorizontal: 16, borderRadius: 21, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  choiceSelected: { borderColor: c.link, backgroundColor: c.tint },
  choiceLabel: { fontFamily: fonts.medium },
  message: { paddingHorizontal: 16, paddingVertical: 20 },
  messageAction: { marginTop: 14, alignItems: "flex-start" },
}),
);
