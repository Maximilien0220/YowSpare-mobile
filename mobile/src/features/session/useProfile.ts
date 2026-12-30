import { useSession, type Profile } from "./store";

/** Les écrans protégés ne s'affichent qu'avec une session : le profil y est toujours présent. */
export const useProfile = (): Profile => {
  const profile = useSession((state) => state.profile);
  if (!profile) throw new Error("Aucune session ouverte.");
  return profile;
};

/** Pour l'écran du compte, encore visible un instant pendant la déconnexion. */
export const useSessionProfile = () => useSession((state) => state.profile);
