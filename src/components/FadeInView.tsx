import React from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { Reveal } from "./Reveal";

type Props = {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
};

/** Kept for existing call sites: a fade-up Reveal. */
export function FadeInView({ children, delay = 0, duration = 700, style }: Props) {
  return (
    <Reveal variant="fade-up" delay={delay} duration={duration} style={style}>
      {children}
    </Reveal>
  );
}
