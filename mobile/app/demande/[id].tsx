import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { approveRequest, issueRequest, IssueWaitingError, rejectRequest, useDepartments, useRequests } from "@/features/requests/api";
import { remainingToIssue, requestStatus, returnable } from "@/features/requests/rules";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, statusText, useText } from "@/i18n";
import { Button, Fact, Field, Message, Page, QueryState, Row, Section, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { ShelfLabel } from "@/ui/stock";
import { showToast } from "@/ui/toast";

export default function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, format } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { agencyId, permissions } = useProfile();
  const requests = useRequests();
  const departments = useDepartments();
  const { lines } = useStockLines();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const request = requests.data?.find((candidate) => candidate.id === id);
  if (!request) {
    return <Page>{requests.data ? <Message text={t("request.missing")} /> : <QueryState query={requests} />}</Page>;
  }

  const status = requestStatus(request);
  const stockOf = (productId: string) => lines.find((line) => line.product.id === productId);
  const missing = remainingToIssue(request).some((item) => {
    const quantity = stockOf(item.productId)?.quantity;
    return typeof quantity === "number" && quantity < item.quantity;
  });

  const run = async (name: string, action: () => Promise<unknown>, success: string) => {
    setBusy(name);
    setError(null);
    try {
      await action();
      showToast(success);
      setRejecting(false);
    } catch (failure) {
      setError(failure instanceof IssueWaitingError ? t("request.interrupted") : errorText(t, failure));
    } finally {
      await client.invalidateQueries({ queryKey: ["requests"] });
      setBusy(null);
    }
  };

  const approve = () => run("approve", () => approveRequest(id), statusText(t, "request", "APPROVED"));
  const reject = () => run("reject", () => rejectRequest(id, reason.trim()), statusText(t, "request", "REJECTED"));
  const issue = () => run("issue", () => issueRequest(request, agencyId, lines.map((line) => line.product)), statusText(t, "request", "ISSUED"));

  const footer =
    status === "PENDING" && can(permissions, "resources:write") ? (
      rejecting ? (
        <>
          <Button grow kind="outline" label={t("common.cancel")} disabled={busy !== null} onPress={() => setRejecting(false)} />
          <Button grow kind="outline" tone="danger" label={t("request.confirmReject")} busy={busy === "reject"} disabled={!reason.trim()} onPress={() => void reject()} />
        </>
      ) : (
        <>
          <Button grow kind="outline" label={t("request.reject")} disabled={busy !== null} onPress={() => setRejecting(true)} />
          <Button grow label={t("request.approve")} busy={busy === "approve"} onPress={() => void approve()} />
        </>
      )
    ) : status === "APPROVED" && can(permissions, "inventory:write") ? (
      <Button grow label={t("request.issue")} busy={busy === "issue"} disabled={missing} onPress={() => void issue()} />
    ) : returnable(request).length && can(permissions, "inventory:write") ? (
      <Button grow kind="outline" label={t("return.parts")} onPress={() => router.push({ pathname: "/retour", params: { demande: id } })} />
    ) : undefined;

  return (
    <Page footer={footer}>
      <Stack.Screen options={{ title: statusText(t, "request", status) }} />
      <StatusStrip />
      {error ? (
        <Message tone="danger" text={error} action={error === t("request.interrupted") ? { label: t("outbox.title"), onPress: () => router.push("/envois") } : undefined} />
      ) : null}
      <Section title={request.reasonText || request.reasonCode}>
        <Fact label={t("request.department")} value={departments.data?.find((department) => department.id === request.departmentId)?.name} />
      </Section>
      {rejecting ? <Field label={t("request.rejectReason")} value={reason} onChangeText={setReason} autoFocus multiline maxLength={300} /> : null}
      <Section title={t("request.parts")}>
        {(request.items ?? []).map((item) => {
          const line = stockOf(item.productId);
          return (
            <Row
              key={item.productId}
              title={line?.product.name ?? item.productId.slice(0, 8).toUpperCase()}
              detail={[
                item.quantityIssued ? t("request.issued", { quantity: format.number(Number(item.quantityIssued)) }) : null,
                item.quantityReturned ? t("return.done", { quantity: format.number(Number(item.quantityReturned)) }) : null,
                typeof line?.quantity === "number" ? t("request.inStock", { quantity: format.number(line.quantity) }) : null,
              ]
                .filter(Boolean)
                .join(", ")}
              leading={<ShelfLabel bin={line?.bin} />}
              trailing={<Text variant="figure">{format.number(Number(item.quantityRequested ?? 0))}</Text>}
              onPress={line ? () => router.push(`/piece/${item.productId}`) : undefined}
            />
          );
        })}
      </Section>
      {status === "APPROVED" ? <Message tone={missing ? "danger" : "muted"} text={t(missing ? "request.lack" : "request.issueHint")} /> : null}
    </Page>
  );
}
