import type { Tabs } from "expo-router";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createStyles, fonts, useTheme, type Colors } from "@/theme";
import { Sheen } from "./glass";
import { Text } from "./kit";
import { Touch, useReducedMotion } from "./motion";

const HEIGHT = 64;
const GAP = 10;

/** Place à laisser sous le contenu d'un onglet pour que la barre flottante ne cache rien. */
export const useTabSpace = () => HEIGHT + GAP * 2 + useSafeAreaInsets().bottom;

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

/** Barre d'onglets flottante : la pastille glisse d'un onglet à l'autre. */
export const GlassTabBar = ({ state, descriptors, emitter, navigateToTab }: Props) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const position = useRef(new Animated.Value(state.index)).current;
  const slot = width / state.routes.length;

  useEffect(() => {
    if (still) return position.setValue(state.index);
    Animated.spring(position, { toValue: state.index, speed: 16, bounciness: 7, useNativeDriver: true }).start();
  }, [position, state.index, still]);

  return (
    <View style={[styles.bar, { bottom: GAP + insets.bottom }]}>
      <View style={styles.glass}>
        <Sheen />
        <View style={styles.tabs} accessibilityRole="tablist" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width ? (
            <Animated.View style={[styles.marker, { width: slot - 8, transform: [{ translateX: Animated.add(Animated.multiply(position, slot), 4) }] }]} />
          ) : null}
          {state.routes.map((route, index) => {
            const focused = index === state.index;
            const { options } = descriptors[route.key]!;
            const color = focused ? colors.link : colors.muted;
            return (
              <Touch
                key={route.key}
                outer={styles.grow}
                style={styles.tab}
                depth={0.9}
                haptic={!focused}
                accessibilityRole="tab"
                accessibilityLabel={options.title}
                accessibilityState={{ selected: focused }}
                onPress={() => {
                  const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) navigateToTab(route.key);
                }}
              >
                {options.tabBarIcon?.({ focused, color, size: 24 })}
                <Text numberOfLines={1} style={[styles.label, { color }]}>{options.title}</Text>
              </Touch>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const useStyles = createStyles((c: Colors) =>
  StyleSheet.create({
    bar: { position: "absolute", left: 14, right: 14, height: HEIGHT, borderRadius: HEIGHT / 2, backgroundColor: c.bar, shadowColor: "#020617", shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
    glass: { flex: 1, borderRadius: HEIGHT / 2, borderWidth: 1, borderColor: c.edge, overflow: "hidden" },
    tabs: { flex: 1, flexDirection: "row" },
    marker: { position: "absolute", top: 4, bottom: 4, left: 0, borderRadius: HEIGHT / 2, backgroundColor: c.tint },
    grow: { flex: 1 },
    tab: { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", gap: 2, height: HEIGHT - 2 },
    label: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 15 },
  }),
);
