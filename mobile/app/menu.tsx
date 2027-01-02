import { useRouter, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { KSM_URL } from "@/config";
import { can } from "@/features/session/rules";
import { useSession } from "@/features/session/store";
import { useProfile } from "@/features/session/useProfile";
import { useText, type TextKey } from "@/i18n";
import { Icon, Page, Row, Section, type IconName } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";

type Entry = { title: TextKey; icon: IconName; href: Href; needs?: string };

const GROUPS: { title: TextKey; entries: Entry[] }[] = [
  {
    title: "menu.stock",
    entries: [
      { title: "count.title", icon: "clipboard-check-outline", href: "/inventaire", needs: "inventory:read" },
      { title: "trace.title", icon: "history", href: "/tracabilite", needs: "inventory:read" },
      { title: "report.title", icon: "chart-bar", href: "/rapports", needs: "inventory:read" },
      { title: "warehouse.title", icon: "warehouse", href: "/entrepot", needs: "inventory:read" },
      { title: "category.title", icon: "tag-multiple-outline", href: "/categories", needs: "products:read" },
      { title: "article.new", icon: "plus-box-outline", href: "/article", needs: "products:write" },
    ],
  },
  {
    title: "menu.work",
    entries: [
      { title: "approval.title", icon: "check-decagram-outline", href: "/approbations", needs: "resources:read" },
      { title: "work.title", icon: "wrench-outline", href: "/ordres", needs: "inventory:read" },
      { title: "incident.title", icon: "alert-outline", href: "/anomalies" },
    ],
  },
  {
    title: "menu.purchases",
    entries: [
      { title: "plan.title", icon: "calendar-clock-outline", href: "/planification", needs: "procurement:read" },
      { title: "quote.title", icon: "file-document-outline", href: "/devis", needs: "procurement:read" },
      { title: "order.suppliers", icon: "domain", href: "/fournisseurs", needs: "third-parties:read" },
    ],
  },
  {
    title: "menu.organization",
    entries: [
      { title: "organization.title", icon: "office-building-outline", href: "/organisation", needs: "organizations:read" },
      { title: "agency.title", icon: "map-marker-outline", href: "/agences", needs: "organizations:read" },
      { title: "department.title", icon: "account-group-outline", href: "/services", needs: "organizations:read" },
      { title: "employee.title", icon: "badge-account-outline", href: "/employes", needs: "hrm:employee:read" },
      { title: "role.title", icon: "shield-key-outline", href: "/roles", needs: "administration:roles:read" },
      { title: "settings.title", icon: "cog-outline", href: "/reglages", needs: "settings:read" },
    ],
  },
];

export default function MenuScreen() {
  const { t } = useText();
  const router = useRouter();
  const { permissions } = useProfile();
  const demo = useSession((state) => state.demo);
  return (
    <Page>
      <StatusStrip />
      {GROUPS.map((group) => {
        const entries = group.entries.filter((entry) => !entry.needs || can(permissions, entry.needs));
        return entries.length ? (
          <Section key={group.title} title={t(group.title)}>
            {entries.map((entry) => (
              <Row key={entry.title} title={t(entry.title)} leading={<Icon name={entry.icon} />} onPress={() => router.push(entry.href)} />
            ))}
            {group.title === "menu.organization" && !demo ? (
              // L'abonnement se paie sur KSM : une application mobile ne doit pas encaisser elle-même.
              <Row title={t("menu.subscription")} leading={<Icon name="credit-card-outline" />} trailing={<Icon name="open-in-new" size={20} />} onPress={() => void WebBrowser.openBrowserAsync(KSM_URL)} />
            ) : null}
          </Section>
        ) : null;
      })}
    </Page>
  );
}
