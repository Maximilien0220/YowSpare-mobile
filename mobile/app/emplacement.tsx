import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { placePart } from "@/features/catalog/api";
import { useProfile } from "@/features/session/useProfile";
import { useStockLines } from "@/features/stock/useStockLines";
import { useText } from "@/i18n";
import { Form, textOf } from "@/ui/form";
import { Message, Row } from "@/ui/kit";
import { ShelfLabel } from "@/ui/stock";
import { showToast } from "@/ui/toast";

export default function PlaceScreen() {
  const { piece } = useLocalSearchParams<{ piece: string }>();
  const { t } = useText();
  const router = useRouter();
  const client = useQueryClient();
  const { agencyId } = useProfile();
  const line = useStockLines().lines.find((candidate) => candidate.product.id === piece);
  if (!line) return <Message text={t("part.missing")} />;
  return (
    <Form
      header={<Row title={line.product.name ?? ""} detail={line.product.sku} leading={<ShelfLabel bin={line.bin} />} />}
      fields={[{ key: "bin", label: t("part.bin"), required: true, placeholder: "A1", hint: t("place.hint"), maxLength: 20 }]}
      initial={{ bin: line.bin ?? "" }}
      submitLabel={t("common.save")}
      onSubmit={async (values) => {
        await placePart(agencyId, piece, textOf(values, "bin").toUpperCase(), line.quantity ?? 0);
        await client.invalidateQueries({ queryKey: ["locations"] });
        showToast(t("common.saved"));
        router.back();
      }}
    />
  );
}
