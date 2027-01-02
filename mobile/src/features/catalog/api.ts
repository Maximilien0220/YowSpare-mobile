import { useQuery } from "@tanstack/react-query";
import { useProfile } from "@/features/session/useProfile";
import type { Product } from "@/features/stock/rules";
import { fileUrl, kernelFetch, KernelApiError, query, uploadFile } from "@/kernel/kernelClient";
import { codeFrom } from "./rules";

const enc = encodeURIComponent;
const CATEGORIES = "/api/product-core/classification/categories";

export type Category = { id: string; code?: string; name?: string; description?: string };

/** Le catalogue garde ses catégories. Celles que l'organisation a retirées sont seulement masquées. */
export const useCategories = () => {
  const { organization } = useProfile();
  return useQuery({
    queryKey: ["categories", organization.id],
    queryFn: async () => {
      const [rows, hidden] = await Promise.all([
        kernelFetch<Category[] | null>(`${CATEGORIES}${query({ organizationId: organization.id })}`),
        kernelFetch<{ categoryId?: string }[] | null>("/api/spare/categories/hidden").catch(() => []),
      ]);
      const removed = new Set((hidden ?? []).map((row) => row.categoryId));
      return (rows ?? []).filter((row) => !removed.has(row.id)).sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    },
  });
};

export const saveCategory = (organizationId: string, name: string, description: string, known?: Category) =>
  known
    ? kernelFetch<Category>(`${CATEGORIES}/${enc(known.id)}`, { method: "PUT", body: { name, description } })
    : kernelFetch<Category>(CATEGORIES, { method: "POST", body: { organizationId, code: codeFrom(name), name, description } });

export const hideCategory = (category: Category) =>
  kernelFetch(`/api/spare/categories/${enc(category.id)}/hidden`, { method: "PUT", body: { categoryCode: category.code } });

export type PartInput = {
  name: string;
  sku: string;
  description?: string;
  barcode?: string;
  unit?: string;
  category?: Category;
  min: number | null;
  max: number | null;
  cost: number | null;
  currency: string;
};

export async function createPart(organizationId: string, input: PartInput) {
  const unit = input.unit || "UNIT";
  return kernelFetch<{ productId?: string; id?: string }>("/api/product-core/sellable-products", {
    method: "POST",
    timeoutMs: 30_000,
    body: {
      organizationId,
      sku: input.sku,
      globalCode: input.sku,
      name: input.name,
      familyCode: input.category?.code ?? "SPARE_PART",
      categoryCode: input.category?.code,
      variantLabel: unit,
      variantName: unit,
      uomCode: unit,
      description: input.description,
      shortDescription: input.description,
      barcode: input.barcode,
      minStockLevel: input.min,
      maxStockLevel: input.max,
      unitPrice: Math.max(input.cost ?? 0.01, 0.01),
      cost: input.cost,
      currency: input.currency,
      status: "ACTIVE",
    },
  });
}

/**
 * Le nom et la référence appartiennent au catalogue. Les seuils, le coût et la catégorie, à YowSpare.
 * Un noyau plus ancien ne connaît pas ces réglages : le coût et la catégorie passent alors par le
 * catalogue, et les seuils ne peuvent pas changer. Renvoie faux dans ce cas, si l'on voulait les changer.
 */
export async function updatePart(product: Product, input: PartInput): Promise<boolean> {
  await kernelFetch(`/api/product-core/products/${enc(product.id)}`, {
    method: "PUT",
    body: { name: input.name, globalCode: input.sku, shortDescription: input.description ?? "" },
  });
  const path = `/api/spare/items/${enc(product.id)}/settings`;
  const absent = (error: unknown) => error instanceof KernelApiError && (error.status === 404 || error.isMissingRoute);
  // Une pièce sans réglages répond aussi « introuvable » : seule l'écriture dit si l'adresse existe.
  const current = await kernelFetch<{ salePrice?: number | null; currency?: string | null } | null>(path).catch((error: unknown) => {
    if (absent(error)) return null;
    throw error;
  });
  try {
    await kernelFetch(path, {
      method: "PUT",
      body: {
        categoryId: input.category?.id ?? null,
        minStockLevel: input.min,
        maxStockLevel: input.max,
        standardCost: input.cost,
        salePrice: current?.salePrice ?? null,
        currency: input.currency || current?.currency || null,
      },
    });
    return true;
  } catch (error) {
    if (!absent(error)) throw error;
  }
  await kernelFetch(`/api/product-core/sellable-products/${enc(product.id)}`, {
    method: "PUT",
    body: {
      unitPrice: product.salePrice ?? Math.max(input.cost ?? 0.01, 0.01),
      cost: input.cost ?? undefined,
      currency: input.currency,
      categoryCode: input.category?.code ?? product.categoryCode,
    },
  });
  return input.min === (product.minStockLevel ?? null) && input.max === (product.maxStockLevel ?? null);
}

/** Une pièce n'est jamais effacée : elle est suspendue, et son historique reste. */
export const withdrawPart = (id: string) => kernelFetch(`/api/product-core/products/${enc(id)}/suspend`, { method: "POST" });

type Media = { mediaType?: string; uri?: string; sortOrder?: number };
const mediaPath = (id: string) => `/api/product-core/products/${enc(id)}/media`;

export const usePhoto = (product?: Product) =>
  useQuery({
    queryKey: ["photo", product?.id],
    enabled: product !== undefined,
    queryFn: async () => {
      const rows =
        (await kernelFetch<Media[] | null>(mediaPath(product!.id)).catch((error: unknown) => {
          if (error instanceof KernelApiError && (error.status === 403 || error.status === 404)) return [];
          throw error;
        })) ?? [];
      const last = [...rows].reverse().find((row) => row.uri && (!row.mediaType || row.mediaType.toUpperCase().startsWith("IMAGE")));
      return last?.uri ? fileUrl(last.uri) : (product!.imageUrl ?? null);
    },
  });

export async function addPhoto(productId: string, localUri: string) {
  const stored = await uploadFile(localUri, `piece-${productId.slice(0, 8)}.jpg`, "image/jpeg");
  await kernelFetch(mediaPath(productId), {
    method: "POST",
    body: { mediaType: "IMAGE", uri: `/api/files/${enc(stored.id)}`, sortOrder: Math.floor(Date.now() / 1000) % 1_000_000 },
  });
}

/** Place une pièce dans l'entrepôt. La quantité accompagne l'emplacement, comme sur le site. */
export const placePart = (agencyId: string, productId: string, binCode: string, quantity: number) =>
  kernelFetch(`/api/spare/warehouses/${enc(agencyId)}/product-locations/${enc(productId)}`, {
    method: "PUT",
    body: { binCode, quantity, note: "YowSpare mobile" },
  });

const layoutPath = (agencyId: string) => `/api/spare/warehouses/${enc(agencyId)}/layout`;

export const useRacks = () => {
  const { organization, agencyId } = useProfile();
  return useQuery({
    queryKey: ["racks", organization.id, agencyId],
    queryFn: async () => {
      const found = await kernelFetch<{ layout?: { rackCategories?: Record<string, string> } } | null>(layoutPath(agencyId)).catch((error: unknown) => {
        if (error instanceof KernelApiError && error.status === 404) return null;
        throw error;
      });
      return found?.layout?.rackCategories ?? {};
    },
  });
};

export const saveRacks = (agencyId: string, rackCategories: Record<string, string>) =>
  kernelFetch(layoutPath(agencyId), {
    method: "PUT",
    body: { agencyId, type: "WAREHOUSE_3D", width: 10, height: 6, layout: { rackCategories } },
  });
