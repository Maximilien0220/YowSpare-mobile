import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { onlineManager } from "@tanstack/react-query";
import { flushOutbox, loadOutbox, onMovementConfirmed } from "@/features/movements/store";
import { restoreSession, useSession } from "@/features/session/store";
import { loadCounts } from "@/features/inventory/store";
import { loadLocalData } from "@/features/local/store";
import { useText, type TextKey } from "@/i18n";
import { CACHE_MAX_AGE, persister, queryClient, refreshStock, setAppActive } from "@/query";
import { fonts, useTheme } from "@/theme";
import { loadPreferences } from "@/theme/preferences";
import { Toast } from "@/ui/toast";

void SplashScreen.preventAutoHideAsync();

const TITLED: [string, TextKey][] = [
  ["approbations", "approval.title"], ["tracabilite", "trace.title"], ["rapports", "report.title"], ["planification", "plan.title"],
  ["article", "article.new"], ["categories", "category.title"], ["categorie", "category.new"], ["emplacement", "place.title"], ["entrepot", "warehouse.title"], ["photo", "photo.title"],
  ["fournisseurs", "order.suppliers"], ["fournisseur", "supplier.new"], ["nouvelle-commande", "order.new"],
  ["devis", "quote.title"], ["devis-nouveau", "quote.one"], ["devis-detail", "quote.one"],
  ["ordres", "work.title"], ["ordre-nouveau", "work.new"], ["ordre", "work.one"], ["anomalies", "incident.title"], ["anomalie", "incident.new"],
  ["organisation", "organization.title"], ["agences", "agency.title"], ["agence", "agency.new"], ["services", "department.title"], ["service", "department.new"],
  ["employes", "employee.title"], ["employe", "employee.new"], ["roles", "role.title"], ["role", "role.new"], ["reglages", "settings.title"], ["profil", "profile.title"],
];

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    [fonts.regular]: require("../assets/Roboto-Regular.ttf"),
    [fonts.medium]: require("../assets/Roboto-Medium.ttf"),
    [fonts.bold]: require("../assets/Roboto-Bold.ttf"),
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void Promise.all([loadPreferences(), restoreSession()]).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (fontsLoaded && ready) void SplashScreen.hideAsync();
  }, [fontsLoaded, ready]);

  if (!fontsLoaded || !ready) return null;
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: CACHE_MAX_AGE,
        // Le jeu d'exemple ne doit jamais se mêler aux vraies données.
        dehydrateOptions: { shouldDehydrateQuery: (query) => query.state.status === "success" && !useSession.getState().demo },
      }}
    >
      <SafeAreaProvider>
        <Navigation />
        <Toast />
      </SafeAreaProvider>
    </PersistQueryClientProvider>
  );
}

function Navigation() {
  const { colors, isDark } = useTheme();
  const { t } = useText();
  const signedIn = useSession((state) => state.status === "signedIn");
  const owner = useSession((state) => `${state.demo}:${state.profile?.organization.id ?? ""}:${state.profile?.user.id ?? ""}`);

  // Chaque personne, dans chaque organisation, a sa propre file d'envoi.
  useEffect(() => {
    if (signedIn) void Promise.all([loadOutbox().then(flushOutbox), loadCounts(), loadLocalData()]);
    else queryClient.clear();
  }, [signedIn, owner]);

  useEffect(() => {
    const confirmed = onMovementConfirmed(refreshStock);
    const online = onlineManager.subscribe((isOnline) => isOnline && void flushOutbox());
    const active = AppState.addEventListener("change", (state) => {
      setAppActive(state === "active");
      if (state === "active") void flushOutbox();
    });
    return () => {
      confirmed();
      online();
      active.remove();
    };
  }, []);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.page },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fonts.medium, fontSize: 19 },
          headerShadowVisible: false,
          animation: "ios_from_right",
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: colors.page },
        }}
      >
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="connexion" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="menu" options={{ headerShown: false, presentation: "transparentModal", animation: "none", contentStyle: { backgroundColor: "transparent" } }} />
          <Stack.Screen name="piece/[id]" options={{ title: "" }} />
          <Stack.Screen name="mouvement" options={{ title: "" }} />
          <Stack.Screen name="retour" options={{ title: t("return.title") }} />
          <Stack.Screen name="inventaire" options={{ title: t("count.title") }} />
          <Stack.Screen name="comptage" options={{ title: t("count.part") }} />
          {TITLED.map(([name, title]) => (
            <Stack.Screen key={name} name={name} options={{ title: t(title) }} />
          ))}
          <Stack.Screen name="demande/[id]" options={{ title: "" }} />
          <Stack.Screen name="demande/nouvelle" options={{ title: t("request.new") }} />
          <Stack.Screen name="commande/[id]" options={{ title: "" }} />
          <Stack.Screen name="reception" options={{ title: t("order.receive") }} />
          <Stack.Screen name="envois" options={{ title: t("outbox.title") }} />
          <Stack.Screen name="compte" options={{ title: t("account.title") }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
