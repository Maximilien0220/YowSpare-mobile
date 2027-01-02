import { memo, useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "@/theme";

/** Sur le web, deux dégradés du même nom se confondent : chacun a donc le sien. */
const useGradientScope = () => useId().replace(/\W/g, "");

/**
 * Le fond lumineux que les surfaces de verre laissent deviner.
 * Des dégradés vectoriels suffisent : un vrai flou recalculé à chaque image ferait peiner les téléphones modestes.
 */
export const Backdrop = memo(function Backdrop() {
  const { isDark } = useTheme();
  const scope = useGradientScope();
  const strength = isDark ? 0.34 : 0.2;
  const glows = [
    { id: "bleu", color: "#2563EB", cx: "92%", cy: "24%", r: "62%", opacity: strength },
    { id: "violet", color: "#7C3AED", cx: "0%", cy: "56%", r: "58%", opacity: strength * 0.75 },
    { id: "ciel", color: "#0EA5E9", cx: "80%", cy: "96%", r: "56%", opacity: strength * 0.7 },
  ];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          {glows.map((glow) => (
            <RadialGradient key={glow.id} id={`${glow.id}${scope}`} cx={glow.cx} cy={glow.cy} rx={glow.r} ry="24%" fx={glow.cx} fy={glow.cy}>
              <Stop offset="0" stopColor={glow.color} stopOpacity={glow.opacity} />
              <Stop offset="0.5" stopColor={glow.color} stopOpacity={glow.opacity * 0.4} />
              <Stop offset="1" stopColor={glow.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {glows.map((glow) => <Rect key={glow.id} width="100%" height="100%" fill={`url(#${glow.id}${scope})`} />)}
      </Svg>
    </View>
  );
});

/** Le reflet en haut d'une surface de verre. */
export const Sheen = ({ strong }: { strong?: boolean }) => {
  const { isDark } = useTheme();
  const scope = useGradientScope();
  const opacity = strong ? 0.3 : isDark ? 0.07 : 0.5;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`reflet${scope}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={opacity} />
            <Stop offset={strong ? "0.55" : "0.4"} stopColor="#FFFFFF" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#reflet${scope})`} />
      </Svg>
    </View>
  );
};
