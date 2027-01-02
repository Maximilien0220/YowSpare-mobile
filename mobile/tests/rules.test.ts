import assert from "node:assert/strict";
import test from "node:test";
import { buildStockLines, findByCode, parseQuantity, searchLines, stockState } from "../src/features/stock/rules";
import { isToApprove, nextOrderStatus, receivedByLine } from "../src/features/purchases/rules";
import { issueReference, remainingToIssue, returnable, returnReference } from "../src/features/requests/rules";
import { adjustmentOf, byShelf, parseCount } from "../src/features/inventory/rules";
import { authorizeUrl, CallbackError, readCallback } from "../src/features/session/oauth";
import { can, grantOf, isOwner, OWNER, mustEnableMfa, permissionsOf, pickAgency, workspacesOf } from "../src/features/session/rules";

test("état du stock : le seuil minimal est inclus", () => {
  assert.equal(stockState(0, 5), "out");
  assert.equal(stockState(5, 5), "low");
  assert.equal(stockState(6, 5), "ok");
  assert.equal(stockState(2, null), "ok");
  assert.equal(stockState(null, 5), "unknown");
});

const products = [
  { id: "1", sku: "FLT-10", name: "Filtre à huile", barcode: "3401" },
  { id: "2", sku: "3401", name: "Écrou" },
];

test("recherche sans accents, dans n'importe quel ordre, emplacement compris", () => {
  const lines = buildStockLines(products, [{ productId: "1", quantity: 4 }], [{ productId: "1", locationLabel: "B-01-2" }]);
  assert.deepEqual(searchLines(lines, "huile filtre").map((line) => line.product.id), ["1"]);
  assert.deepEqual(searchLines(lines, "ecrou").map((line) => line.product.id), ["2"]);
  assert.deepEqual(searchLines(lines, "b-01").map((line) => line.product.id), ["1"]);
  assert.equal(lines.find((line) => line.product.id === "2")!.quantity, 0);
});

test("code lu : le code-barres passe avant la référence", () => {
  assert.equal(findByCode(products, " 3401 ")?.id, "1");
  assert.equal(findByCode(products, "flt-10")?.id, "1");
  assert.equal(findByCode(products, ""), undefined);
});

test("quantités saisies", () => {
  assert.deepEqual(parseQuantity("2,5"), { ok: true, value: 2.5 });
  assert.deepEqual(parseQuantity("0"), { ok: false, reason: "invalid" });
  assert.deepEqual(parseQuantity("8", 5), { ok: false, reason: "stock" });
});

test("réception : une commande est soldée quand toutes ses lignes le sont", () => {
  const order = { id: "o", lines: [{ id: "l1", qty: 8 }, { id: "l2", qty: 2 }] };
  const before = receivedByLine([{ id: "r", poId: "o", lines: [{ poLineId: "l1", receivedQty: 3 }] }, { id: "x", poId: "o", status: "REJECTED", lines: [{ poLineId: "l2", receivedQty: 2 }] }], "o");
  assert.equal(nextOrderStatus(order, before, new Map([["l1", 5]])), "PARTIAL");
  assert.equal(nextOrderStatus(order, before, new Map([["l1", 5], ["l2", 2]])), "RECEIVED");
});

test("remise : seul le reste à remettre sort du stock", () => {
  const request = { id: "abcdefgh-1", items: [{ productId: "p1", quantityRequested: 5, quantityIssued: 2 }, { productId: "p2", quantityRequested: 1, quantityIssued: 1 }] };
  const [item] = remainingToIssue(request);
  assert.equal(remainingToIssue(request).length, 1);
  assert.equal(item!.quantity, 3);
  assert.equal(issueReference(request, item!), "YSR-ABCDEFGH1-P1-2");
});

test("remise : deux pièces créées ensemble gardent des références distinctes", () => {
  const request = { id: "0198c0de-0000-7000-8000-00000000000a" };
  const first = issueReference(request, { productId: "0198c0de-1111-7000-8000-000000000101", alreadyIssued: 0 });
  const second = issueReference(request, { productId: "0198c0de-1111-7000-8000-000000000105", alreadyIssued: 0 });
  assert.notEqual(first, second);
});

test("demande d'autorisation conforme au contrat", () => {
  const url = new URL(authorizeUrl("https://auth.yowyob.com", { clientId: "c", redirectUri: "http://127.0.0.1:43117/callback", state: "s", challenge: "x" }));
  assert.equal(url.pathname, "/authorize");
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("redirect_uri"), "http://127.0.0.1:43117/callback");
  assert.equal(url.searchParams.has("prompt"), false);
});

test("retour du portail : l'état est vérifié avant tout", () => {
  assert.equal(readCallback("/callback?code=a%2Bb&state=s", "s"), "a+b");
  assert.throws(() => readCallback("/callback?code=a&state=autre", "s"), new CallbackError("state_mismatch"));
  assert.throws(() => readCallback("/callback?error=access_denied&state=s", "s"), new CallbackError("access_denied"));
});

