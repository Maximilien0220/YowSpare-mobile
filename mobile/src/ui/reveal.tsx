import { useEffect, useRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from "react-native";

const SMOOTH = Easing.bezier(0.2, 0.7, 0.2, 1);

/** L'apparition du site : l'élément monte doucement, sauf si la personne a demandé moins d'animations. */
export const Reveal = ({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) => {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let animation: Animated.CompositeAnimation | undefined;
    let stopped = false;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduced) => {
        if (stopped) return;
        if (reduced) return progress.setValue(1);
        animation = Animated.timing(progress, { toValue: 1, duration: 600, delay, easing: SMOOTH, useNativeDriver: true });
        animation.start();
      });
    return () => {
      stopped = true;
      animation?.stop();
    };
  }, [progress, delay]);
  return (
    <Animated.View style={[{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }, style]}>
      {children}
    </Animated.View>
  );
};

/** Le léger flottement du visuel d'accueil du site. */
export const Floating = ({ children }: { children: ReactNode }) => {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let animation: Animated.CompositeAnimation | undefined;
    let stopped = false;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduced) => {
        if (reduced || stopped) return;
        const move = (toValue: number) => Animated.timing(progress, { toValue, duration: 3_000, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
        animation = Animated.loop(Animated.sequence([move(1), move(0)]));
        animation.start();
      });
    return () => {
      stopped = true;
      animation?.stop();
    };
  }, [progress]);
  return <Animated.View style={{ transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }}>{children}</Animated.View>;
};
