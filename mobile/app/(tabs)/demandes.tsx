import { useRouter } from "expo-router";
import { FlatList, StyleSheet, View } from "react-native";
import { useDepartments, useRequests } from "@/features/requests/api";
import { requestStatus, sortRequests } from "@/features/requests/rules";
import { statusText, useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Button, Message, PageHeader, QueryState, Row, Text } from "@/ui/kit";
import { Backdrop } from "@/ui/glass";
import { StatusStrip } from "@/ui/status";
import { useTabSpace } from "@/ui/tabbar";

export default function RequestsScreen() {
  const { t, format } = useText();
  const styles = useStyles();
  const router = useRouter();
  const space = useTabSpace();
  const requests = useRequests();
  const departments = useDepartments();

  return (
    <View style={styles.page}>
      <Backdrop />
      <StatusStrip />
      <FlatList
        contentContainerStyle={{ paddingBottom: space + 62 }}
        ListHeaderComponent={<PageHeader title={t("menu.requests")} subtitle={t("page.requests")} />}
        data={sortRequests(requests.data ?? [])}
        keyExtractor={(request) => request.id}
        refreshing={requests.isRefetching}
        onRefresh={() => void requests.refetch()}
        ListEmptyComponent={requests.data ? <Message text={t("request.empty")} /> : <QueryState query={requests} />}
        renderItem={({ item }) => {
          const status = requestStatus(item);
          const count = item.items?.length ?? 0;
          const department = departments.data?.find((candidate) => candidate.id === item.departmentId)?.name;
          return (
            <Row
              title={item.reasonText || item.reasonCode || item.id.slice(0, 8).toUpperCase()}
              detail={[department, count === 1 ? t("request.items.one") : t("request.items.other", { count }), item.updatedAt ? format.date(item.updatedAt) : null]
                .filter(Boolean)
                .join(", ")}
              onPress={() => router.push(`/demande/${item.id}`)}
            >
              <Text variant="small" style={styles.status} tone={status === "PENDING" || status === "APPROVED" ? "accent" : status === "REJECTED" ? "danger" : "muted"}>
                {statusText(t, "request", status)}
              </Text>
            </Row>
          );
        }}
      />
      <View style={[styles.footer, { bottom: space }]}>
        <Button grow icon="plus" label={t("request.new")} onPress={() => router.push("/demande/nouvelle")} />
      </View>
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    status: { fontFamily: "Roboto-Medium", marginTop: 2 },
    footer: { position: "absolute", left: 16, right: 16, flexDirection: "row" },
  }),
);
