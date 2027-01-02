import AsyncStorage from "@react-native-async-storage/async-storage";
import { submitMovement } from "@/features/movements/store";
import { useSession } from "@/features/session/store";
import type { Product } from "@/features/stock/rules";
import { kernelFetch } from "@/kernel/kernelClient";
import { returnReference, type MaterialRequest, type ReturnItem } from "./rules";

const keyOf = (requestId: string) => `yowspare.return.${requestId}`;

export class ReturnWaitingError extends Error {}

/** Retour commencé mais pas terminé. Ses quantités ne changent plus : les pièces sont peut-être déjà en stock. */
export const readStartedReturn = async (requestId: string): Promise<ReturnItem[] | null> => {
  if (useSession.getState().demo) return null;
  const raw = await AsyncStorage.getItem(keyOf(requestId));
  return raw ? (JSON.parse(raw) as ReturnItem[]) : null;
};

/**
 * Fait rentrer les pièces rendues, puis l'inscrit sur la demande, dans le même ordre que la remise.
 * Reprendre après une coupure ne fait pas entrer deux fois les mêmes pièces.
 */
export async function returnRequest(request: MaterialRequest, items: ReturnItem[], agencyId: string, products: Product[], note: string) {
  if (!useSession.getState().demo) await AsyncStorage.setItem(keyOf(request.id), JSON.stringify(items));
  for (const item of items) {
    const product = products.find((candidate) => candidate.id === item.productId);
    const left = await submitMovement(
      {
        type: "IN",
        productId: item.productId,
        productName: product?.name ?? item.productId,
        sku: product?.sku,
        quantity: item.quantity,
        agencyId,
        notes: note,
      },
      returnReference(request.id, item),
    );
    if (left) throw new ReturnWaitingError();
  }
  const updated = await kernelFetch<MaterialRequest>(`/api/spare/material-requests/${encodeURIComponent(request.id)}/return`, {
    method: "POST",
    body: { items: items.map(({ productId, quantity }) => ({ productId, quantity })), note },
  });
  await AsyncStorage.removeItem(keyOf(request.id));
  return updated;
}
