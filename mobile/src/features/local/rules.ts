export type PartLine = { productId: string; name: string; sku?: string; quantity: number; unitPrice?: number };

export type QuotationStatus = "DRAFT" | "SENT" | "ACCEPTED" | "REFUSED";
export type Quotation = {
  id: string;
  number: string;
  supplierId?: string;
  supplierName: string;
  status: QuotationStatus;
  payment: string;
  discountPct: number;
  vat: boolean;
  withholding: boolean;
  issuedOn: string;
  validUntil?: string;
  note?: string;
  lines: PartLine[];
  createdAt: string;
  updatedAt: string;
};

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type WorkOrder = {
  id: string;
  title: string;
  department: string;
  agencyId: string;
  priority: Priority;
  status: "OPEN" | "DONE";
  startsOn?: string;
  endsOn?: string;
  note?: string;
  lines: PartLine[];
  createdAt: string;
  updatedAt: string;
};

export type Incident = {
  id: string;
  title: string;
  description: string;
  type: "STOCKOUT" | "SUBSTITUTION" | "SUPPLIER_DELAY" | "QUALITY" | "OTHER";
  severity: Priority;
  status: "OPEN" | "RESOLVED";
  createdAt: string;
  updatedAt: string;
};

export type SupplierContact = { phone?: string; email?: string; address?: string };

/** Mêmes taux que le site : TVA 19,25 %, précomptes AIR 5,5 % et IR 1,5 %. */
const VAT = 0.1925;
const AIR = 0.055;
const IR = 0.015;

export const totalsOf = (quotation: Pick<Quotation, "lines" | "discountPct" | "vat" | "withholding">) => {
  const gross = quotation.lines.reduce((sum, line) => sum + line.quantity * (line.unitPrice ?? 0), 0);
  const discount = gross * (Math.min(100, Math.max(0, quotation.discountPct)) / 100);
  const base = gross - discount;
  const vat = quotation.vat ? base * VAT : 0;
  const withholding = quotation.withholding ? base * (AIR + IR) : 0;
  return { gross, discount, vat, total: base + vat, withholding, net: base + vat - withholding };
};

/** Deux lignes de la même pièce n'en font qu'une : la référence d'envoi est propre à chaque pièce. */
export const mergeLines = (lines: PartLine[]) => {
  const merged = new Map<string, PartLine>();
  lines.forEach((line) => {
    const known = merged.get(line.productId);
    merged.set(line.productId, known ? { ...known, quantity: known.quantity + line.quantity } : line);
  });
  return [...merged.values()];
};

const tail = (id: string) => id.replace(/[^a-z0-9]/gi, "").slice(-12);
export const workOrderReference = (orderId: string, productId: string) => `YSO-${tail(orderId)}-${tail(productId)}`.toUpperCase();

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10).padEnd(8, "0")}`;
