import { useQuery } from "@tanstack/react-query";
import { kernelFetch, query } from "@/kernel/kernelClient";
import { useProfile } from "@/features/session/useProfile";
import { nextOrderStatus, orderedQuantity, type PurchaseOrder, type Receipt } from "./rules";

const enc = encodeURIComponent;

export const useOrders = () => {
  const { organization } = useProfile();
  return useQuery({
    queryKey: ["orders", organization.id],
    queryFn: async () => (await kernelFetch<PurchaseOrder[] | null>("/api/spare/purchase-orders")) ?? [],
  });
};

export const useReceipts = () => {
  const { organization } = useProfile();
  return useQuery({
    queryKey: ["receipts", organization.id],
    queryFn: async () => (await kernelFetch<Receipt[] | null>("/api/spare/receipts")) ?? [],
  });
};

/** Approuver une commande l'envoie au fournisseur, la refuser l'annule : mêmes états que sur le site. */
export const decideOrder = (id: string, status: "SENT" | "CANCELLED") =>
  kernelFetch<PurchaseOrder>(`/api/spare/purchase-orders/${enc(id)}/status`, { method: "PATCH", body: { status } });

export type Supplier = {
  id: string;
  displayName?: string;
  name?: string;
  longName?: string;
  code?: string;
  email?: string;
  phoneNumber?: string;
  enabled?: boolean;
  active?: boolean;
};

export const useSuppliers = () => {
  const { organization } = useProfile();
  return useQuery({
    queryKey: ["suppliers", organization.id],
    queryFn: async () =>
      (await kernelFetch<Supplier[] | null>(`/api/suppliers${query({ organizationId: organization.id })}`)) ?? [],
  });
};

export type ReceiveResult = { receipt: Receipt; posted: boolean };

/**
 * Enregistre le bordereau, met la commande à jour, puis fait entrer les pièces en stock.
 * Une fois le bordereau créé, un échec des étapes suivantes n'est pas une perte : le bordereau
 * reste à poster depuis l'écran de la commande.
 */
export async function receiveOrder(
  order: PurchaseOrder,
  agencyId: string,
  alreadyReceived: Map<string, number>,
  quantities: Map<string, number>,
  note?: string,
): Promise<ReceiveResult> {
  const lines = (order.lines ?? [])
    .filter((line) => (quantities.get(line.id) ?? 0) > 0)
    .map((line) => ({
      poLineId: line.id,
      productId: line.productId,
      productName: line.productName,
      sku: line.sku,
      orderedQty: orderedQuantity(line),
      receivedQty: quantities.get(line.id),
    }));
  const receipt = await kernelFetch<Receipt>("/api/spare/receipts", {
    method: "POST",
    body: { poId: order.id, agencyId, note: note || undefined, lines },
    timeoutMs: 30_000,
  });
  await kernelFetch(`/api/spare/purchase-orders/${enc(order.id)}/status`, {
    method: "PATCH",
    body: { status: nextOrderStatus(order, alreadyReceived, quantities) },
  }).catch(() => undefined);
  const posted = await postReceipt(receipt.id).then(
    () => true,
    () => false,
  );
  return { receipt, posted };
}

export const postReceipt = (id: string) =>
  kernelFetch<Receipt>(`/api/spare/receipts/${enc(id)}/post-to-stock`, { method: "PATCH", timeoutMs: 30_000 });
