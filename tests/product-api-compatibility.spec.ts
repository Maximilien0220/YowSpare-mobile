import { expect, test } from "@playwright/test";
import { proxyStockRequest } from "../src/lib/server/kernelStockProxy";

test.describe("Product API compatibility", () => {
  test.describe.configure({ mode: "serial" });
  const originalFetch = globalThis.fetch;
  test.afterEach(() => { globalThis.fetch = originalFetch; });
  test.beforeEach(() => {
    process.env.KERNEL_CORE_DEST = "http://127.0.0.1:8082";
    process.env.KERNEL_CORE_CLIENT_ID = "test-client";
    process.env.KERNEL_CORE_API_KEY = "test-key";
  });
  const request = () => new Request("http://localhost/api/stock/products", {
    headers: { "X-Organization-Id": "organization" },
  });
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
    status, headers: { "Content-Type": "application/json" },
  });

  test("loads the new catalog and maps product identifiers, units, prices and category", async () => {
    const paths: string[] = [];
    globalThis.fetch = async (input) => {
      const url = new URL(String(input));
      paths.push(url.pathname);
      if (url.pathname === "/api/products" || url.pathname === "/api/product-categories") {
        return json({ message: "No static resource api/products" }, 404);
      }
      if (url.pathname === "/api/product-core/classification/categories") {
        return json({ data: [{ id: "category", code: "PARTS", name: "Parts" }] });
      }
      if (url.pathname === "/api/product-core/sellable-products") {
        expect(url.searchParams.get("organizationId")).toBe("organization");
        return json({ data: [{ productId: "product", globalCode: "PART-1", name: "Bearing",
          categoryCode: "PARTS", uomCode: "UNIT", unitPrice: 25, cost: 10,
          shortDescription: "Spare bearing", lifecycleStatus: "ACTIVE" }] });
      }
      throw new Error(`Unexpected API: ${url.pathname}`);
    };
    const response = await proxyStockRequest(request(), ["products"]);
    expect(response!.status).toBe(200);
    expect(await response!.json()).toEqual([expect.objectContaining({
      id: "product", sku: "PART-1", categoryId: "category", unit: "UNIT",
      defaultSalePrice: 25, defaultCostPrice: 10, description: "Spare bearing", status: "ACTIVE",
    })]);
    expect(paths).toContain("/api/product-core/sellable-products");
  });

  test("preserves permission errors without trying another product route", async () => {
    const paths: string[] = [];
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      paths.push(path);
      return path === "/api/products" ? json({ message: "Forbidden" }, 403) : json({ data: [] });
    };
    const response = await proxyStockRequest(request(), ["products"]);
    expect(response!.status).toBe(403);
    expect(paths).not.toContain("/api/product-core/sellable-products");
  });

  test("continues to accept the legacy product API", async () => {
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      return json({ data: path === "/api/products"
        ? [{ id: "old-product", sku: "OLD", variantLabel: "UNIT", unitPrice: 5 }]
        : [] });
    };
    const response = await proxyStockRequest(request(), ["products"]);
    expect(await response!.json()).toEqual([expect.objectContaining({ id: "old-product", sku: "OLD" })]);
  });
});

