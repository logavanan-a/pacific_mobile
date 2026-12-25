import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useReduceMotion } from "../motion";

/** Shimmer placeholder (web: .sk-pic / .sk-line with ms-shimmer). */
export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;
  const [w, setW] = React.useState(0);

  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1400, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [reduce, t]);

  return (
    <View style={[styles.base, style]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {!reduce && w > 0 ? (
        <Animated.View
          style={[styles.bar, { transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-w, w] }) }] }]}
        />
      ) : null}
    </View>
  );
}

export function ProductGridSkeleton({ columns, count = 8, gutter = 5 }: { columns: number; count?: number; gutter?: number }) {
  return (
    <View style={[styles.grid, { marginHorizontal: -gutter }]} accessibilityLabel="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: `${100 / columns}%`, paddingHorizontal: gutter, marginBottom: 16 }}>
          <Skeleton style={{ aspectRatio: 3 / 4, borderRadius: 12 }} />
          <Skeleton style={{ height: 12, marginTop: 10, width: "85%", borderRadius: 6 }} />
          <Skeleton style={{ height: 12, marginTop: 6, width: "45%", borderRadius: 6 }} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: "#eae7e1", overflow: "hidden" },
  bar: { ...StyleSheet.absoluteFill, width: "60%", backgroundColor: "rgba(255,255,255,0.55)" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
});
