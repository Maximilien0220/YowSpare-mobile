import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { kernelFetch, query, type KernelApiError } from "@/kernel/kernelClient";
import { useSession } from "@/features/session/store";
import { legsOf, sendEntry, type MovementDraft, type MovementGateway, type OutboxEntry } from "./outbox";

type KernelMovement = { id: string; referenceNumber?: string; movementType?: string };

const movementsPath = "/api/inventory/movements";

const gateway: MovementGateway = {
  create: async (entry, leg) => {
    const created = await kernelFetch<{ id: string }>(movementsPath, {
      method: "POST",
      timeoutMs: 30_000,
      body: {
        organizationId: organizationId(),
        agencyId: leg.agencyId,
        productId: entry.productId,
        movementType: leg.movementType,
        quantity: entry.quantity,
        referenceNumber: entry.reference,
        sourceDocumentType: entry.type === "TRANSFER" ? "TRANSFER" : "YOWSPARE",
        sourceDocumentNumber: entry.notes,
      },
    });
    return created.id;
  },
  find: async (entry, leg) => {
    const search = query({ organizationId: organizationId(), agencyId: leg.agencyId, productId: entry.productId });
    const movements = (await kernelFetch<KernelMovement[] | null>(`${movementsPath}${search}`)) ?? [];
    return movements.find(
      (movement) => movement.referenceNumber === entry.reference && movement.movementType === leg.movementType,
    )?.id;
  },
  validate: async (movementId) => {
    await kernelFetch(`${movementsPath}/${encodeURIComponent(movementId)}/validate`, { method: "POST", timeoutMs: 30_000 });
  },
};

const organizationId = () => useSession.getState().profile?.organization.id ?? "";

/** Une file par personne et par organisation : un envoi ne part jamais sous une autre identité. */
const scope = () => {
  const { profile, demo } = useSession.getState();
  if (!profile || demo) return null;
  return `yowspare.outbox.${profile.organization.id}.${profile.user.id ?? ""}`;
};

type OutboxState = { entries: OutboxEntry[]; sending: boolean };

export const useOutbox = create<OutboxState>()(() => ({ entries: [], sending: false }));

let loadedScope: string | null = null;
let listeners: (() => void)[] = [];

/** Prévient les écrans qu'un mouvement vient d'être confirmé, pour qu'ils relisent le stock. */
export const onMovementConfirmed = (listener: () => void) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((item) => item !== listener);
  };
};

const persist = async (entries: OutboxEntry[]) => {
  useOutbox.setState({ entries });
  if (loadedScope) await AsyncStorage.setItem(loadedScope, JSON.stringify(entries));
};

const replace = (entry: OutboxEntry) =>
  persist(useOutbox.getState().entries.map((item) => (item.reference === entry.reference ? entry : item)));

export async function loadOutbox() {
  loadedScope = scope();
  const raw = loadedScope ? await AsyncStorage.getItem(loadedScope) : null;
  useOutbox.setState({ entries: raw ? (JSON.parse(raw) as OutboxEntry[]) : [] });
}

let running: Promise<void> | null = null;
let notBefore = 0;

export const flushOutbox = (): Promise<void> => {
  running ??= (async () => {
    if (Date.now() < notBefore) return;
    const startedScope = loadedScope;
    useOutbox.setState({ sending: true });
    // Relu à chaque tour : un mouvement peut être ajouté pendant l'envoi du précédent.
    for (;;) {
      if (loadedScope !== startedScope) return;
      const next = useOutbox.getState().entries.find((entry) => entry.status === "pending");
      if (!next) return;
      const result = await sendEntry(next, gateway, replace);
      if (result.outcome === "waiting") {
        notBefore = Date.now() + ((result.error as KernelApiError).retryAfterMs ?? 0);
        return;
      }
      if (result.outcome === "done") {
        await persist(useOutbox.getState().entries.filter((entry) => entry.reference !== next.reference));
        listeners.forEach((listener) => listener());
      }
    }
  })().finally(() => {
    running = null;
    useOutbox.setState({ sending: false });
  });
  return running;
};

const newReference = () =>
  `YSM-${Date.now().toString(36)}${Math.floor(Math.random() * 36 ** 4)
    .toString(36)
    .padStart(4, "0")}`.toUpperCase();

const CONFIRMED_KEY = "yowspare.confirmedReferences";
const CONFIRMED_LIMIT = 300;

const readConfirmed = async () => JSON.parse((await AsyncStorage.getItem(CONFIRMED_KEY)) ?? "[]") as string[];

/**
 * Enregistre le mouvement sur le téléphone, puis tente l'envoi. Renvoie ce qu'il en reste, s'il en reste.
 * Avec une référence imposée, le même mouvement peut être soumis plusieurs fois sans être doublé.
 */
export async function submitMovement(draft: MovementDraft, fixedReference?: string): Promise<OutboxEntry | undefined> {
  const reference = fixedReference ?? newReference();
  if (fixedReference && loadedScope && (await readConfirmed()).includes(fixedReference)) return undefined;

  const { entries } = useOutbox.getState();
  const known = entries.find((entry) => entry.reference === reference);
  if (known) {
    await replace({ ...known, status: "pending", error: undefined });
  } else {
    // Une référence imposée a pu servir depuis un autre téléphone : on interroge d'abord le noyau.
    const legs = legsOf(draft).map((leg) => (fixedReference ? { ...leg, step: "sent" as const } : leg));
    await persist([...entries, { ...draft, reference, createdAt: new Date().toISOString(), legs, status: "pending" }]);
  }
  await flushOutbox();
  const left = useOutbox.getState().entries.find((entry) => entry.reference === reference);
  if (fixedReference && loadedScope && !left) {
    await AsyncStorage.setItem(CONFIRMED_KEY, JSON.stringify([fixedReference, ...(await readConfirmed())].slice(0, CONFIRMED_LIMIT)));
  }
  return left;
}

export async function retryEntry(reference: string) {
  await persist(
    useOutbox.getState().entries.map((entry) =>
      entry.reference === reference ? { ...entry, status: "pending" as const, error: undefined } : entry,
    ),
  );
  notBefore = 0;
  await flushOutbox();
}

export const discardEntry = (reference: string) =>
  persist(useOutbox.getState().entries.filter((entry) => entry.reference !== reference));
