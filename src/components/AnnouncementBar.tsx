import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { EASE_OUT_EXPO, useReduceMotion } from "../motion";
import { COLORS } from "../theme";

/** Web: the .announcement bar. Shown only at the very top, and until the user closes it. */
export function AnnouncementBar({ atTop }: { atTop: boolean }) {
  const reduce = useReduceMotion();
  const [closed, setClosed] = useState(false);
  const [natural, setNatural] = useState<number | null>(null);
  const progress = useRef(new Animated.Value(1)).current;
  const visible = atTop && !closed;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: reduce ? 0 : 450,
      easing: EASE_OUT_EXPO,
      useNativeDriver: false,
    }).start();
  }, [visible, progress, reduce]);

  const height = natural == null ? undefined : progress.interpolate({ inputRange: [0, 1], outputRange: [0, natural] });

  return (
    <Animated.View style={[styles.clip, height ? { height } : null, { opacity: progress }]} pointerEvents={visible ? "auto" : "none"}>
      <View style={styles.bar} onLayout={(e) => natural == null && setNatural(e.nativeEvent.layout.height)}>
        <Text style={styles.text}>
          Free Shipping Sitewide on Every Order. <Text style={styles.strong}>Don&apos;t Miss Out!</Text>
        </Text>
        <Pressable style={styles.close} onPress={() => setClosed(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close announcement">
          <Ionicons name="close" size={14} color="#fff" />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden", backgroundColor: COLORS.ink },
  bar: { backgroundColor: COLORS.ink, paddingVertical: 7, paddingLeft: 30, paddingRight: 34, alignItems: "center", justifyContent: "center" },
  text: { color: "#fff", fontSize: 10.5, fontWeight: "500", letterSpacing: 0.2, textAlign: "center" },
  strong: { color: COLORS.gold, fontWeight: "700" },
  close: { position: "absolute", right: 10, top: 0, bottom: 0, width: 22, alignItems: "center", justifyContent: "center", opacity: 0.8 },
});
