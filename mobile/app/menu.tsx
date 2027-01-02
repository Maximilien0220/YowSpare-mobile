import { useRouter, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KSM_URL } from "@/config";
import { can } from "@/features/session/rules";
import { useSession } from "@/features/session/store";
import { useLeave } from "@/features/session/useLeave";
import { useProfile } from "@/features/session/useProfile";
import { useText, type TextKey } from "@/i18n";
import { createStyles, fonts, useTheme, type Colors } from "@/theme";
import { Avatar, displayName } from "@/ui/header";
import { Icon, Text, type IconName } from "@/ui/kit";

type Entry = { title: TextKey; icon: IconName; href: Href; needs?: string };
type Module = { name: TextKey; icon: IconName; entries: Entry[] };

/** Les quatre modules du menu du site, dans le même ordre. */
const MODULES: Module[] = [
  {
    name: "menu.stock",
    icon: "warehouse",
    entries: [
      { title: "menu.dashboard", icon: "view-dashboard-outline", href: "/" },
      { title: "menu.inventory", icon: "archive-outline", href: "/stock" },
      { title: "category.title", icon: "tag-multiple-outline", href: "/categories", needs: "products:read" },
      { title: "article.new", icon: "plus-box-outline", href: "/article", needs: "products:write" },
      { title: "warehouse.title", icon: "map-outline", href: "/entrepot", needs: "inventory:read" },
      { title: "menu.issues", icon: "swap-horizontal", href: "/demandes" },
      { title: "count.title", icon: "clipboard-check-outline", href: "/inventaire", needs: "inventory:read" },
      { title: "trace.title", icon: "history", href: "/tracabilite", needs: "inventory:read" },
      { title: "report.title", icon: "chart-bar", href: "/rapports", needs: "inventory:read" },
    ],
  },
  {
    name: "menu.purchases",
    icon: "clipboard-list-outline",
    entries: [
      { title: "quote.title", icon: "file-document-outline", href: "/devis", needs: "procurement:read" },
      { title: "menu.orders", icon: "cart-outline", href: "/achats" },
      { title: "menu.receipts", icon: "truck-check-outline", href: "/achats" },
      { title: "order.suppliers", icon: "domain", href: "/fournisseurs", needs: "third-parties:read" },
    ],
  },
  {
    name: "menu.work",
    icon: "calendar-blank-outline",
    entries: [
      { title: "plan.title", icon: "calendar-clock-outline", href: "/planification", needs: "procurement:read" },
      { title: "menu.requests", icon: "clipboard-text-outline", href: "/demandes" },
      { title: "approval.title", icon: "check-decagram-outline", href: "/approbations", needs: "resources:read" },
      { title: "work.title", icon: "wrench-outline", href: "/ordres", needs: "inventory:read" },
      { title: "incident.title", icon: "alert-outline", href: "/anomalies" },
    ],
  },
  {
    name: "menu.organization",
    icon: "shield-check-outline",
    entries: [
      { title: "settings.title", icon: "cog-outline", href: "/reglages", needs: "settings:read" },
      { title: "profile.title", icon: "account-outline", href: "/profil" },
      { title: "organization.title", icon: "office-building-outline", href: "/organisation", needs: "organizations:read" },
      { title: "agency.title", icon: "map-marker-outline", href: "/agences", needs: "organizations:read" },
      { title: "department.title", icon: "account-group-outline", href: "/services", needs: "organizations:read" },
      { title: "employee.title", icon: "badge-account-outline", href: "/employes", needs: "hrm:employee:read" },
      { title: "role.title", icon: "shield-key-outline", href: "/roles", needs: "administration:roles:read" },
    ],
  },
];

const WIDTH = 308;
/** Le module ouvert en dernier le reste, comme sur le site. */
let lastModule = 0;

