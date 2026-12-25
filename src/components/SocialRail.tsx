import React from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";

const SOCIAL_LINKS = [
  { name: "Instagram", href: "https://www.instagram.com/", color: "#c13584", icon: "instagram" },
  { name: "LinkedIn", href: "https://www.linkedin.com/", color: "#0a66c2", icon: "linkedin-in" },
  { name: "Facebook", href: "https://www.facebook.com/", color: "#1877f2", icon: "facebook-f" },
  { name: "YouTube", href: "https://www.youtube.com/", color: "#ff0000", icon: "youtube" },
  { name: "X / Twitter", href: "https://x.com/", color: "#111111", icon: "x-twitter" },
] as const;

/** Floating social buttons on the right edge. Same sizes as .social-rail in pacific_web. */
export function SocialRail() {
  return (
    <View style={styles.rail} pointerEvents="box-none">
      {SOCIAL_LINKS.map((link) => (
        <Pressable
          key={link.name}
          accessibilityRole="link"
          accessibilityLabel={`Open ${link.name}`}
          style={({ pressed }) => [
            styles.button,
            { borderColor: link.color },
            pressed && { backgroundColor: link.color },
          ]}
          onPress={() => void Linking.openURL(link.href)}
        >
          {({ pressed }) => (
            <FontAwesome6 name={link.icon} size={16} color={pressed ? "#ffffff" : link.color} />
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 12,
    justifyContent: "center",
    gap: 8,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#121212",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
});
