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

/** La fin d'un UUID est toujours aléatoire, alors que son début peut être commun à des éléments créés ensemble. */
const shortId = (id: string) => id.replace(/-/g, "").slice(-12);

/** Change avec la quantité déjà remise : une remise ultérieure de la même demande est bien un nouveau mouvement. */
export const issueReference = (request: MaterialRequest, item: { productId: string; alreadyIssued: number }) =>
  `YSR-${shortId(request.id)}-${shortId(item.productId)}-${item.alreadyIssued}`.toUpperCase();

/** Ce qui a été remis et n'est pas encore revenu. Une demande clôturée ou refusée n'accepte plus de retour. */
export const returnable = (request: MaterialRequest) =>
  ["CLOSED", "REJECTED"].includes(requestStatus(request))
    ? []
    : (request.items ?? [])
        .map((item) => ({
          productId: item.productId,
          alreadyReturned: Number(item.quantityReturned ?? 0),
          quantity: Number(item.quantityIssued ?? 0) - Number(item.quantityReturned ?? 0),
        }))
        .filter((item) => item.quantity > 0);

export type ReturnItem = { productId: string; alreadyReturned: number; quantity: number };

/** Change avec la quantité déjà rendue : un second retour de la même pièce est bien un nouveau mouvement. */
export const returnReference = (requestId: string, item: ReturnItem) =>
  `YSB-${shortId(requestId)}-${shortId(item.productId)}-${item.alreadyReturned}`.toUpperCase();

const ORDER = ["PENDING", "APPROVED", "ISSUED", "PARTIALLY_ISSUED", "RETURNED", "CLOSED", "REJECTED"];

export const sortRequests = (requests: MaterialRequest[]) => {
  const rank = (request: MaterialRequest) => {
    const index = ORDER.indexOf(requestStatus(request));
    return index < 0 ? ORDER.length : index;
  };
  return [...requests].sort((a, b) => rank(a) - rank(b) || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
};
