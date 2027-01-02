import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { decideWorkflow, useWorkflowRequests, type WorkflowRequest } from "@/features/gestion/api";
import { useOrders } from "@/features/purchases/api";
import { isToApprove } from "@/features/purchases/rules";
import { useRequests } from "@/features/requests/api";
import { requestStatus } from "@/features/requests/rules";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { errorText, useText } from "@/i18n";
import { Button, Message, Page, QueryState, Row, Section } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { showToast } from "@/ui/toast";

const describe = (request: WorkflowRequest) => {
  try {
    const payload = JSON.parse(request.payloadJson ?? "{}") as Record<string, unknown>;
    return [payload.title, payload.reason, payload.description, payload.note].filter((value) => typeof value === "string").join(", ");
  } catch {
    return "";
  }
};

export default function ApprovalsScreen() {
  const { t, format } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const allowed = can(useProfile().permissions, "resources:write");
  const requests = useRequests();
  const orders = useOrders();
  const workflow = useWorkflowRequests();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingRequests = requests.data?.filter((request) => requestStatus(request) === "PENDING");
  const pendingOrders = orders.data?.filter(isToApprove);
  const pendingWorkflow = workflow.data?.filter((request) => (request.status ?? "PENDING").toUpperCase() === "PENDING");

  const decide = async (id: string, decision: "approve" | "reject") => {
    setBusy(`${id}:${decision}`);
    setError(null);
    try {
      await decideWorkflow(id, decision);
      showToast(t("common.saved"));
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      await client.invalidateQueries({ queryKey: ["workflow"] });
      setBusy(null);
    }
  };

  return (
    <Page>
      <StatusStrip />
      {error ? <Message tone="danger" text={error} /> : null}
      <Section title={t("tab.requests")}>
        <QueryState query={requests} />
        {pendingRequests?.map((request) => (
          <Row key={request.id} title={request.reasonText || request.reasonCode || request.id.slice(0, 8)} detail={request.updatedAt ? format.dateTime(request.updatedAt) : undefined} onPress={() => router.push(`/demande/${request.id}`)} />
        ))}
        {pendingRequests?.length === 0 ? <Message text={t("approval.none")} /> : null}
      </Section>
      <Section title={t("approval.orders")}>
        <QueryState query={orders} />
        {pendingOrders?.map((order) => (
          <Row key={order.id} title={order.supplierName ?? ""} detail={order.poNumber} onPress={() => router.push(`/commande/${order.id}`)} />
        ))}
        {pendingOrders?.length === 0 ? <Message text={t("approval.none")} /> : null}
      </Section>
      <Section title={t("approval.other")}>
        <QueryState query={workflow} />
        {pendingWorkflow?.map((request) => (
          <View key={request.id}>
            <Row title={describe(request) || request.type || request.id.slice(0, 8)} detail={request.createdAt ? format.dateTime(request.createdAt) : undefined} />
            {allowed ? (
              <View style={styles.actions}>
                <Button grow kind="outline" label={t("request.reject")} busy={busy === `${request.id}:reject`} disabled={busy !== null} onPress={() => void decide(request.id, "reject")} />
                <Button grow label={t("request.approve")} busy={busy === `${request.id}:approve`} disabled={busy !== null} onPress={() => void decide(request.id, "approve")} />
              </View>
            ) : null}
          </View>
        ))}
        {pendingWorkflow?.length === 0 ? <Message text={t("approval.none")} /> : null}
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({ actions: { flexDirection: "row", gap: 10, padding: 16 } });
