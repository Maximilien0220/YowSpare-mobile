import { useQueryClient } from "@tanstack/react-query";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Image, Linking, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { addPhoto } from "@/features/catalog/api";
import { errorText, useText } from "@/i18n";
import { createStyles, type Colors } from "@/theme";
import { Button, Message, Text } from "@/ui/kit";
import { showToast } from "@/ui/toast";

export default function PhotoScreen() {
  const { piece } = useLocalSearchParams<{ piece: string }>();
  const { t } = useText();
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [taken, setTaken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!permission) return <View style={styles.page} />;
  if (!permission.granted) {
    return (
      <Message
        text={t(permission.canAskAgain ? "photo.permission" : "scan.settings")}
        action={{ label: t("scan.allow"), onPress: () => void (permission.canAskAgain ? requestPermission() : Linking.openSettings()) }}
      />
    );
  }

  const act = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      setBusy(false);
    }
  };
  const take = () =>
    act(async () => {
      // Une qualité moyenne suffit à reconnaître une pièce et ménage la connexion.
      const picture = await camera.current?.takePictureAsync({ quality: 0.4 });
      if (picture) setTaken(picture.uri);
    });
  const send = () =>
    act(async () => {
      await addPhoto(piece, taken!);
      await client.invalidateQueries({ queryKey: ["photo", piece] });
      showToast(t("photo.saved"));
      router.back();
    });

  return (
    <View style={styles.page}>
      <View style={styles.view}>
        {taken ? <Image source={{ uri: taken }} style={StyleSheet.absoluteFill} resizeMode="contain" /> : <CameraView ref={camera} style={StyleSheet.absoluteFill} />}
      </View>
      {error ? <Text tone="danger" style={styles.error}>{error}</Text> : null}
      <View style={[styles.actions, { paddingBottom: 16 + insets.bottom }]}>
        {taken ? (
          <>
            <Button grow kind="outline" label={t("photo.again")} disabled={busy} onPress={() => setTaken(null)} />
            <Button grow label={t("photo.send")} busy={busy} onPress={() => void send()} />
          </>
        ) : (
          <Button grow icon="camera-outline" label={t("photo.take")} busy={busy} onPress={() => void take()} />
        )}
      </View>
    </View>
  );
}

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.page },
    view: { flex: 1, backgroundColor: "#000000", overflow: "hidden" },
    actions: { flexDirection: "row", gap: 10, padding: 16 },
    error: { paddingHorizontal: 16, paddingTop: 12 },
  }),
);
