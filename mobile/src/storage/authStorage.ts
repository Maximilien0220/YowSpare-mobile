import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type StoredTokens = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number | null;
};

const PREFIX = "yowspare.tokens";
/** Le coffre du téléphone ne garantit pas les valeurs de plus de 2 Ko, or un jeton peut les dépasser. */
const CHUNK = 1800;

const onDevice = Platform.OS !== "web";

export async function saveTokens(tokens: StoredTokens) {
  if (!onDevice) return;
  const value = JSON.stringify(tokens);
  const count = Math.ceil(value.length / CHUNK);
  await clearTokens();
  for (let index = 0; index < count; index += 1) {
    await SecureStore.setItemAsync(`${PREFIX}.${index}`, value.slice(index * CHUNK, (index + 1) * CHUNK));
  }
  // Écrit en dernier : une sauvegarde interrompue n'est jamais relue comme complète.
  await SecureStore.setItemAsync(`${PREFIX}.count`, String(count));
}

export async function readTokens(): Promise<StoredTokens | null> {
  if (!onDevice) return null;
  const count = Number(await SecureStore.getItemAsync(`${PREFIX}.count`));
  if (!count) return null;
  let value = "";
  for (let index = 0; index < count; index += 1) {
    value += (await SecureStore.getItemAsync(`${PREFIX}.${index}`)) ?? "";
  }
  try {
    return JSON.parse(value) as StoredTokens;
  } catch {
    return null;
  }
}

export async function clearTokens() {
  if (!onDevice) return;
  const count = Number(await SecureStore.getItemAsync(`${PREFIX}.count`));
  await SecureStore.deleteItemAsync(`${PREFIX}.count`);
  for (let index = 0; index < count; index += 1) {
    await SecureStore.deleteItemAsync(`${PREFIX}.${index}`);
  }
}
