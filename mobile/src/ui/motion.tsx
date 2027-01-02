import * as Haptics from "expo-haptics";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

let reduced = false;
const listeners = new Set<() => void>();
const setReduced = (value: boolean) => {
  reduced = value;
  listeners.forEach((notify) => notify());
};
void AccessibilityInfo.isReduceMotionEnabled().then(setReduced, () => undefined);
AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);

/** Vrai si la personne a demandé à son téléphone de limiter les animations. */
export const useReducedMotion = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => void listeners.delete(notify);
    },
    () => reduced,
    () => false,
  );

const SMOOTH = Easing.bezier(0.2, 0.7, 0.2, 1);

/** L'apparition du site : l'élément monte doucement à sa place. */
export const Reveal = ({ children, delay = 0, from = 18, style }: { children: ReactNode; delay?: number; from?: number; style?: StyleProp<ViewStyle> }) => {
  const still = useReducedMotion();
  const progress = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return progress.setValue(1);
    const animation = Animated.timing(progress, { toValue: 1, duration: 520, delay, easing: SMOOTH, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [progress, delay, still]);
  return (
    <Animated.View style={[{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }, style]}>
      {children}
    </Animated.View>
  );
};

/** Le léger flottement du visuel d'accueil du site. */
export const Floating = ({ children }: { children: ReactNode }) => {
  const still = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return progress.setValue(0);
    const move = (toValue: number) => Animated.timing(progress, { toValue, duration: 3_000, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
    const animation = Animated.loop(Animated.sequence([move(1), move(0)]));
    animation.start();
    return () => animation.stop();
  }, [progress, still]);
  return <Animated.View style={{ transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }}>{children}</Animated.View>;
};

type TouchProps = Omit<PressableProps, "children" | "style"> & { children: ReactNode; style?: StyleProp<ViewStyle>; outer?: StyleProp<ViewStyle>; depth?: number; haptic?: boolean };

/** Une surface qui s'enfonce sous le doigt, puis revient avec un léger ressort. */
export const Touch = ({ children, style, outer, depth = 0.96, haptic, onPress, ...props }: TouchProps) => {
  const still = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (toValue: number) => {
    if (!still) Animated.spring(scale, { toValue, speed: toValue < 1 ? 60 : 22, bounciness: toValue < 1 ? 0 : 9, useNativeDriver: true }).start();
  };
  return (
    <Animated.View style={[outer, { transform: [{ scale }] }]}>
      <Pressable
        {...props}
        onPressIn={() => to(depth)}
        onPressOut={() => to(1)}
        onPress={
          onPress
            ? (event) => {
                if (haptic && Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                onPress(event);
              }
            : undefined
        }
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};
