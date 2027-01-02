import { useRouter, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useAgencyMovements, useEmployees } from "@/features/gestion/api";
import { isEntry, movementsPerDay } from "@/features/gestion/rules";
import { useOutbox } from "@/features/movements/store";
import { useOrders } from "@/features/purchases/api";
import { isReceivable, isToApprove } from "@/features/purchases/rules";
import { useRequests } from "@/features/requests/api";
import { requestStatus } from "@/features/requests/rules";
import { useProfile } from "@/features/session/useProfile";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, useText, type TextKey } from "@/i18n";
import { createStyles, fonts, useTheme, type Colors } from "@/theme";
import { LowStockChart, ShareChart, TrendChart } from "@/ui/charts";
import { displayName } from "@/ui/header";
import { Button, Card, Choices, Fact, Icon, Message, QueryState, Row, Section, Text } from "@/ui/kit";
import { Backdrop, Sheen } from "@/ui/glass";
import { Reveal, Touch } from "@/ui/motion";
import { StatusStrip } from "@/ui/status";
import { StockRow } from "@/ui/stock";
import { useTabSpace } from "@/ui/tabbar";

type Period = "7" | "30" | "90";
type Hue = "blue" | "green" | "amber" | "violet";

/** Le serveur donne les mouvements pièce par pièce : au-delà, on attend que la personne les demande. */
const AUTOMATIC_LIMIT = 80;

const Figure = ({ hue, title, value, href }: { hue: Hue; title: string; value?: number; href: Href }) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const { format } = useText();
  const router = useRouter();
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={`${title} : ${value ?? "-"}`}
      onPress={() => router.push(href)}
      outer={styles.figureOuter}
      style={[styles.figure, { backgroundColor: colors[`${hue}Card`], borderColor: colors[`${hue}Line`] }]}
    >
      <Sheen />
      <Text variant="small" style={[styles.figureTitle, { color: colors[`${hue}Text`] }]}>{title}</Text>
      <Text style={[styles.figureValue, { color: colors[`${hue}Value`] }]}>{value === undefined ? "-" : format.number(value)}</Text>
    </Touch>
  );
};

