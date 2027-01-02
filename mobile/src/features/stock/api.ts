import { useQuery } from "@tanstack/react-query";
import { kernelFetch, KernelApiError, fileUrl, query } from "@/kernel/kernelClient";
import { useProfile } from "@/features/session/useProfile";
import type { Product, ProductLocation, StockLevel } from "./rules";
import { mapConcurrent } from "./concurrency";

type SellableProduct = {
  productId: string;
  globalCode?: string;
  name?: string;
  shortDescription?: string;
  barcode?: string;
  categoryCode?: string;
  currency?: string;
  cost?: number;
  unitPrice?: number;
  minStockLevel?: number | null;
  maxStockLevel?: number | null;
  imageUri?: string;
  uomCode?: string;
  lifecycleStatus?: string;
};

type Category = { id: string; code?: string; name?: string };

/** Réglages propres à YowSpare, qui priment sur ceux du catalogue. */
type SpareSettings = {
  productId?: string;
  minStockLevel?: number | null;
  maxStockLevel?: number | null;
  standardCost?: number | null;
  currency?: string | null;
  categoryId?: string | null;
};

const WITHDRAWN = new Set(["SUSPENDED", "RETIRED"]);

const absentIsEmpty = <T>(request: Promise<T[] | null>) =>
  request.then((rows) => rows ?? []).catch((error: unknown) => {
    if (error instanceof KernelApiError && (error.status === 404 || error.status === 403 || error.isMissingRoute)) return [] as T[];
    throw error;
  });

export const loadProducts = async (organizationId: string): Promise<Product[]> => {
  const search = query({ organizationId });
  const [rows, categories, settings] = await Promise.all([
    kernelFetch<SellableProduct[] | null>(`/api/product-core/sellable-products${search}`, { timeoutMs: 30_000 }),
    absentIsEmpty(kernelFetch<Category[] | null>(`/api/product-core/classification/categories${search}`)),
    absentIsEmpty(kernelFetch<SpareSettings[] | null>("/api/spare/items/settings")),
  ]);
  const categoryByCode = new Map(categories.map((category) => [category.code, category.name]));
  const categoryById = new Map(categories.map((category) => [category.id, category.name]));
  const settingsById = new Map(settings.map((setting) => [setting.productId, setting]));

  return (rows ?? [])
    .filter((row) => !WITHDRAWN.has((row.lifecycleStatus ?? "").toUpperCase()))
    .map((row) => {
      const own = settingsById.get(row.productId);
      return {
        id: row.productId,
        sku: row.globalCode,
        name: row.name,
        description: row.shortDescription,
        barcode: row.barcode,
        categoryId: own?.categoryId ?? categories.find((category) => category.code && category.code === row.categoryCode)?.id,
        categoryName: (own?.categoryId && categoryById.get(own.categoryId)) || categoryByCode.get(row.categoryCode),
        unit: row.uomCode,
        currency: own?.currency ?? row.currency,
        salePrice: row.unitPrice,
        categoryCode: row.categoryCode,
        defaultCostPrice: own?.standardCost ?? row.cost ?? row.unitPrice,
        // Dès qu'un réglage YowSpare existe, ses seuils font foi, même vides.
        minStockLevel: own ? own.minStockLevel : row.minStockLevel,
        maxStockLevel: own ? own.maxStockLevel : row.maxStockLevel,
        imageUrl: row.imageUri ? fileUrl(row.imageUri) : undefined,
      };
    });
};

type Balance = { onHandQuantity?: number; reservedQuantity?: number; availableQuantity?: number };

const loadBalance = (organizationId: string, agencyId: string, productId: string) =>
  kernelFetch<Balance>(`/api/inventory/movements/balance${query({ organizationId, agencyId, productId })}`);

type InventoryView = { productPositions?: { productId: string; onHandQuantity?: number }[] };

/** L'état d'agence tient en un appel. À défaut, on lit le solde de chaque pièce, comme la version web. */
export const loadLevels = async (organizationId: string, agencyId: string, products: Product[]): Promise<StockLevel[]> => {
  const path = `/api/organizations/${encodeURIComponent(organizationId)}/agencies/${encodeURIComponent(agencyId)}/generalized-inventory`;
  try {
    const view = await kernelFetch<InventoryView>(path, { timeoutMs: 30_000 });
    if (view?.productPositions) {
      return view.productPositions.map((row) => ({ productId: row.productId, quantity: row.onHandQuantity }));
    }
  } catch (error) {
    if (!(error instanceof KernelApiError) || (error.status !== 403 && error.status !== 404)) throw error;
  }
  return mapConcurrent(products, 5, async (product) => ({
    productId: product.id,
    quantity: (await loadBalance(organizationId, agencyId, product.id)).onHandQuantity,
  }));
};

export type Movement = {
  id: string;
  movementType?: string;
  quantity?: number;
  referenceNumber?: string;
  occurredAt?: string;
};

export const useProducts = () => {
  const { organization } = useProfile();
  return useQuery({ queryKey: ["products", organization.id], queryFn: () => loadProducts(organization.id) });
};

export const useLevels = () => {
  const { organization, agencyId } = useProfile();
  const products = useProducts().data;
  return useQuery({
    queryKey: ["levels", organization.id, agencyId],
    queryFn: () => loadLevels(organization.id, agencyId, products ?? []),
    enabled: products !== undefined,
  });
};

export const useLocations = () => {
  const { organization, agencyId } = useProfile();
  return useQuery({
    queryKey: ["locations", organization.id, agencyId],
    queryFn: async () =>
      (await kernelFetch<ProductLocation[] | null>(`/api/spare/warehouses/${encodeURIComponent(agencyId)}/product-locations`)) ?? [],
  });
};

/** Solde lu à l'instant sur le serveur, sans passer par le dernier relevé. */
export const readOnHand = async (organizationId: string, agencyId: string, productId: string) =>
  Number((await loadBalance(organizationId, agencyId, productId)).onHandQuantity ?? 0);

export const useBalance = (productId: string) => {
  const { organization, agencyId } = useProfile();
  return useQuery({
    queryKey: ["balance", organization.id, agencyId, productId],
    queryFn: () => loadBalance(organization.id, agencyId, productId),
  });
};

export const useMovements = (productId: string) => {
  const { organization, agencyId } = useProfile();
  return useQuery({
    queryKey: ["movements", organization.id, agencyId, productId],
    queryFn: async () => {
      const search = query({ organizationId: organization.id, agencyId, productId });
      const rows = (await kernelFetch<Movement[] | null>(`/api/inventory/movements${search}`)) ?? [];
      return [...rows].sort((a, b) => (b.occurredAt ?? "").localeCompare(a.occurredAt ?? ""));
    },
  });
};
