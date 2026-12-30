export type RequestItem = {
  productId: string;
  quantityRequested?: number;
  quantityIssued?: number;
  quantityReturned?: number;
  note?: string;
};

export type MaterialRequest = {
  id: string;
  agencyId?: string;
  departmentId?: string;
  status?: string;
  reasonText?: string;
  reasonCode?: string;
  updatedAt?: string;
  items?: RequestItem[];
};

export const requestStatus = (request: MaterialRequest) => (request.status || "PENDING").toUpperCase();

export const remainingToIssue = (request: MaterialRequest) =>
  (request.items ?? [])
    .map((item) => ({
      productId: item.productId,
      alreadyIssued: Number(item.quantityIssued ?? 0),
      quantity: Number(item.quantityRequested ?? 0) - Number(item.quantityIssued ?? 0),
    }))
    .filter((item) => item.quantity > 0);

/** Change avec la quantité déjà remise : une remise ultérieure de la même demande est bien un nouveau mouvement. */
export const issueReference = (request: MaterialRequest, item: { productId: string; alreadyIssued: number }) =>
  `YSR-${request.id.slice(0, 8)}-${item.productId.slice(0, 8)}-${item.alreadyIssued}`.toUpperCase();

const ORDER = ["PENDING", "APPROVED", "ISSUED", "PARTIALLY_ISSUED", "RETURNED", "CLOSED", "REJECTED"];

export const sortRequests = (requests: MaterialRequest[]) => {
  const rank = (request: MaterialRequest) => {
    const index = ORDER.indexOf(requestStatus(request));
    return index < 0 ? ORDER.length : index;
  };
  return [...requests].sort((a, b) => rank(a) - rank(b) || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
};
