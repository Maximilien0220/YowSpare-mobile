import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { useSession } from "@/features/session/store";
import type { Incident, Quotation, SupplierContact, WorkOrder } from "./rules";

export type LocalData = {
  quotations: Quotation[];
  workOrders: WorkOrder[];
  incidents: Incident[];
  contacts: Record<string, SupplierContact>;
};

const EMPTY: LocalData = { quotations: [], workOrders: [], incidents: [], contacts: {} };

/**
 * Devis, ordres de travail et anomalies n'ont pas de place dans le noyau : le site les garde dans le
 * navigateur, l'application les garde sur le téléphone, séparément pour chaque organisation.
 */
export const useLocalData = create<LocalData>()(() => EMPTY);

const scope = () => {
  const { profile, demo } = useSession.getState();
  return profile && !demo ? `yowspare.local.${profile.organization.id}` : null;
};

export async function loadLocalData() {
  const key = scope();
  const raw = key ? await AsyncStorage.getItem(key) : null;
  useLocalData.setState(raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<LocalData>) } : EMPTY);
}

const save = async (patch: Partial<LocalData>) => {
  useLocalData.setState(patch);
  const key = scope();
  const { quotations, workOrders, incidents, contacts } = useLocalData.getState();
  if (key) await AsyncStorage.setItem(key, JSON.stringify({ quotations, workOrders, incidents, contacts }));
};

type Lists = Pick<LocalData, "quotations" | "workOrders" | "incidents">;

/** Ajoute l'élément, ou remplace celui qui porte le même identifiant. */
export const keep = <K extends keyof Lists>(list: K, item: Lists[K][number]) => {
  const rows = useLocalData.getState()[list] as Lists[K][number][];
  const known = rows.some((row) => row.id === item.id);
  return save({ [list]: known ? rows.map((row) => (row.id === item.id ? item : row)) : [item, ...rows] } as Partial<LocalData>);
};

export const remove = <K extends keyof Lists>(list: K, id: string) =>
  save({ [list]: (useLocalData.getState()[list] as Lists[K][number][]).filter((row) => row.id !== id) } as Partial<LocalData>);

export const keepContact = (supplierId: string, contact: SupplierContact | null) => {
  const { [supplierId]: _, ...others } = useLocalData.getState().contacts;
  return save({ contacts: contact ? { ...others, [supplierId]: contact } : others });
};
