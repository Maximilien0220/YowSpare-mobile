import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { createStyles, useTheme, type Colors } from "@/theme";
import { Text } from "./kit";

/** Couleurs des graphiques du site. */
export const SERIES = ["#2563EB", "#F59E0B", "#10B981", "#8B5CF6"];
const LOW = "#F59E0B";
const MIN = "#EF4444";
const HEIGHT = 130;

/** Courbe des mouvements par jour. */
export const TrendChart = ({ values, labels, description }: { values: number[]; labels: string[]; description: string }) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const top = Math.max(2, ...values);
  const x = (index: number) => (index / Math.max(1, values.length - 1)) * width;
  const y = (value: number) => HEIGHT - 4 - (value / top) * (HEIGHT - 12);
  const line = values.map((value, index) => `${index ? "L" : "M"}${x(index).toFixed(1)} ${y(value).toFixed(1)}`).join(" ");
  return (
    <View style={styles.chart} accessible accessibilityLabel={description}>
      <View style={styles.axis}>
        {[top, top / 2, 0].map((value) => (
          <Text key={value} variant="small" tone="muted" style={styles.tick}>{Number.isInteger(value) ? value : ""}</Text>
        ))}
      </View>
      <View style={styles.plot}>
        <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height: HEIGHT }}>
          {width ? (
            <Svg width={width} height={HEIGHT}>
              {[0, 0.5, 1].map((share) => (
                <Line key={share} x1={0} x2={width} y1={y(top * share)} y2={y(top * share)} stroke={colors.line} strokeWidth={1} />
              ))}
              <Path d={`${line} L${width} ${y(0)} L0 ${y(0)} Z`} fill={SERIES[0]} fillOpacity={0.16} />
              <Path d={line} stroke={SERIES[0]} strokeWidth={2.5} strokeLinejoin="round" fill="none" />
            </Svg>
          ) : null}
        </View>
        <View style={styles.labels}>
          {labels.map((label) => <Text key={label} variant="small" tone="muted" style={styles.tick}>{label}</Text>)}
        </View>
      </View>
    </View>
  );
};

const Growing = ({ share, color }: { share: number; color: string }) => {
  const progress = useRef(new Animated.Value(0)).current;
  const styles = useStyles();
  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [progress]);
  return <Animated.View style={[styles.column, { backgroundColor: color, height: progress.interpolate({ inputRange: [0, 1], outputRange: [2, Math.max(2, share * (HEIGHT - 8))] }) }]} />;
};

/** Stock et seuil minimal, côte à côte, pour les pièces les plus basses. */
export const LowStockChart = ({ rows, quantityLabel, minLabel }: { rows: { id: string; label: string; quantity: number; min: number }[]; quantityLabel: string; minLabel: string }) => {
  const styles = useStyles();
  const top = Math.max(1, ...rows.flatMap((row) => [row.quantity, row.min]));
  return (
    <View style={styles.bars}>
      <View style={styles.columns}>
        {rows.map((row) => (
          <View key={row.id} style={styles.group} accessible accessibilityLabel={`${row.label}, ${quantityLabel} ${row.quantity}, ${minLabel} ${row.min}`}>
            <View style={styles.pair}>
              <Growing share={row.quantity / top} color={LOW} />
              <Growing share={row.min / top} color={MIN} />
            </View>
            <Text variant="small" tone="muted" numberOfLines={1} style={styles.tick}>{row.label}</Text>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <Key color={LOW} label={quantityLabel} />
        <Key color={MIN} label={minLabel} />
      </View>
    </View>
  );
};

const Key = ({ color, label }: { color: string; label: string }) => {
  const styles = useStyles();
  return (
    <View style={styles.key}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="small" tone="muted">{label}</Text>
    </View>
  );
};

/** Anneau de répartition, avec le détail à côté. */
export const ShareChart = ({ parts }: { parts: { label: string; value: number }[] }) => {
  const styles = useStyles();
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const radius = 38;
  const around = 2 * Math.PI * radius;
  let before = 0;
  return (
    <View style={styles.share}>
      <Svg width={100} height={100}>
        {parts.map((part, index) => {
          const length = (part.value / total) * around;
          const arc = <Circle key={part.label} cx={50} cy={50} r={radius} fill="none" stroke={SERIES[index % SERIES.length]} strokeWidth={20} strokeDasharray={`${length} ${around - length}`} strokeDashoffset={-before} transform="rotate(-90 50 50)" />;
          before += length;
          return arc;
        })}
      </Svg>
      <View style={styles.shareText}>
        {parts.map((part, index) => (
          <View key={part.label} style={styles.shareRow}>
            <Key color={SERIES[index % SERIES.length]!} label={part.label} />
            <Text variant="small" style={styles.shareValue}>{`${part.value} (${Math.round((part.value / total) * 100)} %)`}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const useStyles = createStyles((_: Colors) =>
  StyleSheet.create({
    chart: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8 },
    axis: { width: 22, height: HEIGHT, justifyContent: "space-between", alignItems: "flex-end" },
    plot: { flex: 1 },
    labels: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
    tick: { fontSize: 12, lineHeight: 15 },
    bars: { paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8, gap: 12 },
    columns: { flexDirection: "row", gap: 8 },
    group: { flex: 1, minWidth: 0, alignItems: "center", gap: 6 },
    pair: { height: HEIGHT, flexDirection: "row", alignItems: "flex-end", gap: 3 },
    column: { width: 16, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
    legend: { flexDirection: "row", gap: 18 },
    key: { flexDirection: "row", alignItems: "center", gap: 7 },
    dot: { width: 10, height: 10, borderRadius: 5 },
    share: { flexDirection: "row", alignItems: "center", gap: 20, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8 },
    shareText: { flex: 1, gap: 8 },
    shareRow: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
    shareValue: { fontFamily: "Roboto-Medium" },
  }),
);
