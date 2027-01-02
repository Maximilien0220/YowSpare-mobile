import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useIsFocused, useRouter } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useProducts } from "@/features/stock/api";
import { findByCode } from "@/features/stock/rules";
import { useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Button, Message, Text } from "@/ui/kit";
import { StatusStrip } from "@/ui/status";
import { useTabSpace } from "@/ui/tabbar";

export default function ScannerScreen() {
  const { t } = useText();
  const styles = useStyles();
  const router = useRouter();
  const space = useTabSpace();
  const focused = useIsFocused();
  const products = useProducts();
  const [permission, requestPermission] = useCameraPermissions();
  const [unknown, setUnknown] = useState<string | null>(null);
  const [handled, setHandled] = useState(false);

  // Au retour sur l'onglet, la lecture reprend.
  const [wasFocused, setWasFocused] = useState(focused);
  if (focused !== wasFocused) {
    setWasFocused(focused);
    setHandled(false);
    setUnknown(null);
  }

  const onCode = (code: string) => {
    if (handled || !products.data) return;
    setHandled(true);
    const product = findByCode(products.data, code);
    void Haptics.notificationAsync(product ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
    if (product) router.push(`/piece/${product.id}`);
    else setUnknown(code);
  };

  if (!permission) return <View style={styles.page} />;
  if (!permission.granted) {
    return (
      <View style={styles.page}>
        <StatusStrip />
        <Message
          text={t(permission.canAskAgain ? "scan.permission" : "scan.settings")}
          action={{ label: t("scan.allow"), onPress: () => void (permission.canAskAgain ? requestPermission() : Linking.openSettings()) }}
        />
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <StatusStrip />
      <View style={styles.camera}>
        {focused ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            onBarcodeScanned={handled ? undefined : ({ data }) => onCode(data)}
            barcodeScannerSettings={{ barcodeTypes: ["qr", "datamatrix", "code128", "code39", "ean13", "ean8", "upc_a", "itf14"] }}
          />
        ) : null}
        <View style={styles.frame} pointerEvents="none" />
      </View>
      <View style={[styles.panel, { paddingBottom: space }]}>
        {unknown ? (
          <>
            <Text accessibilityLiveRegion="polite">{t("scan.unknown", { code: unknown })}</Text>
            <Button
              label={t("scan.again")}
              onPress={() => {
                setUnknown(null);
                setHandled(false);
              }}
            />
            <Button kind="outline" label={t("scan.search")} onPress={() => router.push({ pathname: "/stock", params: { recherche: unknown, filtre: "all" } })} />
          </>
        ) : (
          <Text style={styles.hint}>{t("scan.hint")}</Text>
        )}
      </View>
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    camera: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center", overflow: "hidden" },
    frame: { width: "76%", aspectRatio: 1.5, borderWidth: 3, borderColor: "#FFFFFF", borderRadius: 24 },
    panel: { padding: 16, gap: 12 },
    hint: { textAlign: "center" },
  }),
);