const CardTitle = ({ title, subtitle, href }: { title: string; subtitle?: string; href?: Href }) => {
  const styles = useStyles();
  const router = useRouter();
  const { t } = useText();
  return (
    <View style={styles.cardTitle}>
      <View style={styles.grow}>
        <Text variant="heading" accessibilityRole="header">{title}</Text>
        {subtitle ? <Text variant="small" tone="muted">{subtitle}</Text> : null}
      </View>
      {href ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`${t("home.view")}, ${title}`} hitSlop={12} onPress={() => router.push(href)}>
          <Text variant="small" tone="link">{t("home.view")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

export default function HomeScreen() {
  const { t, lang, format } = useText();
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const { user, organization, agencies, agencyId } = useProfile();
  const stock = useStockLines();
  const requests = useRequests();
  const orders = useOrders();
  const employees = useEmployees();
  const waiting = useOutbox((state) => state.entries.length);
  const space = useTabSpace();
  const [refreshing, setRefreshing] = useState(false);
  const [asked, setAsked] = useState(false);
  const [period, setPeriod] = useState<Period>("30");

  const parts = stock.products.data?.length;
  const movements = useAgencyMovements(asked || (parts ?? 0) <= AUTOMATIC_LIMIT);

  const short = stock.lines
    .filter((line) => line.state === "out" || line.state === "low")
    .sort((a, b) => Number(a.state !== "out") - Number(b.state !== "out") || (a.quantity ?? 0) - (b.quantity ?? 0));
  const out = short.filter((line) => line.state === "out").length;
  const withStatus = (status: string) => requests.data?.filter((request) => requestStatus(request) === status).length;

  const tasks: { name: "outbox" | "out" | "pending" | "approved" | "orders" | "receivable"; count: number | undefined; href: Href; urgent?: boolean }[] = [
    { name: "outbox", count: waiting, href: "/envois", urgent: true },
    { name: "out", count: stock.levels.data ? out : undefined, href: "/stock?filtre=out", urgent: true },
    { name: "pending", count: withStatus("PENDING"), href: "/demandes" },
    { name: "approved", count: withStatus("APPROVED"), href: "/demandes" },
    { name: "orders", count: orders.data?.filter(isToApprove).length, href: "/achats" },
    { name: "receivable", count: orders.data?.filter(isReceivable).length, href: "/achats" },
  ];
  const open = tasks.filter((task) => task.count);

  const days = Number(period);
  const trend = useMemo(() => movementsPerDay(movements.data ?? [], days), [movements.data, days]);
  const entered = trend.recent.filter(isEntry).length;
  const names = useMemo(() => new Map(stock.products.data?.map((product) => [product.id, product.name ?? product.sku ?? ""])), [stock.products.data]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([stock.refresh(), requests.refetch(), orders.refetch(), employees.refetch(), ...(movements.data ? [movements.refetch()] : [])]);
    setRefreshing(false);
  };

  const pending = movements.data ? null : movements.fetchStatus === "idle" && !movements.error && (parts ?? 0) > AUTOMATIC_LIMIT ? (
    <View style={styles.load}>
      <Button kind="outline" label={t("home.load")} onPress={() => setAsked(true)} />
    </View>
  ) : (
    <QueryState query={movements} />
  );

  return (
    <View style={styles.page}>
      <Backdrop />
      <StatusStrip />
      <ScrollView contentContainerStyle={{ paddingBottom: space }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}>
        <Pressable accessibilityRole="search" accessibilityLabel={t("common.search")} onPress={() => router.push("/stock")} style={styles.search}>
          <Icon name="magnify" color={colors.muted} />
          <Text tone="muted">{t("home.search")}</Text>
        </Pressable>

        <Reveal>
          <Card style={styles.welcome}>
            <Text accessibilityRole="header" style={styles.welcomeText}>{t("home.welcome", { name: user.firstName || displayName(user) })}</Text>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Section>
            <Text variant="small" tone="muted" style={styles.label}>{t("home.context")}</Text>
            <Fact label={t("home.workspace")} value={organization.name} />
            <Fact label={t("home.agency")} value={agencies.find((agency) => agency.id === agencyId)?.name} />
          </Section>
        </Reveal>

        <Reveal delay={160} style={styles.figures}>
          <Figure hue="blue" title={t("agency.title")} value={agencies.length} href="/agences" />
          <Figure hue="green" title={t("employee.title")} value={employees.data?.length} href="/employes" />
          <Figure hue="amber" title={t("home.lowStock")} value={stock.levels.data ? short.length : undefined} href="/stock?filtre=low" />
          <Figure hue="violet" title={t("home.movements")} value={movements.data?.length} href="/tracabilite" />
        </Reveal>

        <Reveal delay={240}>
          {open.length ? (
            <Section title={t("home.todo")}>
              {open.map((task) => (
                <Row
                  key={task.name}
                  title={t(`home.${task.name}.${lang === "fr" ? (task.count! < 2 ? "one" : "other") : task.count === 1 ? "one" : "other"}`)}
                  onPress={() => router.push(task.href)}
                  leading={<Text variant="figure" tone={task.urgent ? "danger" : "link"} style={styles.count}>{task.count}</Text>}
                />
              ))}
            </Section>
          ) : null}

          <Section>
            <CardTitle title={t("home.health")} subtitle={stock.levels.dataUpdatedAt ? t("common.updated", { time: format.time(stock.levels.dataUpdatedAt) }) : undefined} href="/stock" />
            <QueryState query={stock.products} />
            {stock.products.data && stock.levels.error && !stock.levels.data ? (
              <Message tone="danger" text={errorText(t, stock.levels.error)} action={{ label: t("common.retry"), onPress: () => void stock.levels.refetch() }} />
            ) : null}
            {short.slice(0, 5).map((line) => <StockRow key={line.product.id} line={line} />)}
            {stock.levels.data && stock.lines.length > 0 && !short.length ? <Message text={t("home.allGood")} /> : null}
            {parts === 0 ? <Message text={t("stock.empty")} /> : null}
          </Section>

          <Section>
            <CardTitle title={t("home.movements")} href="/tracabilite" />
            {pending}
            {movements.data?.length === 0 ? <Message text={t("home.noMovement")} /> : null}
            {movements.data?.slice(0, 5).map((movement) => (
              <Row
                key={movement.id}
                title={names.get(movement.productId) ?? ""}
                detail={[movement.occurredAt ? format.dateTime(movement.occurredAt) : null, movement.referenceNumber].filter(Boolean).join(", ")}
                leading={<Text variant="small" tone={isEntry(movement) ? "ok" : "danger"} style={styles.kind}>{t(isEntry(movement) ? "home.in" : "home.out")}</Text>}
                trailing={<Text variant="strong">{format.number(Math.abs(Number(movement.quantity ?? 0)))}</Text>}
                onPress={() => router.push(`/piece/${movement.productId}`)}
              />
            ))}
          </Section>

          <Section title={t("home.snapshot")}>
            <Fact label={t("home.workspace")} value={organization.name} />
            <Fact label={t("home.plan")} value={user.plan ? (user.plan === "FREE_TIER" ? t("home.freePlan") : user.plan.replaceAll("_", " ")) : undefined} />
            <Fact label={t("home.products")} value={parts === undefined ? undefined : format.number(parts)} />
          </Section>

          <Section>
            <CardTitle title={t("home.analytics")} subtitle={t("home.lastDays", { days })} />
            <Choices<Period> value={period} onChange={setPeriod} options={(["7", "30", "90"] as const).map((value) => ({ value, label: t("report.days", { count: value }) }))} />
          </Section>

          <Section>
            <CardTitle title={t("home.trend")} subtitle={t("home.trendHint", { days })} />
            {pending}
            {movements.data ? (
              <TrendChart values={trend.counts} labels={[trend.first, trend.middle, trend.last].map((day) => format.day(day))} description={t("home.trendText", { count: trend.recent.length, days })} />
            ) : null}
          </Section>

          <Section>
            <CardTitle title={t("home.lowShare")} subtitle={t("home.lowShareHint")} />
            {short.length ? (
              <LowStockChart
                quantityLabel={t("common.quantity")}
                minLabel={t("part.min")}
                rows={short.slice(0, 5).map((line) => ({ id: line.product.id, label: line.product.sku ?? line.product.name ?? "", quantity: line.quantity ?? 0, min: line.product.minStockLevel ?? 0 }))}
              />
            ) : (
              <Message text={t("home.allGood")} />
            )}
          </Section>

          <Section>
            <CardTitle title={t("home.split")} subtitle={t("home.splitHint")} />
            {pending}
            {movements.data ? (
              trend.recent.length ? (
                <ShareChart parts={([["move.IN", entered], ["move.OUT", trend.recent.length - entered]] as [TextKey, number][]).map(([key, value]) => ({ label: t(key), value })).filter((part) => part.value)} />
              ) : (
                <Message text={t("home.noMovement")} />
              )
            ) : null}
          </Section>
        </Reveal>
      </ScrollView>
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    search: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 16, marginTop: 6, paddingHorizontal: 16, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
    welcome: { paddingHorizontal: 16, paddingVertical: 26 },
    welcomeText: { fontFamily: fonts.medium, fontSize: 27, lineHeight: 34, textAlign: "center" },
    label: { fontFamily: fonts.medium, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
    figures: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingHorizontal: 16, marginTop: 14 },
    figureOuter: { flexGrow: 1, flexBasis: "45%" },
    figure: { alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 18, borderRadius: 18, borderWidth: 1, overflow: "hidden" },
    figureTitle: { fontFamily: fonts.medium, textAlign: "center" },
    figureValue: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, fontVariant: ["tabular-nums"] },
    cardTitle: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
    grow: { flex: 1 },
    count: { minWidth: 30 },
    kind: { minWidth: 50, fontFamily: fonts.bold },
    load: { paddingHorizontal: 16, paddingVertical: 14, alignItems: "flex-start" },
  }),
);
