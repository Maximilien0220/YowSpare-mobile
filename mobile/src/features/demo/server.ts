import { KERNEL_URL } from "@/config";
import type { Transport } from "@/kernel/kernelClient";
import type { Profile } from "@/features/session/store";

/**
 * Jeu d'exemple qui répond aux mêmes adresses que le noyau, sans réseau. Il sert à découvrir
 * l'application sans compte. Les écrans l'annoncent en permanence et rien n'est conservé.
 */
const ORG = "0d3a5c1e-0000-4000-8000-000000000001";
const DOUALA = "0d3a5c1e-0000-4000-8000-0000000000a1";
const EDEA = "0d3a5c1e-0000-4000-8000-0000000000a2";

export const demoProfile: Profile = {
  user: { id: "demo", firstName: "Visiteur" },
  organization: { id: ORG, name: "Atelier d'exemple" },
  agencies: [
    { id: DOUALA, name: "Magasin de Douala", headquarter: true },
    { id: EDEA, name: "Dépôt d'Édéa" },
  ],
  agencyId: DOUALA,
  permissions: [],
};

type Row = [sku: string, name: string, category: string, min: number, max: number, douala: number, edea: number, bin: string, cost: number, unit: string];

const ROWS: Row[] = [
  ["RLT-6205-2RS", "Roulement à billes 6205 étanche", "TRANSMISSION", 10, 60, 42, 8, "A-01-3", 4200, "pcs"],
  ["RLT-22212-E", "Roulement à rouleaux 22212", "TRANSMISSION", 4, 12, 3, 0, "A-01-4", 58000, "pcs"],
  ["CRR-B54", "Courroie trapézoïdale B54", "TRANSMISSION", 8, 30, 8, 14, "A-02-1", 6500, "pcs"],
  ["CHN-16B1", "Chaîne à rouleaux 16B-1", "TRANSMISSION", 5, 25, 17, 5, "A-02-3", 9800, "m"],
  ["FLT-HYD-10", "Filtre hydraulique 10 microns", "HYDRAULIQUE", 6, 24, 0, 2, "B-01-2", 21500, "pcs"],
  ["JNT-OR-50", "Joint torique nitrile 50 x 3", "HYDRAULIQUE", 50, 300, 184, 60, "B-01-5", 350, "pcs"],
  ["FLX-R2-12", "Flexible haute pression 1/2", "HYDRAULIQUE", 6, 20, 11, 4, "B-02-1", 17400, "m"],
  ["GRN-MEC-35", "Garniture mécanique 35 mm", "POMPES", 2, 8, 2, 1, "B-03-2", 74000, "pcs"],
  ["TRB-CP-150", "Turbine de pompe 150 mm", "POMPES", 1, 4, 3, 0, "B-03-4", 132000, "pcs"],
  ["CTC-3P-25", "Contacteur tripolaire 25 A", "ELECTRICITE", 5, 20, 13, 6, "C-01-1", 15800, "pcs"],
  ["DJT-3P-16", "Disjoncteur tripolaire 16 A", "ELECTRICITE", 5, 20, 9, 3, "C-01-2", 12900, "pcs"],
  ["CPT-IND-M18", "Capteur inductif M18", "ELECTRICITE", 4, 15, 4, 2, "C-02-3", 26400, "pcs"],
  ["GRS-EP2-400", "Graisse EP2, cartouche 400 g", "CONSOMMABLES", 20, 100, 63, 25, "D-01-1", 3900, "pcs"],
  ["BLN-M12-60", "Boulon M12 x 60 classe 8.8", "CONSOMMABLES", 100, 800, 412, 150, "D-02-2", 280, "pcs"],
];

const CATEGORIES: [string, string][] = [
  ["TRANSMISSION", "Transmission"],
  ["HYDRAULIQUE", "Hydraulique"],
  ["POMPES", "Pompes"],
  ["ELECTRICITE", "Électricité"],
  ["CONSOMMABLES", "Consommables"],
];

