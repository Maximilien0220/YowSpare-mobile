import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useText, type TextKey } from "@/i18n";
import { fonts, useTheme } from "@/theme";
import { BrandHeader } from "@/ui/header";
import { Icon, type IconName } from "@/ui/kit";

const TABS: { name: string; title: TextKey; icon: IconName }[] = [
  { name: "index", title: "tab.home", icon: "view-dashboard-outline" },
  { name: "stock", title: "tab.stock", icon: "archive-outline" },
  { name: "scanner", title: "tab.scan", icon: "barcode-scan" },
  { name: "demandes", title: "tab.requests", icon: "clipboard-text-outline" },
  { name: "achats", title: "tab.orders", icon: "cart-outline" },
];

export default function TabsLayout() {
  const { t } = useText();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        header: () => <BrandHeader />,
        sceneStyle: { backgroundColor: colors.page },
        tabBarActiveTintColor: colors.link,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line, height: 62 + insets.bottom, paddingTop: 5, paddingBottom: insets.bottom + 6 },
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
