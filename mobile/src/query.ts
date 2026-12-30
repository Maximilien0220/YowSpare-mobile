import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { focusManager, onlineManager, QueryClient } from "@tanstack/react-query";
import { KernelApiError } from "@/kernel/kernelClient";

const DAY_MS = 24 * 60 * 60_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Le dernier relevé reste consultable plusieurs jours sans réseau.
      gcTime: 7 * DAY_MS,
      retry: (count, error) => error instanceof KernelApiError && error.isTransient && error.status !== 429 && count < 2,
      networkMode: "offlineFirst",
    },
  },
});

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: "yowspare.cache" });
export const CACHE_MAX_AGE = 7 * DAY_MS;

onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)));

export const setAppActive = (active: boolean) => focusManager.setFocused(active);

/** Relit tout ce qui dépend du stock après un mouvement confirmé. */
export const refreshStock = () => {
  for (const key of ["levels", "balance", "movements"]) void queryClient.invalidateQueries({ queryKey: [key] });
};
