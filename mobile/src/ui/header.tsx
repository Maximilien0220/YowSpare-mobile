import { useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { User } from "@/features/session/types";
import { useProfile } from "@/features/session/useProfile";
import { useText } from "@/i18n";
import { createStyles, fonts, useTheme, type Colors } from "@/theme";
import { savePreferences } from "@/theme/preferences";
import { Icon, Text, type IconName } from "./kit";

export const displayName = (user: User) => [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email || "YowSpare";

export const Avatar = ({ user, size = 36 }: { user: User; size?: number }) => {
  const styles = useStyles();
  const initials = displayName(user).split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text variant="small" style={styles.initials}>{initials}</Text>
    </View>
  );
};

const HeaderButton = ({ icon, label, onPress, framed }: { icon: IconName; label: string; onPress: () => void; framed?: boolean }) => {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={({ pressed }) => [styles.button, framed && styles.framed, pressed && styles.pressed]}>
      <Icon name={icon} color={colors.muted} />
    </Pressable>
  );
};

/** L'en-tête de l'espace de travail du site : menu, marque, affichage clair ou sombre, compte. */
export const BrandHeader = () => {
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useText();
  const { isDark } = useTheme();
  const { user, agencies, agencyId } = useProfile();
  const agency = agencies.find((candidate) => candidate.id === agencyId)?.name ?? "";
  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <HeaderButton icon="menu" label={t("menu.open")} onPress={() => router.push("/menu")} />
      <Image source={require("../../assets/logo.png")} style={styles.logo} accessibilityIgnoresInvertColors />
      <Text style={styles.brand}>YowSpare</Text>
      <HeaderButton framed icon={isDark ? "white-balance-sunny" : "moon-waning-crescent"} label={t(isDark ? "theme.toLight" : "theme.toDark")} onPress={() => void savePreferences({ theme: isDark ? "light" : "dark" })} />
      <Pressable accessibilityRole="button" accessibilityLabel={`${t("account.title")}, ${agency}`} hitSlop={6} onPress={() => router.push("/compte")}>
        <Avatar user={user} />
      </Pressable>
    </View>
  );
};

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingBottom: 8, backgroundColor: c.page },
    button: { width: 40, height: 40, marginTop: 8, alignItems: "center", justifyContent: "center", borderRadius: 20 },
    framed: { borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
    pressed: { backgroundColor: c.sunken },
    logo: { width: 32, height: 32, marginTop: 8, borderRadius: 16, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: c.line },
    brand: { flex: 1, marginTop: 8, fontFamily: fonts.medium, fontSize: 19, lineHeight: 26 },
    avatar: { marginTop: 8, alignItems: "center", justifyContent: "center", backgroundColor: c.sunken },
    initials: { fontFamily: fonts.medium },
  }),
);