export default function MenuScreen() {
  const { t } = useText();
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, permissions } = useProfile();
  const leave = useLeave();
  const demo = useSession((state) => state.demo);
  const [active, setActive] = useState(lastModule);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 260, easing: Easing.bezier(0.2, 0.7, 0.2, 1), useNativeDriver: true }).start();
  }, [progress]);

  const open = (href?: Href) => {
    Animated.timing(progress, { toValue: 0, duration: 140, useNativeDriver: true }).start(() => {
      router.back();
      if (href) router.navigate(href);
    });
  };
  const choose = (index: number) => {
    lastModule = index;
    setActive(index);
  };
  const current = MODULES[active]!;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.shade, { opacity: progress }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("menu.close")} style={StyleSheet.absoluteFill} onPress={() => open()} />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        style={[styles.drawer, { paddingTop: insets.top, paddingBottom: insets.bottom, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-WIDTH, 0] }) }] }]}
      >
        <Pressable accessibilityRole="button" onPress={() => open("/compte")} style={({ pressed }) => [styles.person, pressed && styles.pressed]}>
          <Avatar user={user} size={40} />
          <View style={styles.personText}>
            <Text variant="strong" numberOfLines={1}>{displayName(user)}</Text>
            {user.email ? <Text variant="small" tone="muted" numberOfLines={1}>{user.email}</Text> : null}
          </View>
        </Pressable>
        <View style={styles.body}>
          <View style={styles.rail} accessibilityRole="tablist">
            {MODULES.map((module, index) => (
              <Pressable
                key={module.name}
                accessibilityRole="tab"
                accessibilityLabel={t(module.name)}
                accessibilityState={{ selected: index === active }}
                onPress={() => choose(index)}
                style={[styles.module, index === active && styles.moduleActive]}
              >
                <Icon name={module.icon} color={index === active ? colors.link : colors.muted} />
              </Pressable>
            ))}
          </View>
          <View style={styles.links}>
            <ScrollView>
              <Text variant="strong" accessibilityRole="header" style={styles.moduleName}>{t(current.name)}</Text>
              {current.entries
                .filter((entry) => !entry.needs || can(permissions, entry.needs))
                .map((entry) => (
                  <Link key={entry.title} icon={entry.icon} label={t(entry.title)} onPress={() => open(entry.href)} />
                ))}
              {current.name === "menu.organization" && !demo ? (
                // L'abonnement se paie sur KSM : une application mobile ne doit pas encaisser elle-même.
                <Link icon="credit-card-outline" label={t("menu.subscription")} onPress={() => void WebBrowser.openBrowserAsync(KSM_URL)} />
              ) : null}
            </ScrollView>
            <View style={styles.leave}>
              <Link danger icon="logout" label={t(demo ? "account.leaveDemo" : "account.signOut")} onPress={leave} />
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const Link = ({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) => {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.link, pressed && styles.linkPressed]}>
      <Icon name={icon} size={20} color={danger ? colors.danger : colors.muted} />
      <Text variant="small" tone={danger ? "danger" : "text"} style={styles.linkLabel}>{label}</Text>
    </Pressable>
  );
};

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    shade: { backgroundColor: "rgba(0, 0, 0, 0.45)" },
    drawer: { position: "absolute", top: 0, bottom: 0, left: 0, width: WIDTH, backgroundColor: c.page, borderRightWidth: 1, borderColor: c.edge, borderTopRightRadius: 24, borderBottomRightRadius: 24, overflow: "hidden" },
    person: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 12, paddingTop: 4, borderBottomWidth: 1, borderColor: c.line },
    personText: { flex: 1, paddingTop: 8 },
    pressed: { backgroundColor: c.sunken },
    body: { flex: 1, flexDirection: "row" },
    rail: { width: 60, alignItems: "center", paddingVertical: 12, gap: 6, borderRightWidth: 1, borderColor: c.line, backgroundColor: c.solid },
    module: { width: 46, height: 46, borderRadius: 16, alignItems: "center", justifyContent: "center" },
    moduleActive: { backgroundColor: c.tint },
    links: { flex: 1, paddingTop: 14 },
    moduleName: { paddingHorizontal: 16, paddingBottom: 8 },
    link: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46, paddingHorizontal: 16, marginRight: 8, borderTopRightRadius: 23, borderBottomRightRadius: 23 },
    linkPressed: { backgroundColor: c.tint },
    linkLabel: { flex: 1, fontFamily: fonts.medium, fontSize: 15 },
    leave: { borderTopWidth: 1, borderColor: c.line, paddingVertical: 8 },
  }),
);
