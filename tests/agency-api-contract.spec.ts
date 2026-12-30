import { expect, test } from "@playwright/test";
import { AgenciesService } from "../src/lib";

test.describe("Agency API contract", () => {
  test.describe.configure({ mode: "serial" });
  const originalFetch = globalThis.fetch;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  test.beforeEach(() => {
    Object.defineProperty(globalThis, "window", { configurable: true, value: {
      localStorage: { getItem: (key: string) => key === "yowspare.organizationId" ? "org" : null },
    } });
  });
  test.afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  });

  for (const update of [false, true]) {
    test(`${update ? "update" : "create"} uses the canonical agency endpoint and fields`, async () => {
      globalThis.fetch = async (input, init) => {
        expect(String(input)).toBe(`/api/kernel/api/organizations/org/agencies${update ? "/agency" : ""}`);
        expect(init?.method).toBe(update ? "PATCH" : "POST");
        const body = JSON.parse(String(init?.body));
        expect(body).toMatchObject({ code: "HQ", name: "Headquarters", location: "Douala",
          agencyType: "BRANCH", isHeadquarter: true, country: "CM" });
        expect(body).not.toHaveProperty("address");
        expect(body).not.toHaveProperty("headquarter");
        return new Response(JSON.stringify({ data: { id: "agency", ...body } }), {
          status: update ? 200 : 201, headers: { "Content-Type": "application/json" },
        });
      };
      const body = { code: "HQ", name: "Headquarters", address: "Douala", type: "HQ", headquarter: true, country: "CM" };
      const agency = await (update ? AgenciesService.updateAgency("agency", body) : AgenciesService.createAgency(body));
      expect(agency.address).toBe("Douala");
      expect(agency.isHeadquarter).toBe(true);
    });
  }

  test("reads backend location and agencyType into the edit form fields", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({ data: [{ id: "agency",
      location: "Douala", agencyType: "OFFICE", isHeadquarter: false }] }), {
      headers: { "Content-Type": "application/json" },
    });
    expect(await AgenciesService.getAgencies()).toEqual([expect.objectContaining({
      address: "Douala", type: "OFFICE", headquarter: false,
    })]);
  });
});
