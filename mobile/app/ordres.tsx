import { useRouter } from "expo-router";
import { useLocalData } from "@/features/local/store";
import { useText } from "@/i18n";
import { Message, Row } from "@/ui/kit";
import { ListPage, localQuery } from "@/ui/list";

const RANK = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export default function WorkOrdersScreen() {
  const { t } = useText();
  const router = useRouter();
  const orders = useLocalData((state) => state.workOrders);
  const sorted = [...orders].sort((a, b) => Number(a.status === "DONE") - Number(b.status === "DONE") || RANK[a.priority] - RANK[b.priority]);
  return (
    <ListPage
      query={localQuery(sorted)}
      empty={t("work.empty")}
      search={(order) => `${order.title} ${order.department}`}
      header={<Message text={t("local.hint")} />}
      add={{ label: t("work.new"), onPress: () => router.push("/ordre-nouveau") }}
      render={(order) => (
        <Row title={order.title} detail={[order.department, t(`priority.${order.priority}`), t(`work.status.${order.status}`)].join(", ")} onPress={() => router.push({ pathname: "/ordre", params: { id: order.id } })} />
      )}
    />
  );
}