const productId = (index: number) => `0d3a5c1e-0000-4000-8000-0000000001${String(index).padStart(2, "0")}`;
const idOf = (sku: string) => productId(ROWS.findIndex((row) => row[0] === sku));
const daysAgo = (days: number, hour = 9) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 24, 0, 0);
  return date.toISOString();
};

type DemoMovement = {
  id: string;
  agencyId: string;
  productId: string;
  movementType: string;
  quantity: number;
  referenceNumber: string;
  occurredAt: string;
  validated: boolean;
};
type Json = Record<string, unknown>;

const createState = () => {
  const stock = new Map<string, number>();
  ROWS.forEach((row, index) => {
    stock.set(`${DOUALA}:${productId(index)}`, row[5]);
    stock.set(`${EDEA}:${productId(index)}`, row[6]);
  });
  const line = (id: string, sku: string, qty: number) => {
    const row = ROWS.find((candidate) => candidate[0] === sku)!;
    return { id, productId: idOf(sku), productName: row[1], sku, qty, unitPrice: row[8] };
  };
  const movements: DemoMovement[] = ROWS.flatMap((row, index) => {
    const base = { agencyId: DOUALA, productId: productId(index), validated: true };
    const out = Math.max(1, Math.round(row[3] / 4));
    return [
      { ...base, id: `m-${index}-1`, movementType: "INBOUND", quantity: row[3] * 2, referenceNumber: `REC-${210 + index}`, occurredAt: daysAgo(24 + index, 10) },
      { ...base, id: `m-${index}-2`, movementType: "OUTBOUND", quantity: out, referenceNumber: `BT-${1840 + index}`, occurredAt: daysAgo(9, 8) },
      { ...base, id: `m-${index}-3`, movementType: "OUTBOUND", quantity: out, referenceNumber: `BT-${1866 + index}`, occurredAt: daysAgo(2, 15) },
    ];
  });
  return {
    stock,
    movements,
    requests: [
      {
        id: "7c1f0a52-demande-1", agencyId: DOUALA, departmentId: "dep-1", status: "PENDING", updatedAt: daysAgo(0, 7),
        reasonText: "Remplacement préventif sur le convoyeur 2",
        items: [{ productId: idOf("RLT-6205-2RS"), quantityRequested: 4 }, { productId: idOf("CRR-B54"), quantityRequested: 2 }],
      },
      {
        id: "91be44d0-demande-2", agencyId: DOUALA, departmentId: "dep-2", status: "APPROVED", updatedAt: daysAgo(1, 14),
        reasonText: "Fuite sur la pompe d'exhaure",
        items: [{ productId: idOf("GRN-MEC-35"), quantityRequested: 1 }, { productId: idOf("JNT-OR-50"), quantityRequested: 6 }],
      },
      {
        id: "b20c97aa-demande-3", agencyId: DOUALA, departmentId: "dep-1", status: "ISSUED", updatedAt: daysAgo(4, 11),
        reasonText: "Graissage mensuel de la ligne 1",
        items: [{ productId: idOf("GRS-EP2-400"), quantityRequested: 5, quantityIssued: 5 }],
      },
    ] as Json[],
    orders: [
      { id: "po-118", poNumber: "BC-2026-118", supplierName: "Fournitures du Wouri", status: "CONFIRMED", expectedAt: daysAgo(-3), notes: "", lines: [line("l-1", "FLT-HYD-10", 18), line("l-2", "FLX-R2-12", 6)] },
      { id: "po-121", poNumber: "BC-2026-121", supplierName: "Roulements de la Sanaga", status: "PARTIAL", expectedAt: daysAgo(-6), notes: "", lines: [line("l-3", "RLT-22212-E", 8)] },
      { id: "po-124", poNumber: "BC-2026-124", supplierName: "Fournitures du Wouri", status: "DRAFT", expectedAt: daysAgo(-14), notes: "", lines: [line("l-4", "CPT-IND-M18", 10)] },
      { id: "po-109", poNumber: "BC-2026-109", supplierName: "Électro Littoral", status: "RECEIVED", expectedAt: daysAgo(12), notes: "", lines: [line("l-5", "CTC-3P-25", 10)] },
    ] as Json[],
    receipts: [
      { id: "rc-1", receiptNumber: "REC-2026-077", poId: "po-121", status: "PARTIAL", stockPosted: true, receivedAt: daysAgo(3), lines: [{ poLineId: "l-3", orderedQty: 8, receivedQty: 3 }] },
      { id: "rc-0", receiptNumber: "REC-2026-071", poId: "po-109", status: "COMPLETE", stockPosted: true, receivedAt: daysAgo(12), lines: [{ poLineId: "l-5", orderedQty: 10, receivedQty: 10 }] },
    ] as Json[],
  };
};

