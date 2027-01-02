export type OrderLine = {
  id: string;
  productId?: string;
  productName?: string;
  sku?: string;
  qty?: number;
  orderedQty?: number;
  unitPrice?: number;
};

export type PurchaseOrder = {
  id: string;
  poNumber?: string;
  supplierName?: string;
  supplierAddress?: string;
  agencyId?: string;
  status?: string;
  expectedAt?: string;
  notes?: string;
  totalTtc?: number;
  createdAt?: string;
  updatedAt?: string;
  lines?: OrderLine[];
};

export type ReceiptLine = { poLineId?: string; orderedQty?: number; receivedQty?: number };

export type Receipt = {
  id: string;
  receiptNumber?: string;
  poId?: string;
  status?: string;
  stockPosted?: boolean;
  receivedAt?: string;
  lines?: ReceiptLine[];
};

/** Les commandes que l'on peut réceptionner, comme sur la version web. */
export const RECEIVABLE = ["SENT", "CONFIRMED", "PARTIAL"];

export const orderStatus = (order: PurchaseOrder) => (order.status || "DRAFT").toUpperCase();

export const isReceivable = (order: PurchaseOrder) => RECEIVABLE.includes(orderStatus(order));

export const isToApprove = (order: PurchaseOrder) => orderStatus(order) === "DRAFT";

export const orderedQuantity = (line: OrderLine) => Number(line.qty ?? line.orderedQty ?? 0);

/** Quantité déjà reçue par ligne de commande, bordereaux rejetés exclus. */
export const receivedByLine = (receipts: Receipt[], orderId: string) => {
  const received = new Map<string, number>();
  receipts
    .filter((receipt) => receipt.poId === orderId && receipt.status !== "REJECTED")
    .flatMap((receipt) => receipt.lines ?? [])
    .forEach((line) => {
      if (line.poLineId) received.set(line.poLineId, (received.get(line.poLineId) ?? 0) + Number(line.receivedQty ?? 0));
    });
  return received;
};

export const nextOrderStatus = (
  order: PurchaseOrder,
  alreadyReceived: Map<string, number>,
  now: Map<string, number>,
): "RECEIVED" | "PARTIAL" =>
  (order.lines ?? []).every(
    (line) => (alreadyReceived.get(line.id) ?? 0) + (now.get(line.id) ?? 0) >= orderedQuantity(line),
  )
    ? "RECEIVED"
    : "PARTIAL";

const ORDER = ["DRAFT", "PARTIAL", "CONFIRMED", "SENT", "RECEIVED", "CANCELLED"];

export const sortOrders = (orders: PurchaseOrder[]) => {
  const rank = (order: PurchaseOrder) => {
    const index = ORDER.indexOf(orderStatus(order));
    return index < 0 ? ORDER.length : index;
  };
  return [...orders].sort((a, b) => rank(a) - rank(b) || (b.poNumber ?? "").localeCompare(a.poNumber ?? ""));
};