test.describe("Updated product API writes", () => {
  const originalFetch = globalThis.fetch;
  test.afterEach(() => { globalThis.fetch = originalFetch; });
  const incoming = (method: string, body?: unknown) => new Request("http://localhost/api/stock/products", {
    method, headers: { "X-Organization-Id": "organization", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
    status, headers: { "Content-Type": "application/json" },
  });
  const setup = () => {
    process.env.KERNEL_CORE_DEST = "http://127.0.0.1:8082";
    process.env.KERNEL_CORE_CLIENT_ID = "test-client";
    process.env.KERNEL_CORE_API_KEY = "test-key";
  };
  const missing = () => json({ message: "No static resource api/products" }, 404);

  test("creates through provisioning and reads the ID-only response back into a full product", async () => {
    setup();
    globalThis.fetch = async (input, init) => {
      const path = new URL(String(input)).pathname;
      if (path === "/api/products" || path === "/api/product-categories") return missing();
      if (path.endsWith("/categories")) return json({ data: [] });
      if (path === "/api/product-core/sellable-products") {
        expect(init?.method).toBe("POST");
        expect(JSON.parse(String(init?.body))).toMatchObject({ organizationId: "organization",
          globalCode: "PART-1", name: "Bearing", shortDescription: "Spare", cost: 10, unitPrice: 25 });
        return json({ data: { productId: "new-product" } }, 201);
      }
      expect(path).toBe("/api/product-core/sellable-products/new-product");
      return json({ data: { productId: "new-product", globalCode: "PART-1", name: "Bearing" } });
    };
    const response = await proxyStockRequest(incoming("POST", { sku: "PART-1", name: "Bearing",
      description: "Spare", defaultCostPrice: 10, defaultSalePrice: 25 }), ["products"]);
    expect(response!.status).toBe(201);
    expect(await response!.json()).toMatchObject({ id: "new-product", sku: "PART-1" });
  });

  test("updates the catalog definition and the YowSpare settings, keeping the sale price", async () => {
    setup();
    const calls: string[] = [];
    globalThis.fetch = async (input, init) => {
      const path = new URL(String(input)).pathname;
      const method = init?.method ?? "GET";
      calls.push(`${method} ${path}`);
      if (path === "/api/product-categories" || path === "/api/products/product") return missing();
      if (path === "/api/product-core/classification/categories") {
        return json({ data: [{ id: "cat-filters", code: "FILTERS", name: "Filters" }] });
      }
      if (path === "/api/product-core/products/product") {
        expect(method).toBe("PUT");
        expect(JSON.parse(String(init?.body))).toEqual({ name: "Updated", globalCode: "EDITED",
          shortDescription: "" });
        return json({ data: { id: "product" } });
      }
      if (path === "/api/spare/items/product/settings" && method === "GET") {
        return json({ data: { productId: "product", salePrice: 80, currency: "XAF" } });
      }
      if (path === "/api/spare/items/product/settings" && method === "PUT") {
        expect(JSON.parse(String(init?.body))).toEqual({ categoryId: "cat-filters", minStockLevel: 2,
          maxStockLevel: 9, standardCost: 30, salePrice: 80, currency: "XAF" });
        return json({ data: { productId: "product", categoryId: "cat-filters", minStockLevel: 2,
          maxStockLevel: 9, standardCost: 30, salePrice: 80, currency: "XAF" } });
      }
      expect(path).toBe("/api/product-core/sellable-products/product");
      return json({ data: { productId: "product", globalCode: "EDITED", name: "Updated",
        categoryCode: "OTHER", unitPrice: 50, cost: 20, minStockLevel: 1 } });
    };
    const response = await proxyStockRequest(incoming("PATCH", { sku: "EDITED", name: "Updated",
      categoryId: "cat-filters", minStockLevel: 2, maxStockLevel: 9, defaultCostPrice: 30 }), ["products", "product"]);
    expect(response!.status).toBe(200);
    expect(await response!.json()).toMatchObject({ id: "product", sku: "EDITED", categoryId: "cat-filters",
      categoryName: "Filters", minStockLevel: 2, maxStockLevel: 9, defaultCostPrice: 30, defaultSalePrice: 80 });
    expect(calls).not.toContain("PUT /api/product-core/sellable-products/product");
  });

  test("stops before the YowSpare settings when the catalog refuses the edit", async () => {
    setup();
    const calls: string[] = [];
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      calls.push(path);
      if (path === "/api/product-categories" || path === "/api/products/product") return missing();
      if (path.endsWith("/categories")) return json({ data: [] });
      return json({ message: "Forbidden" }, 403);
    };
    const response = await proxyStockRequest(incoming("PATCH", { sku: "X", name: "Y" }), ["products", "product"]);
    expect(response!.status).toBe(403);
    expect(calls.some((path) => path.startsWith("/api/spare/"))).toBe(false);
  });

  test("withdraws a product through the catalog's suspend action", async () => {
    setup();
    globalThis.fetch = async (input, init) => {
      const path = new URL(String(input)).pathname;
      if (path === "/api/products/product") return missing();
      expect(path).toBe("/api/product-core/products/product/suspend");
      expect(init?.method).toBe("POST");
      return json({ data: { id: "product", lifecycleStatus: "SUSPENDED" } });
    };
    const response = await proxyStockRequest(incoming("DELETE"), ["products", "product"]);
    expect(response!.status).toBe(204);
  });

  test("lists active products with YowSpare settings and without withdrawn articles", async () => {
    setup();
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path === "/api/products" || path === "/api/product-categories") return missing();
      if (path === "/api/product-core/classification/categories") return json({ data: [] });
      if (path === "/api/spare/items/settings") {
        return json({ data: [{ productId: "kept", minStockLevel: 7, salePrice: 99 }] });
      }
      return json({ data: [
        { productId: "kept", globalCode: "A", unitPrice: 10, minStockLevel: 1, lifecycleStatus: "ACTIVE" },
        { productId: "gone", globalCode: "B", unitPrice: 10, lifecycleStatus: "SUSPENDED" },
      ] });
    };
    const response = await proxyStockRequest(new Request("http://localhost/api/stock/products", {
      headers: { "X-Organization-Id": "organization" },
    }), ["products"]);
    const products = await response!.json();
    expect(products).toHaveLength(1);
    expect(products[0]).toMatchObject({ id: "kept", minStockLevel: 7, defaultSalePrice: 99 });
  });

  test("keeps the catalog values when spare-core cannot be reached", async () => {
    setup();
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path.startsWith("/api/spare/")) throw new Error("connection refused");
      if (path === "/api/products" || path === "/api/product-categories") return missing();
      if (path === "/api/product-core/classification/categories") return json({ data: [] });
      return json({ data: [{ productId: "p", globalCode: "A", unitPrice: 10, minStockLevel: 4 }] });
    };
    const response = await proxyStockRequest(new Request("http://localhost/api/stock/products", {
      headers: { "X-Organization-Id": "organization" },
    }), ["products"]);
    expect(response!.status).toBe(200);
    expect(await response!.json()).toEqual([expect.objectContaining({ id: "p", minStockLevel: 4 })]);
  });

  test("hides a category in YowSpare instead of deleting it from the catalog", async () => {
    setup();
    globalThis.fetch = async (input, init) => {
      const path = new URL(String(input)).pathname;
      if (path === "/api/product-categories/cat-1" || path === "/api/product-categories") return missing();
      if (path === "/api/product-core/classification/categories") {
        return json({ data: [{ id: "cat-1", code: "FILTERS", name: "Filters" }] });
      }
      expect(path).toBe("/api/spare/categories/cat-1/hidden");
      expect(init?.method).toBe("PUT");
      expect(JSON.parse(String(init?.body))).toEqual({ categoryCode: "FILTERS" });
      return json({ data: { categoryId: "cat-1", categoryCode: "FILTERS" } });
    };
    const response = await proxyStockRequest(incoming("DELETE"), ["products", "categories", "cat-1"]);
    expect(response!.status).toBe(204);
  });

  test("passes on spare-core's refusal to hide a category still in use", async () => {
    setup();
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path === "/api/product-categories/cat-1" || path === "/api/product-categories") return missing();
      if (path === "/api/product-core/classification/categories") {
        return json({ data: [{ id: "cat-1", code: "FILTERS", name: "Filters" }] });
      }
      return json({ message: "Category FILTERS is still used by products and cannot be hidden.",
        errorCode: "CATEGORY_IN_USE" }, 409);
    };
    const response = await proxyStockRequest(incoming("DELETE"), ["products", "categories", "cat-1"]);
    expect(response!.status).toBe(409);
    expect(await response!.json()).toMatchObject({ errorCode: "CATEGORY_IN_USE" });
  });

  test("leaves hidden categories out of the category list", async () => {
    setup();
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path === "/api/product-categories") return missing();
      if (path === "/api/spare/categories/hidden") return json({ data: [{ categoryId: "cat-hidden" }] });
      return json({ data: [{ id: "cat-hidden", code: "OLD", name: "Old" }, { id: "cat-kept", code: "NEW", name: "New" }] });
    };
    const response = await proxyStockRequest(new Request("http://localhost/api/stock/products/categories", {
      headers: { "X-Organization-Id": "organization" },
    }), ["products", "categories"]);
    expect(await response!.json()).toEqual([expect.objectContaining({ id: "cat-kept" })]);
  });

  test("uses the product media endpoint when the old media route is absent", async () => {
    setup();
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path === "/api/media-assets") return missing();
      expect(path).toBe("/api/product-core/products/product/media");
      return json({ data: [{ id: "media", productId: "product", uri: "/api/files/file", sortOrder: 2 }] });
    };
    const response = await proxyStockRequest(new Request("http://localhost/api/stock/media-assets?targetType=PRODUCT&targetId=product", {
      headers: { "X-Organization-Id": "organization" },
    }), ["media-assets"]);
    expect(await response!.json()).toEqual([expect.objectContaining({ targetId: "product", fileId: "file",
      position: 2, imageUrl: "/api/tiers/files/file" })]);
  });
});
