import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { submitMovement } from "@/features/movements/store";
import { useDepartments, useRequests } from "@/features/requests/api";
import { readStartedReturn, returnRequest, ReturnWaitingError } from "@/features/requests/returns";
import { returnable, type MaterialRequest, type ReturnItem } from "@/features/requests/rules";
import { useProfile } from "@/features/session/useProfile";
import { parseQuantity, type StockLine } from "@/features/stock/rules";
import { useStockLines } from "@/features/stock/useStockLines";
import { errorText, useText } from "@/i18n";
import { Button, Field, Message, Page, QuantityField, QueryState, Row, Section } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { ShelfLabel } from "@/ui/stock";
import { showToast } from "@/ui/toast";

/** Retour de pièces, soit sur une demande déjà remise, soit pour une pièce seule. */
export default function ReturnScreen() {
  const { demande, piece } = useLocalSearchParams<{ demande?: string; piece?: string }>();
  const { t } = useText();
  const requests = useRequests();
  const { lines } = useStockLines();

  if (demande) {
    const request = requests.data?.find((candidate) => candidate.id === demande);
    if (!request) return <Page>{requests.data ? <Message text={t("request.missing")} /> : <QueryState query={requests} />}</Page>;
    return <RequestReturn request={request} lines={lines} />;
  }
  const line = lines.find((candidate) => candidate.product.id === piece);
  return line ? <PartReturn line={line} /> : <Message text={t("part.missing")} />;
}

const PartTitle = ({ line, detail }: { line?: StockLine; detail?: string }) => (
  <Row title={line?.product.name ?? ""} detail={detail ?? line?.product.sku} leading={<ShelfLabel bin={line?.bin} />} trailing={<View />} />
);

function RequestReturn({ request, lines }: { request: MaterialRequest; lines: StockLine[] }) {
  const { t, format } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { agencyId } = useProfile();
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [started, setStarted] = useState<ReturnItem[] | null>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const open = returnable(request);
  const lineOf = (productId: string) => lines.find((line) => line.product.id === productId);

  useEffect(() => {
    void readStartedReturn(request.id).then(setStarted);
  }, [request.id]);

  const send = async () => {
    const items = started ?? [];
    if (!started) {
      for (const item of open) {
        const text = typed[item.productId] ?? "0";
        if (!Number(text.replace(",", ".") || 0)) continue;
        const parsed = parseQuantity(text, item.quantity);
        if (!parsed.ok) {
          return setError(t("order.tooMuch", { name: lineOf(item.productId)?.product.name ?? "", quantity: format.number(item.quantity) }));
        }
        items.push({ ...item, quantity: parsed.value });
      }
      if (!items.length) return setError(t("return.nothing"));
    }
    setBusy(true);
    setError(null);
    try {
      const note = [t("return.title"), reason.trim() || request.reasonText].filter(Boolean).join(", ");
      await returnRequest(request, items, agencyId, lines.map((line) => line.product), note);
      showToast(t("return.saved"));
      router.back();
    } catch (failure) {
      setStarted(items);
      setError(failure instanceof ReturnWaitingError ? t("return.interrupted") : errorText(t, failure));
      setBusy(false);
    } finally {
      void client.invalidateQueries({ queryKey: ["requests"] });
    }
  };

  if (started === undefined) return <Page>{null}</Page>;
  return (
    <Page footer={started || open.length ? <Button grow label={t(started ? "return.resume" : "return.confirm")} busy={busy} onPress={() => void send()} /> : undefined}>
      <StatusStrip />
      <Message text={t(started ? "return.started" : open.length ? "return.hint" : "return.none")} />
      {error ? <Message tone="danger" text={error} action={error === t("return.interrupted") ? { label: t("outbox.title"), onPress: () => router.push("/envois") } : undefined} /> : null}
      {started
        ? started.map((item) => <PartTitle key={item.productId} line={lineOf(item.productId)} detail={t("return.done", { quantity: format.number(item.quantity) })} />)
        : open.map((item) => (
            <View key={item.productId}>
              <PartTitle line={lineOf(item.productId)} detail={t("return.left", { quantity: format.number(item.quantity) })} />
              <QuantityField
                label={t("common.quantity")}
                unit={lineOf(item.productId)?.product.unit}
                value={typed[item.productId] ?? "0"}
                onChange={(value) => setTyped({ ...typed, [item.productId]: value })}
              />
            </View>
          ))}
      {!started && open.length ? (
        <Field label={t("request.reason")} placeholder={t("return.reasonPlaceholder")} value={reason} onChangeText={setReason} multiline maxLength={160} />
      ) : null}
    </Page>
  );
}

function PartReturn({ line }: { line: StockLine }) {
  const { t } = useText();
  const router = useRouter();
  const { agencyId } = useProfile();
  const departments = useDepartments();
  const [quantity, setQuantity] = useState("1");
  const [department, setDepartment] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { product } = line;

  const send = async () => {
    const parsed = parseQuantity(quantity);
    if (!parsed.ok) return setError(t("move.invalid"));
    if (!department.trim() || !reason.trim()) return setError(t("return.incomplete"));
    setBusy(true);
    const left = await submitMovement({
      type: "IN",
      productId: product.id,
      productName: product.name ?? product.sku ?? product.id,
      sku: product.sku,
      quantity: parsed.value,
      agencyId,
      notes: [t("return.title"), department.trim(), reason.trim()].join(", "),
    });
    if (!left) showToast(t("return.saved"));
    else if (left.status === "pending") showToast(t("move.queued"));
    else showToast(t("move.refused", { reason: left.error?.message || t("error.unknown") }));
    router.back();
  };

  return (
    <Page footer={<Button grow label={t("return.confirm")} busy={busy} onPress={() => void send()} />}>
      <StatusStrip />
      <PartTitle line={line} />
      {error ? <Message tone="danger" text={error} /> : null}
      <QuantityField label={t("common.quantity")} unit={product.unit} value={quantity} onChange={setQuantity} />
      {departments.data?.length ? (
        <Section title={t("return.department")}>
          {departments.data.map((option) => {
            const name = option.name || option.code || option.id.slice(0, 8);
            return <Row key={option.id} title={name} selected={name === department} trailing={name === department ? undefined : <View />} onPress={() => setDepartment(name)} />;
          })}
        </Section>
      ) : (
        <Field label={t("return.department")} value={department} onChangeText={setDepartment} maxLength={60} />
      )}
      <Field label={t("request.reason")} placeholder={t("return.reasonPlaceholder")} value={reason} onChangeText={setReason} multiline maxLength={120} />
    </Page>
  );
}
