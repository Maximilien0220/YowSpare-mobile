import { KernelApiError } from "@/kernel/kernelClient";

export type MovementType = "IN" | "OUT" | "TRANSFER";

export type MovementDraft = {
  type: MovementType;
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  agencyId: string;
  destinationAgencyId?: string;
  notes?: string;
};

/** Un mouvement du noyau. Un transfert en comporte deux : la sortie d'une agence et l'entrée dans l'autre. */
export type MovementLeg = {
  agencyId: string;
  movementType: "INBOUND" | "OUTBOUND";
  /** `sent` et `validating` : étape tentée sans réponse reçue. On ignore si le noyau l'a traitée. */
  step: "new" | "sent" | "created" | "validating" | "validated";
  movementId?: string;
};

export type OutboxEntry = MovementDraft & {
  /** Référence créée une seule fois sur le téléphone, qui permet de retrouver le mouvement côté noyau. */
  reference: string;
  createdAt: string;
  legs: MovementLeg[];
  status: "pending" | "failed";
  error?: { status?: number; code?: string; message?: string };
};

export type MovementGateway = {
  create: (entry: OutboxEntry, leg: MovementLeg) => Promise<string>;
  /** Identifiant du mouvement déjà enregistré sous cette référence, s'il existe. */
  find: (entry: OutboxEntry, leg: MovementLeg) => Promise<string | undefined>;
  validate: (movementId: string) => Promise<void>;
};

export type SendResult = { outcome: "done" | "failed" } | { outcome: "waiting"; error: KernelApiError };

export const legsOf = (draft: MovementDraft): MovementLeg[] => {
  const out: MovementLeg = { agencyId: draft.agencyId, movementType: "OUTBOUND", step: "new" };
  const into: MovementLeg = { agencyId: draft.agencyId, movementType: "INBOUND", step: "new" };
  if (draft.type === "OUT") return [out];
  if (draft.type === "IN") return [into];
  if (!draft.destinationAgencyId) throw new Error("Un transfert exige une agence de destination.");
  return [out, { ...into, agencyId: draft.destinationAgencyId }];
};

/**
 * Envoie un mouvement en deux temps, comme la version web : création du brouillon, puis validation.
 * `save` est appelé avant et après chaque étape, pour qu'une fermeture de l'application au milieu
 * d'un envoi ne puisse ni perdre le mouvement ni l'enregistrer deux fois.
 */
export async function sendEntry(
  initial: OutboxEntry,
  gateway: MovementGateway,
  save: (entry: OutboxEntry) => Promise<void>,
): Promise<SendResult> {
  let entry = initial;
  const update = async (patch: Partial<OutboxEntry>) => {
    entry = { ...entry, ...patch };
    await save(entry);
  };
  const updateLeg = (index: number, patch: Partial<MovementLeg>) =>
    update({ legs: entry.legs.map((leg, position) => (position === index ? { ...leg, ...patch } : leg)) });

  try {
    // Tous les brouillons d'abord : aucun stock ne bouge tant que le mouvement n'est pas complet.
    for (let index = 0; index < entry.legs.length; index += 1) {
      const leg = entry.legs[index]!;
      if (leg.movementId) continue;
      const known = leg.step === "sent" ? await gateway.find(entry, leg) : undefined;
      if (!known && leg.step === "new") await updateLeg(index, { step: "sent" });
      // Un mouvement retrouvé a pu être validé avant la coupure : son état exact reste à vérifier.
      if (known) await updateLeg(index, { step: "validating", movementId: known });
      else await updateLeg(index, { step: "created", movementId: await gateway.create(entry, leg) });
    }
    for (let index = 0; index < entry.legs.length; index += 1) {
      const leg = entry.legs[index]!;
      if (leg.step === "validated") continue;
      const uncertain = leg.step === "validating";
      if (!uncertain) await updateLeg(index, { step: "validating" });
      try {
        await gateway.validate(leg.movementId!);
      } catch (error) {
        const alreadyDone = uncertain && error instanceof KernelApiError && error.status === 409;
        if (!alreadyDone) {
          // Le noyau a répondu non : la prochaine tentative n'est plus incertaine.
          if (error instanceof KernelApiError && !error.isTransient) await updateLeg(index, { step: "created" });
          throw error;
        }
      }
      await updateLeg(index, { step: "validated" });
    }
    return { outcome: "done" };
  } catch (error) {
    if (error instanceof KernelApiError && (error.isTransient || error.status === 401)) {
      return { outcome: "waiting", error };
    }
    const details =
      error instanceof KernelApiError
        ? { status: error.status, code: error.code, message: error.message }
        : { message: error instanceof Error ? error.message : String(error) };
    await update({ status: "failed", error: details });
    return { outcome: "failed" };
  }
}

/** Effet sur le stock affiché des mouvements saisis mais pas encore confirmés par le noyau. */
export const pendingDelta = (entries: OutboxEntry[], productId: string, agencyId: string) =>
  entries
    .filter((entry) => entry.status === "pending" && entry.productId === productId)
    .flatMap((entry) => entry.legs.map((leg) => ({ leg, quantity: entry.quantity })))
    .filter(({ leg }) => leg.agencyId === agencyId && leg.step !== "validated")
    .reduce((total, { leg, quantity }) => total + (leg.movementType === "INBOUND" ? quantity : -quantity), 0);
