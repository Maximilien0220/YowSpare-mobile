import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { useSession } from "@/features/session/store";

export type Count = { counted: number; expected: number; at: string };
type Counts = Record<string, Record<string, Count>>;

/**
 * L'avancement de l'inventaire reste sur le téléphone, comme le site le garde dans le navigateur.
 * Seules les corrections de stock partent vers le serveur.
 */
export const useCounts = create<{ byAgency: Counts }>()(() => ({ byAgency: {} }));

const scope = () => {
  const { profile, demo } = useSession.getState();
  return profile && !demo ? `yowspare.counts.${profile.organization.id}.${profile.user.id ?? ""}` : null;
};

const save = async (byAgency: Counts) => {
  useCounts.setState({ byAgency });
  const key = scope();
  if (key) await AsyncStorage.setItem(key, JSON.stringify(byAgency));
};

export async function loadCounts() {
  const key = scope();
  const raw = key ? await AsyncStorage.getItem(key) : null;
  useCounts.setState({ byAgency: raw ? (JSON.parse(raw) as Counts) : {} });
}

export const recordCount = (agencyId: string, productId: string, count: Count) => {
  const { byAgency } = useCounts.getState();
  return save({ ...byAgency, [agencyId]: { ...byAgency[agencyId], [productId]: count } });
};

export const restartCounts = (agencyId: string) => save({ ...useCounts.getState().byAgency, [agencyId]: {} });
