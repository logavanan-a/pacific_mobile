import React from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import { COLORS } from "../theme";
import type { MenuItem } from "../types";

const SOCIAL_LINKS = [
  { name: "Instagram", href: "https://www.instagram.com/", color: "#c13584", icon: "logo-instagram" as const, lib: "ion" as const },
  { name: "LinkedIn", href: "https://www.linkedin.com/", color: "#0a66c2", icon: "logo-linkedin" as const, lib: "ion" as const },
  { name: "Facebook", href: "https://www.facebook.com/", color: "#1877f2", icon: "logo-facebook" as const, lib: "ion" as const },
  { name: "YouTube", href: "https://www.youtube.com/", color: "#ff0000", icon: "logo-youtube" as const, lib: "ion" as const },
  { name: "X / Twitter", href: "https://x.com/", color: "#121212", icon: "twitter" as const, lib: "fa5" as const },
];

type Props = {
  menus: MenuItem[];
  onNavigateLink: (link?: string | null, label?: string) => void;
};

function sentenceCase(v: string): string {
  const lower = v.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function MobileFooter({ menus, onNavigateLink }: Props) {
  const visible = menus.filter((m) => m.slug !== "follow-us");
  return (
    <View style={styles.foot}>
      <Text style={styles.brand}>
        PACIFIC<Text style={{ color: COLORS.orange }}>.</Text>
      </Text>
      <Text style={styles.tagline}>
        Heavyweight clothes for days off. Made for wherever the day takes you.
      </Text>

      <View style={styles.cols}>
        {visible.map((menu) => (
          <View key={String(menu.id)} style={styles.col}>
            <Text style={styles.colTitle}>{menu.name}</Text>
            {(menu.sub_menus ?? []).map((item) => (
              <Pressable
                key={String(item.id)}
                onPress={() => onNavigateLink(item.app_link, item.name)}
              >
                <Text style={styles.link}>{sentenceCase(item.name)}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>

      <View style={styles.socialSection}>
        <Text style={styles.colTitle}>Follow us</Text>
        <View style={styles.socialRow}>
          {SOCIAL_LINKS.map((link) => (
            <Pressable
              key={link.name}
              accessibilityLabel={`Open ${link.name}`}
              style={({ pressed }) => [
                styles.socialBtn,
                { borderColor: link.color },
                pressed && { backgroundColor: link.color },
              ]}
              onPress={() => void Linking.openURL(link.href)}
            >
              {link.lib === "ion" ? (
                <Ionicons name={link.icon} size={18} color={link.color} />
              ) : (
                <FontAwesome5 name={link.icon} size={16} color={link.color} />
              )}
            </Pressable>
          ))}
        </View>
      </View>

      <Text style={styles.mark}>PACIFIC</Text>
      <Text style={styles.copy}>© PACIFIC. Take the long way home.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  foot: {
    marginTop: 18,
    paddingHorizontal: 18,
    paddingTop: 28,
    paddingBottom: 22,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    overflow: "hidden",
  },
  brand: { fontSize: 19, fontWeight: "800", color: COLORS.ink },
  tagline: { fontSize: 12.5, lineHeight: 18, color: COLORS.muted, marginBottom: 8 },
  cols: { flexDirection: "row", flexWrap: "wrap", rowGap: 18, columnGap: 12 },
  col: { width: "47%", gap: 6 },
  colTitle: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.ink,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  link: { fontSize: 12.5, color: COLORS.muted, lineHeight: 18 },
  socialSection: { marginTop: 10, gap: 10 },
  socialRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  socialBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  mark: {
    marginTop: 18,
    fontSize: 44,
    fontWeight: "800",
    letterSpacing: -2,
    textAlign: "center",
    color: COLORS.page,
  },
  copy: { fontSize: 11.5, color: COLORS.muted, textAlign: "center" },
});