let state = createState();
let counter = 0;

export const resetDemo = () => {
  state = createState();
};

const ok = (data: unknown) => ({ status: 200, payload: { success: true, data } });
const refuse = (status: number, message: string) => ({ status, payload: { success: false, data: null, message } });

const answer = (method: string, path: string, search: URLSearchParams, body: Json) => {
  const agency = search.get("agencyId") ?? "";
  const product = search.get("productId") ?? "";
  let match: RegExpMatchArray | null;

  if (path === "/api/product-core/sellable-products") {
    return ok(
      ROWS.map(([globalCode, name, categoryCode, minStockLevel, maxStockLevel, , , , cost, uomCode], index) => ({
        productId: productId(index), globalCode, name, categoryCode, minStockLevel, maxStockLevel, cost, uomCode, currency: "XAF", lifecycleStatus: "ACTIVE",
      })),
    );
  }
  if (path === "/api/product-core/classification/categories") return ok(CATEGORIES.map(([code, name]) => ({ id: code, code, name })));
  if ((match = path.match(/agencies\/([^/]+)\/generalized-inventory$/))) {
    const id = match[1]!;
    return ok({ productPositions: ROWS.map((_, index) => ({ productId: productId(index), onHandQuantity: state.stock.get(`${id}:${productId(index)}`) ?? 0 })) });
  }
  if ((match = path.match(/warehouses\/([^/]+)\/product-locations$/))) {
    return ok(match[1] === DOUALA ? ROWS.map((row, index) => ({ productId: productId(index), locationLabel: row[7] })) : []);
  }
  if (path === "/api/inventory/movements/balance") {
    const onHandQuantity = state.stock.get(`${agency}:${product}`) ?? 0;
    return ok({ onHandQuantity, reservedQuantity: 0, availableQuantity: onHandQuantity });
  }
  if (path === "/api/inventory/movements" && method === "GET") {
    return ok(state.movements.filter((movement) => movement.agencyId === agency && movement.productId === product));
  }
  if (path === "/api/inventory/movements") {
    counter += 1;
    const movement = { ...body, id: `demo-${counter}`, occurredAt: new Date().toISOString(), validated: false } as unknown as DemoMovement;
    state.movements.push(movement);
    return ok(movement);
  }
  if ((match = path.match(/movements\/([^/]+)\/validate$/))) {
    const movement = state.movements.find((candidate) => candidate.id === match![1]);
    if (!movement) return refuse(404, "Mouvement introuvable.");
    if (movement.validated) return refuse(409, "Mouvement déjà validé.");
    const key = `${movement.agencyId}:${movement.productId}`;
    const next = (state.stock.get(key) ?? 0) + (movement.movementType === "INBOUND" ? movement.quantity : -movement.quantity);
    if (next < 0) return refuse(422, "Stock insuffisant.");
    movement.validated = true;
    state.stock.set(key, next);
    return ok(movement);
  }
  if (path === "/api/spare/departments") return ok([{ id: "dep-1", name: "Maintenance mécanique" }, { id: "dep-2", name: "Production" }, { id: "dep-3", name: "Électricité" }]);
  if (path === "/api/spare/material-requests" && method === "GET") return ok(state.requests.filter((request) => !agency || request.agencyId === agency));
  if (path === "/api/spare/material-requests") {
    counter += 1;
    const items = (body.items as { productId: string; quantity: number }[]).map((item) => ({ productId: item.productId, quantityRequested: item.quantity }));
    const request = { ...body, items, id: `${Date.now().toString(16).slice(-8)}-demande`, agencyId: DOUALA, status: "PENDING", updatedAt: new Date().toISOString() };
    state.requests.unshift(request);
    return ok(request);
  }
  if ((match = path.match(/material-requests\/([^/]+)\/(approve|reject|issue)$/))) {
    const request = state.requests.find((candidate) => candidate.id === match![1]);
    if (!request) return refuse(404, "Demande introuvable.");
    request.status = { approve: "APPROVED", reject: "REJECTED", issue: "ISSUED" }[match[2]!];
    request.updatedAt = new Date().toISOString();
    if (match[2] === "issue") {
      request.items = (request.items as Json[]).map((item) => ({ ...item, quantityIssued: item.quantityRequested }));
    }
    return ok(request);
  }
  if ((match = path.match(/material-requests\/([^/]+)\/return$/))) {
    const request = state.requests.find((candidate) => candidate.id === match![1]);
    if (!request) return refuse(404, "Demande introuvable.");
    const returned = new Map((body.items as { productId: string; quantity: number }[]).map((item) => [item.productId, item.quantity]));
    const items = (request.items as Json[]).map((item) => ({
      ...item, quantityReturned: Number(item.quantityReturned ?? 0) + (returned.get(item.productId as string) ?? 0),
    }) as Json);
    request.items = items;
    if (items.every((item) => Number(item.quantityReturned) >= Number(item.quantityIssued ?? 0))) request.status = "RETURNED";
    request.updatedAt = new Date().toISOString();
    return ok(request);
  }
  if (path === "/api/spare/purchase-orders") return ok(state.orders);
  if ((match = path.match(/purchase-orders\/([^/]+)\/status$/))) {
    const order = state.orders.find((candidate) => candidate.id === match![1]);
    if (order) order.status = body.status;
    return ok(order);
  }
  if (path === "/api/spare/receipts" && method === "GET") return ok(state.receipts);
  if (path === "/api/spare/receipts") {
    counter += 1;
    const receipt = { ...body, id: `rc-demo-${counter}`, receiptNumber: `REC-2026-0${80 + counter}`, status: "PARTIAL", stockPosted: false, receivedAt: new Date().toISOString() };
    state.receipts.unshift(receipt);
    return ok(receipt);
  }
  if ((match = path.match(/receipts\/([^/]+)\/post-to-stock$/))) {
    const receipt = state.receipts.find((candidate) => candidate.id === match![1]);
    if (!receipt) return refuse(404, "Bordereau introuvable.");
    (receipt.lines as { productId: string; receivedQty: number }[]).forEach((line) => {
      const key = `${receipt.agencyId as string}:${line.productId}`;
      state.stock.set(key, (state.stock.get(key) ?? 0) + line.receivedQty);
    });
    receipt.stockPosted = true;
    return ok(receipt);
  }
  if (path === "/api/suppliers") {
    return ok([
      { id: "s-1", displayName: "Fournitures du Wouri", code: "WOURI", active: true },
      { id: "s-2", displayName: "Roulements de la Sanaga", code: "SANAGA", active: true },
      { id: "s-3", displayName: "Électro Littoral", code: "LITTORAL", active: true },
    ]);
  }
  return refuse(404, "Indisponible dans le jeu d'exemple.");
};

export const demoTransport: Transport = async (url, init) => {
  const [address = "", search = ""] = url.split("?");
  const path = address.replace(KERNEL_URL, "");
  const body = init.body ? (JSON.parse(init.body) as Json) : {};
  // Copie : les écrans ne doivent pas partager d'objets avec l'état du jeu d'exemple.
  return JSON.parse(JSON.stringify(answer(init.method, path, new URLSearchParams(search), body))) as { status: number; payload: unknown };
};
