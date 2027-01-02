import assert from "node:assert/strict";
import test from "node:test";
import { codeFrom, rackOf } from "../src/features/catalog/rules";
import { movementsPerDay, isProtectedRole, isSparePermission, isStrongPassword, planFor, reportOf, toCsv, type MovementRow } from "../src/features/gestion/rules";
import { addDays, dayText, parseDay } from "../src/features/local/dates";
import { mergeLines, totalsOf, workOrderReference } from "../src/features/local/rules";
import { GESTION } from "../src/i18n/gestion";

const now = Date.parse("2027-01-31T12:00:00Z");
const out = (productId: string, quantity: number, daysAgo: number, status?: string): MovementRow => ({
  id: `${productId}-${daysAgo}-${status}`, productId, quantity, status, movementType: "OUTBOUND", occurredAt: new Date(now - daysAgo * 86_400_000).toISOString(),
});
const line = (id: string, quantity: number, min: number, cost = 100) => ({
  product: { id, minStockLevel: min, defaultCostPrice: cost }, quantity, state: quantity <= 0 ? ("out" as const) : quantity <= min ? ("low" as const) : ("ok" as const),
});

test("planification : seuil ou consommation, le plus grand des deux", () => {
  const lines = [line("seuil", 2, 10), line("rapide", 20, 5), line("calme", 50, 5), line("vide", 0, 1)];
  const rows = planFor(lines, [out("rapide", 60, 5), out("rapide", 999, 45), out("calme", 999, 2, "DRAFT")], 30, now);
  assert.deepEqual(rows.map((row) => [row.line.product.id, row.suggested, row.urgent]), [["vide", 1, true], ["rapide", 40, false], ["seuil", 8, false]]);
  assert.equal(rows[1]!.coverDays, 10);
});

test("rapport : valeur, flux et pièces les plus consommées", () => {
  const entry: MovementRow = { ...out("a", 7, 1), id: "e", movementType: "INBOUND" };
  const report = reportOf([line("a", 3, 1), line("b", 0, 1)], [entry, out("a", 4, 2), out("b", 9, 3), out("a", 50, 60)], 30, now);
  assert.deepEqual([report.value, report.entered, report.left, report.ok, report.out], [300, 7, 13, 1, 1]);
  assert.deepEqual(report.top.map((row) => row.line.product.id), ["b", "a"]);
});

test("devis : mêmes taux que le site", () => {
  const lines = [{ productId: "a", name: "A", quantity: 2, unitPrice: 500 }];
  const totals = totalsOf({ lines, discountPct: 10, vat: true, withholding: true });
  assert.equal(totals.discount, 100);
  assert.equal(Math.round(totals.vat * 100) / 100, 173.25);
  assert.equal(Math.round(totals.net * 100) / 100, 1010.25);
  assert.equal(totalsOf({ lines, discountPct: 0, vat: false, withholding: false }).net, 1000);
});

test("ordre de travail : une seule ligne et une seule référence par pièce", () => {
  const merged = mergeLines([{ productId: "a", name: "A", quantity: 2 }, { productId: "b", name: "B", quantity: 1 }, { productId: "a", name: "A", quantity: 3 }]);
  assert.deepEqual(merged.map((item) => item.quantity), [5, 1]);
  assert.notEqual(workOrderReference("ordre1", "a"), workOrderReference("ordre1", "b"));
});

test("dates saisies au format local", () => {
  assert.equal(parseDay("5/1/2027"), "2027-01-05");
  assert.equal(parseDay("31/02/2027"), null);
  assert.equal(parseDay("demain"), null);
  assert.equal(dayText("2027-01-05T10:00:00Z"), "05/01/2027");
  assert.equal(addDays(1, new Date(2026, 11, 31)), "2027-01-01");
});

test("codes, rayonnages, rôles et mots de passe", () => {
  assert.equal(codeFrom("Pièces d'usure"), "PIECES-D-USURE");
  assert.deepEqual([rackOf("a1"), rackOf("B-01-2"), rackOf(undefined)], ["A", "B", null]);
  assert.equal(isProtectedRole({ code: "ROLE_TENANT_ADMIN" }), true);
  assert.equal(isProtectedRole({ code: "TECHNICIEN" }), false);
  assert.equal(isSparePermission({ code: "payroll:read" }), false);
  assert.equal(isStrongPassword("Atelier2027"), false);
  assert.equal(isStrongPassword("Atelier-2027"), true);
});

test("export : guillemets doublés", () => assert.equal(toCsv([['a "b"', 1, null]]), '"a ""b""";"1";""'));

test("chaque texte existe dans les deux langues, sans tiret long", () => {
  for (const [key, [fr, en]] of Object.entries(GESTION)) {
    assert.ok(fr && en, key);
    assert.ok(!/—/.test(fr + en), key);
    assert.deepEqual(fr.match(/\{\w+\}/g), en.match(/\{\w+\}/g), key);
  }
});

test("la courbe du tableau de bord compte les mouvements du jour le plus ancien au plus récent", () => {
  const now = Date.parse("2027-01-02T12:00:00Z");
  const at = (occurredAt?: string) => ({ id: occurredAt ?? "sans-date", productId: "p", occurredAt });
  const { counts, recent } = movementsPerDay([at("2027-01-02T08:00:00Z"), at("2027-01-01T08:00:00Z"), at("2027-01-01T09:00:00Z"), at("2026-12-01T08:00:00Z"), at()], 7, now);
  assert.deepEqual(counts, [0, 0, 0, 0, 0, 2, 1]);
  assert.equal(recent.length, 3);
});
