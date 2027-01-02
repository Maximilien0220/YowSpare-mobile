import { Tabs, useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useProfile } from "@/features/session/useProfile";
import { useText, type TextKey } from "@/i18n";
import { fonts, useTheme } from "@/theme";
import { Icon, type IconName } from "@/ui/kit";

const TABS: { name: string; title: TextKey; icon: IconName }[] = [
  { name: "index", title: "tab.home", icon: "home-variant-outline" },
  { name: "stock", title: "tab.stock", icon: "archive-outline" },
  { name: "scanner", title: "tab.scan", icon: "barcode-scan" },
  { name: "demandes", title: "tab.requests", icon: "clipboard-text-outline" },
  { name: "achats", title: "tab.orders", icon: "truck-outline" },
];

export default function TabsLayout() {
  const { t } = useText();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bar },
        headerTintColor: colors.onBar,
        headerTitleStyle: { fontFamily: fonts.medium, fontSize: 19 },
        headerTitleAlign: "left",
        headerShadowVisible: false,
        headerRight: () => <HeaderButtons />,
        sceneStyle: { backgroundColor: colors.page },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
        tabBarStyle: { backgroundColor: colors.page, borderTopColor: colors.line, height: 62 + insets.bottom, paddingTop: 5, paddingBottom: insets.bottom + 6 },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: t(tab.title), tabBarIcon: ({ color }) => <Icon name={tab.icon} size={24} color={String(color)} /> }}
        />
      ))}
    </Tabs>
  );
}

function HeaderButtons() {
  const router = useRouter();
  const { t } = useText();
  const { colors } = useTheme();
  return (
    <View style={styles.buttons}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("menu.title")} hitSlop={8} onPress={() => router.push("/menu")} style={styles.menu}>
        <Icon name="view-grid-outline" size={25} color={colors.onBar} />
      </Pressable>
      <AccountButton />
    </View>
  );
}

function AccountButton() {
  const router = useRouter();
  const { t } = useText();
  const { colors } = useTheme();
  const { agencies, agencyId } = useProfile();
  const agency = agencies.find((candidate) => candidate.id === agencyId)?.name ?? "";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("account.title")}, ${agency}`}
      hitSlop={8}
      onPress={() => router.push("/compte")}
      style={styles.account}
    >
      <Icon name="account-circle-outline" size={26} color={colors.onBar} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: "row" },
  menu: { paddingHorizontal: 10, minHeight: 44, justifyContent: "center" },
  account: { paddingHorizontal: 16, minHeight: 44, justifyContent: "center" } });