test("droits lus dans le jeton", () => {
  const token = `x.${Buffer.from(JSON.stringify({ permissions: ["inventory:read", "ROLE_STAFF#org"] })).toString("base64url")}.y`;
  assert.deepEqual(permissionsOf(token), ["inventory:read", "ROLE_STAFF#org"]);
  assert.equal(can(permissionsOf(token), "inventory:write"), false);
  assert.equal(can([], "inventory:write"), true);
  assert.equal(can(["ROLE_TECHNICIAN"], "inventory:write"), true);
  // Modifier suppose de lire, mais pas l'inverse. Voir les rôles ne fait pas un administrateur.
  assert.equal(can(["inventory:write"], "inventory:read"), true);
  assert.equal(can(["administration:roles:read"], "inventory:write"), false);
  assert.equal(can(["inventory:read", "tenant:admin"], "products:write"), true);
  assert.equal(can(["inventory:read", OWNER], "products:write"), true);
  assert.equal(isOwner({ actorId: "AB-1" }, { businessActorId: "ab-1" }), true);
  assert.equal(isOwner({}, {}), false);
  assert.equal(can(["ROLE_ORGANIZATION_ADMIN#x"], "inventory:write"), true);
});

test("agence de départ", () => {
  const agencies = [{ id: "1", name: "A" }, { id: "2", name: "B", headquarter: true }];
  assert.equal(pickAgency(agencies, "1"), "1");
  assert.equal(pickAgency(agencies, null), "2");
  assert.equal(pickAgency([]), undefined);
});

test("connexion par le serveur : espaces de travail et jetons", () => {
  const spaces = workspacesOf([
    { contextId: "c1", tenantId: "tenant-numero-1", organizations: [{ organizationId: "o1", shortName: "Atelier" }, { organizationId: "o2", organizationCode: "DEPOT" }] },
    { contextId: "c2", tenantId: "tenant-numero-2" },
    { tenantId: "sans-contexte" },
  ]);
  assert.deepEqual(spaces.map((space) => [space.organizationId, space.name]), [["o1", "Atelier"], ["o2", "DEPOT"], [undefined, "tenant-n"]]);

  assert.equal(grantOf({ nextStep: "CONFIRM_MFA", mfaToken: "m" }), null);
  const granted = grantOf({ accessToken: "a", refreshToken: "r", accessExpiresInSeconds: 900, tenantId: "t", organizations: [{ organizationId: "o" }] }, undefined, "choisie");
  assert.equal(granted?.organization_id, "choisie");
  assert.equal(granted?.tenant_id, "t");
  assert.equal(granted?.expires_in, 900);
});

test("double vérification exigée des seuls administrateurs", () => {
  assert.equal(mustEnableMfa({ mfaEnabled: false, authorities: ["ROLE_TENANT_ADMIN#abc"] }), true);
  assert.equal(mustEnableMfa({ mfaEnabled: true, authorities: ["ROLE_TENANT_ADMIN"] }), false);
  assert.equal(mustEnableMfa({ mfaEnabled: false, authorities: ["ROLE_TECHNICIAN"] }), false);
});

test("retour : seulement ce qui a été remis et n'est pas revenu", () => {
  const request = { id: "aaaaaaaa-0000-4000-8000-1234567890ab", status: "ISSUED", items: [{ productId: "p-1", quantityIssued: 5, quantityReturned: 2 }, { productId: "p-2", quantityIssued: 1, quantityReturned: 1 }] };
  assert.deepEqual(returnable(request), [{ productId: "p-1", alreadyReturned: 2, quantity: 3 }]);
  assert.deepEqual(returnable({ ...request, status: "CLOSED" }), []);
  const [item] = returnable(request);
  assert.notEqual(returnReference(request.id, item!), returnReference(request.id, { ...item!, alreadyReturned: 3 }));
});

test("inventaire : l'écart devient une entrée ou une sortie", () => {
  assert.deepEqual(adjustmentOf(42, 40), { type: "OUT", quantity: 2 });
  assert.deepEqual(adjustmentOf(0.1, 0.3), { type: "IN", quantity: 0.2 });
  assert.equal(adjustmentOf(7, 7), null);
  assert.equal(parseCount("0"), 0);
  assert.equal(parseCount("2,5"), 2.5);
  assert.equal(parseCount(" "), null);
});

test("inventaire : les pièces suivent l'ordre des rayons", () => {
  const line = (id: string, bin?: string) => ({ product: { id }, quantity: 1, bin, state: "ok" as const });
  assert.deepEqual(byShelf([line("a"), line("b", "A-10-1"), line("c", "A-02-1")]).map((item) => item.product.id), ["c", "b", "a"]);
});

test("commandes : seuls les brouillons attendent une approbation", () => {
  assert.equal(isToApprove({ id: "1" }), true);
  assert.equal(isToApprove({ id: "1", status: "sent" }), false);
});
