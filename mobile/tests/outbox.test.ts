import assert from "node:assert/strict";
import test from "node:test";
import { KernelApiError, NO_RESPONSE } from "../src/kernel/kernelClient";
import { legsOf, pendingDelta, sendEntry, type MovementDraft, type MovementGateway, type OutboxEntry } from "../src/features/movements/outbox";

const draft: MovementDraft = { type: "OUT", productId: "p1", productName: "Roulement", quantity: 3, agencyId: "a1" };
const entryOf = (value: MovementDraft): OutboxEntry => ({ ...value, reference: "YSM-1", createdAt: "2026-12-30", legs: legsOf(value), status: "pending" });
const lost = () => new KernelApiError(NO_RESPONSE, "");

/** Noyau simulé : il retient ce qu'il a enregistré, même quand sa réponse se perd. */
const fakeKernel = () => {
  const rows: { id: string; key: string; validated: boolean }[] = [];
  const faults = { create: [] as string[], validate: [] as string[] };
  const gateway: MovementGateway = {
    create: async (entry, leg) => {
      const fault = faults.create.shift();
      if (fault === "before") throw lost();
      const row = { id: `m${rows.length + 1}`, key: `${entry.reference}:${leg.agencyId}:${leg.movementType}`, validated: false };
      rows.push(row);
      if (fault === "after") throw lost();
      return row.id;
    },
    find: async (entry, leg) => rows.find((row) => row.key === `${entry.reference}:${leg.agencyId}:${leg.movementType}`)?.id,
    validate: async (id) => {
      const fault = faults.validate.shift();
      if (fault === "before") throw lost();
      const row = rows.find((candidate) => candidate.id === id)!;
      if (fault === "refuse") throw new KernelApiError(409, "Stock insuffisant.");
      if (row.validated) throw new KernelApiError(409, "Déjà validé.");
      row.validated = true;
      if (fault === "after") throw lost();
    },
  };
  return { rows, faults, gateway };
};

const sendUntilSettled = async (value: MovementDraft, kernel: ReturnType<typeof fakeKernel>) => {
  let saved = entryOf(value);
  const outcomes: string[] = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const result = await sendEntry(saved, kernel.gateway, async (next) => void (saved = JSON.parse(JSON.stringify(next))));
    outcomes.push(result.outcome);
    if (result.outcome !== "waiting") break;
  }
  return { outcomes, saved };
};

test("un envoi sans incident crée puis valide le mouvement", async () => {
  const kernel = fakeKernel();
  const { outcomes } = await sendUntilSettled(draft, kernel);
  assert.deepEqual(outcomes, ["done"]);
  assert.deepEqual(kernel.rows.map((row) => row.validated), [true]);
});

for (const step of ["create", "validate"] as const) {
  for (const moment of ["before", "after"]) {
    test(`une coupure ${moment === "before" ? "avant" : "après"} traitement (${step}) ne double pas le mouvement`, async () => {
      const kernel = fakeKernel();
      kernel.faults[step].push(moment);
      const { outcomes } = await sendUntilSettled(draft, kernel);
      assert.deepEqual(outcomes, ["waiting", "done"]);
      assert.equal(kernel.rows.length, 1);
      assert.equal(kernel.rows[0]!.validated, true);
    });
  }
}

test("un transfert coupé entre ses deux mouvements reprend au bon endroit", async () => {
  const kernel = fakeKernel();
  kernel.faults.create.push("ok", "after");
  const { outcomes } = await sendUntilSettled({ ...draft, type: "TRANSFER", destinationAgencyId: "a2" }, kernel);
  assert.deepEqual(outcomes, ["waiting", "done"]);
  assert.deepEqual(kernel.rows.map((row) => row.key), ["YSM-1:a1:OUTBOUND", "YSM-1:a2:INBOUND"]);
  assert.ok(kernel.rows.every((row) => row.validated));
});

test("un refus explicite est signalé, jamais pris pour une validation déjà faite", async () => {
  const kernel = fakeKernel();
  kernel.faults.validate.push("refuse", "refuse");
  const first = await sendUntilSettled(draft, kernel);
  assert.deepEqual(first.outcomes, ["failed"]);
  assert.equal(first.saved.error?.message, "Stock insuffisant.");
  const again = await sendEntry({ ...first.saved, status: "pending" }, kernel.gateway, async () => undefined);
  assert.equal(again.outcome, "failed");
  assert.equal(kernel.rows.length, 1);
});

test("l'effet en attente porte sur les deux agences d'un transfert", () => {
  const entry = entryOf({ ...draft, type: "TRANSFER", destinationAgencyId: "a2" });
  assert.equal(pendingDelta([entry], "p1", "a1"), -3);
  assert.equal(pendingDelta([entry], "p1", "a2"), 3);
  assert.equal(pendingDelta([{ ...entry, status: "failed" }], "p1", "a1"), 0);
});
