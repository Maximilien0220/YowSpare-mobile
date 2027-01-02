import { useRouter } from "expo-router";
import { totalsOf } from "@/features/local/rules";
import { useLocalData } from "@/features/local/store";
import { useText } from "@/i18n";
import { Message, Row, Text } from "@/ui/kit";
import { ListPage, localQuery } from "@/ui/list";

export default function QuotationsScreen() {
  const { t, format } = useText();
  const router = useRouter();
  const quotations = useLocalData((state) => state.quotations);
  return (
    <ListPage
      query={localQuery(quotations)}
      empty={t("quote.empty")}
      search={(quotation) => `${quotation.number} ${quotation.supplierName}`}
      header={<Message text={t("local.hint")} />}
      add={{ label: t("quote.new"), onPress: () => router.push("/devis-nouveau") }}
      render={(quotation) => (
        <Row
          title={quotation.supplierName}
          detail={[quotation.number, t(`quote.status.${quotation.status}`)].join(", ")}
          trailing={<Text variant="strong">{format.number(Math.round(totalsOf(quotation).net))}</Text>}
          onPress={() => router.push({ pathname: "/devis-detail", params: { id: quotation.id } })}
        />
      )}
    />
  );
}
