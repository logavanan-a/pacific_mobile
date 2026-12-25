import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../theme";

export function Spinner({ label, size = "large" }: { label?: string; size?: "small" | "large" }) {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size={size} color={COLORS.ink} />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 36,
    gap: 10,
  },
  label: {
    fontSize: 13,
    color: COLORS.muted,
  },
});
