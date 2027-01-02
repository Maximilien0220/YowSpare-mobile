import { Alert } from "react-native";
import { useOutbox } from "@/features/movements/store";
import { useText } from "@/i18n";
import { signOut, useSession } from "./store";

/** Déconnexion, avec confirmation s'il reste des mouvements à envoyer. */
export const useLeave = () => {
  const { t } = useText();
  const demo = useSession((state) => state.demo);
  const waiting = useOutbox((state) => state.entries.length);
  return () => {
    if (demo || !waiting) return void signOut();
    Alert.alert(t("account.signOut"), t("account.signOutPending"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("account.signOut"), onPress: () => void signOut() },
    ]);
  };
};
