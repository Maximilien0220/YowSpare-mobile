import { Tabs } from "expo-router";
import { useText, type TextKey } from "@/i18n";
import { useTheme } from "@/theme";
import { BrandHeader } from "@/ui/header";
import { GlassTabBar } from "@/ui/tabbar";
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
  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        header: () => <BrandHeader />,
        animation: "shift",
        sceneStyle: { backgroundColor: colors.page },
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
