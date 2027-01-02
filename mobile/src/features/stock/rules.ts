export type Product = {
  id: string;
  sku?: string;
  name?: string;
  description?: string;
  barcode?: string;
  categoryId?: string;
  categoryName?: string;
  unit?: string;
  currency?: string;
  defaultCostPrice?: number;
  salePrice?: number;
  categoryCode?: string;
  minStockLevel?: number | null;
  maxStockLevel?: number | null;
  imageUrl?: string;
};

export type StockLevel = { productId?: string; quantity?: number };

export type ProductLocation = { productId?: string; binCode?: string; locationLabel?: string };

export type StockState = "out" | "low" | "ok" | "unknown";

export type StockLine = {
  product: Product;
  /** null tant que le niveau de stock n'a pas été reçu du serveur. */
  quantity: number | null;
  bin?: string;
  state: StockState;
};

/** Même règle que la version web : une pièce est basse dès que son stock atteint le seuil minimal. */
export const stockState = (quantity: number | null, min?: number | null): StockState => {
  if (quantity === null) return "unknown";
  if (quantity <= 0) return "out";
  return typeof min === "number" && quantity <= min ? "low" : "ok";
};

export const buildStockLines = (
  products: Product[],
  levels: StockLevel[] | undefined,
  locations: ProductLocation[] | undefined,
): StockLine[] => {
  const quantities = new Map<string, number>();
  levels?.forEach((level) => {
    if (level.productId) {
      quantities.set(level.productId, (quantities.get(level.productId) ?? 0) + Number(level.quantity ?? 0));
    }
  });
  const bins = new Map<string, string>();
  locations?.forEach((location) => {
    const bin = location.binCode || location.locationLabel;
    if (location.productId && bin) bins.set(location.productId, bin);
  });
  return products
    .map((product) => {
      const quantity = levels ? (quantities.get(product.id) ?? 0) : null;
      return { product, quantity, bin: bins.get(product.id), state: stockState(quantity, product.minStockLevel) };
    })
    .sort((a, b) => (a.product.name ?? "").localeCompare(b.product.name ?? ""));
};

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Tous les mots saisis doivent être présents, sans tenir compte des accents ni de l'ordre. */
export const searchLines = (lines: StockLine[], text: string) => {
  const words = normalize(text).split(/\s+/).filter(Boolean);
  if (!words.length) return lines;
  return lines.filter(({ product, bin }) => {
    const haystack = normalize(
      [product.sku, product.name, product.description, product.categoryName, product.barcode, bin].filter(Boolean).join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
};

/** Recherche exacte d'un code lu par l'appareil photo : code-barres d'abord, référence ensuite. */
export const findByCode = (products: Product[], scanned: string) => {
  const code = scanned.trim().toLowerCase();
  if (!code) return undefined;
  const same = (value?: string) => value?.trim().toLowerCase() === code;
  return products.find((product) => same(product.barcode)) ?? products.find((product) => same(product.sku)) ?? products.find((product) => same(product.id));
};

export type ParsedQuantity = { ok: true; value: number } | { ok: false; reason: "invalid" | "stock" };

export const parseQuantity = (text: string, available?: number | null): ParsedQuantity => {
  const value = Number(text.trim().replace(",", "."));
  if (!text.trim() || !Number.isFinite(value) || value <= 0) return { ok: false, reason: "invalid" };
  if (typeof available === "number" && value > available) return { ok: false, reason: "stock" };
  return { ok: true, value };
};
