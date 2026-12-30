import { FlatList, Linking, View } from "react-native";
import { useSuppliers } from "@/features/purchases/api";
import { useText } from "@/i18n";
import { Icon, Message, QueryState, Row } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";

export default function SuppliersScreen() {
  const { t } = useText();
  const suppliers = useSuppliers();
  const nameOf = (supplier: { displayName?: string; name?: string; longName?: string; code?: string }) =>
    supplier.displayName || supplier.name || supplier.longName || supplier.code || "";
  return (
    <FlatList
      data={[...(suppliers.data ?? [])].sort((a, b) => nameOf(a).localeCompare(nameOf(b)))}
      keyExtractor={(supplier) => supplier.id}
      refreshing={suppliers.isRefetching}
      onRefresh={() => void suppliers.refetch()}
      ListHeaderComponent={<StatusStrip />}
      ListEmptyComponent={suppliers.data ? <Message text={t("supplier.empty")} /> : <QueryState query={suppliers} />}
      renderItem={({ item }) => {
        const contact = item.phoneNumber ? `tel:${item.phoneNumber}` : item.email ? `mailto:${item.email}` : null;
        return (
          <Row
            title={nameOf(item)}
            detail={[item.phoneNumber, item.email].filter(Boolean).join(", ") || item.code}
            onPress={contact ? () => void Linking.openURL(contact) : undefined}
            trailing={contact ? <Icon name={item.phoneNumber ? "phone-outline" : "email-outline"} /> : <View />}
          />
        );
      }}
    />
  );
}
