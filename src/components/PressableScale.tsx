import React, { useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { EASE_OUT_EXPO, useReduceMotion } from "../motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
  /** Light sweep across the control on press (web: .ms-sheen). */
  sheen?: boolean;
  /** Scale while pressed; the web uses a small press effect. */
  pressedScale?: number;
};

/** Press feedback: springy scale-down, plus an optional sheen sweep. */
export function PressableScale({ style, sheen, pressedScale = 0.97, children, onPressIn, onPressOut, ...rest }: Props) {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const sweep = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);

  const to = (v: number) =>
    Animated.spring(scale, { toValue: v, speed: 40, bounciness: 8, useNativeDriver: true }).start();

  return (
    <AnimatedPressable
      {...rest}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      onPressIn={(e) => {
        onPressIn?.(e);
        if (reduce) return;
        to(pressedScale);
        if (sheen) {
          sweep.setValue(0);
          Animated.timing(sweep, { toValue: 1, duration: 700, easing: EASE_OUT_EXPO, useNativeDriver: true }).start();
        }
      }}
      onPressOut={(e) => {
        onPressOut?.(e);
        if (!reduce) to(1);
      }}
      style={[style, sheen ? { overflow: "hidden" } : null, { transform: [{ scale }] }]}
    >
      {children as React.ReactNode}
      {sheen && !reduce ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sheen,
            { transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-w * 0.6, w * 1.2] }) }, { skewX: "-20deg" }] },
          ]}
        />
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  sheen: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: "40%",
    backgroundColor: "rgba(255,255,255,0.28)",
  },
});
