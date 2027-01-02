import { useRouter } from "expo-router";
import { useState } from "react";
import { useAgencyMovements } from "@/features/gestion/api";
import { planFor } from "@/features/gestion/rules";
import { can } from "@/features/session/rules";
import { useProfile } from "@/features/session/useProfile";
import { useStockLines } from "@/features/stock/useStockLines";
import { useText } from "@/i18n";
import { Button, Choices, Message, Page, QueryState, Row, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import type { DraftLine } from "@/ui/lines";
import { ShelfLabel } from "@/ui/stock";

type Period = "7" | "30" | "90";

export default function PlanScreen() {
  const { t, format } = useText();
  const router = useRouter();
  const [period, setPeriod] = useState<Period>("30");
  const { permissions } = useProfile();
  const { lines, products } = useStockLines();
  const movements = useAgencyMovements();
  const rows = movements.data ? planFor(lines, movements.data, Number(period)) : [];

  const order = () => {
    const items: DraftLine[] = rows.map(({ line, suggested }) => ({
      productId: line.product.id, name: line.product.name ?? line.product.sku ?? "", sku: line.product.sku, quantity: String(suggested), price: line.product.defaultCostPrice?.toString() ?? "",
    }));
    router.push({ pathname: "/nouvelle-commande", params: { lignes: JSON.stringify(items) } });
  };

  return (
    <Page footer={rows.length && can(permissions, "procurement:write") ? <Button grow label={t("plan.order")} onPress={order} /> : undefined}>
      <StatusStrip />
      <Message text={t("plan.hint")} />
      <Choices<Period> value={period} onChange={setPeriod} options={(["7", "30", "90"] as const).map((value) => ({ value, label: t("report.days", { count: value }) }))} />
      <QueryState query={products.data ? movements : products} />
      {rows.map(({ line, suggested, coverDays, urgent }) => (
        <Row
          key={line.product.id}
          title={line.product.name ?? ""}
          detail={[
            t("request.inStock", { quantity: format.number(line.quantity!) }),
            coverDays === null ? null : t("plan.cover", { days: format.number(Math.floor(coverDays)) }),
          ].filter(Boolean).join(", ")}
          leading={<ShelfLabel bin={line.bin} />}
          onPress={() => router.push(`/piece/${line.product.id}`)}
          trailing={<Text variant="figure" tone={urgent ? "danger" : "text"}>{`+${format.number(suggested)}`}</Text>}
        />
      ))}
      {movements.data && !rows.length ? <Message text={t("home.allGood")} /> : null}
    </Page>
  );
}
