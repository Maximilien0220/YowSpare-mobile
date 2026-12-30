import { useQuery } from "@tanstack/react-query";
import { kernelFetch, query } from "@/kernel/kernelClient";
import { useProfile } from "@/features/session/useProfile";
import { submitMovement } from "@/features/movements/store";
import type { Product } from "@/features/stock/rules";
import { issueReference, remainingToIssue, type MaterialRequest } from "./rules";

export type Department = { id: string; name?: string; code?: string };

const path = "/api/spare/material-requests";
const one = (id: string, action: string) => `${path}/${encodeURIComponent(id)}/${action}`;

export const useRequests = () => {
  const { organization, agencyId } = useProfile();
  return useQuery({
    queryKey: ["requests", organization.id, agencyId],
    queryFn: async () => (await kernelFetch<MaterialRequest[] | null>(`${path}${query({ agencyId })}`)) ?? [],
  });
};

export const useDepartments = () => {
  const { organization, agencyId } = useProfile();
  return useQuery({
    queryKey: ["departments", organization.id, agencyId],
    queryFn: async () =>
      (await kernelFetch<Department[] | null>(`/api/spare/departments${query({ agencyId, active: "true" })}`)) ?? [],
  });
};

export type NewRequest = {
  departmentId: string;
  reasonText: string;
  items: { productId: string; quantity: number }[];
};

export const createRequest = (body: NewRequest) => kernelFetch<MaterialRequest>(path, { method: "POST", body });

export const approveRequest = (id: string) => kernelFetch<MaterialRequest>(one(id, "approve"), { method: "POST" });

export const rejectRequest = (id: string, reason: string) =>
  kernelFetch<MaterialRequest>(one(id, "reject"), { method: "POST", body: { reason } });

export class IssueWaitingError extends Error {}

/**
 * Remet les pièces demandées : une sortie de stock par pièce, puis la demande passe à « remise ».
 * Les références sont déduites de la demande. Reprendre après une coupure ne sort donc pas deux fois
 * les mêmes pièces.
 */
export async function issueRequest(request: MaterialRequest, agencyId: string, products: Product[]) {
  const items = remainingToIssue(request);
  for (const item of items) {
    const product = products.find((candidate) => candidate.id === item.productId);
    const left = await submitMovement(
      {
        type: "OUT",
        productId: item.productId,
        productName: product?.name ?? item.productId,
        sku: product?.sku,
        quantity: item.quantity,
        agencyId,
        notes: request.reasonText,
      },
      issueReference(request, item),
    );
    if (left) throw new IssueWaitingError();
  }
  return kernelFetch<MaterialRequest>(one(request.id, "issue"), { method: "POST", body: { items: items.map(({ productId, quantity }) => ({ productId, quantity })) } });
}
