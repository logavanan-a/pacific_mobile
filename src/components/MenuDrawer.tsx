import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../theme";
import type { MenuItem } from "../types";

type Props = {
  visible: boolean;
  menus: MenuItem[];
  onClose: () => void;
  onNavigateLink: (link?: string | null, label?: string) => void;
};

export function MenuDrawer({ visible, menus, onClose, onNavigateLink }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.top}>
          <Text style={styles.brand}>
            PACIFIC<Text style={{ color: COLORS.orange }}>.</Text>
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
            <Ionicons name="close" size={24} color={COLORS.ink} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {menus.map((menu) => {
            const id = String(menu.id);
            const children = menu.sub_menus ?? [];
            const hasChildren = children.length > 0;
            const isOpen = expanded.has(id);

            return (
              <View key={id} style={styles.group}>
                <Pressable
                  style={styles.parentRow}
                  onPress={() => {
                    if (hasChildren) {
                      toggle(id);
                    } else {
                      onNavigateLink(menu.app_link, menu.name);
                      onClose();
                    }
                  }}
                >
                  <Text style={styles.parentText}>{menu.name}</Text>
                  {hasChildren ? (
                    <Ionicons
                      name={isOpen ? "chevron-up" : "chevron-down"}
                      size={18}
                      color={COLORS.muted}
                    />
                  ) : null}
                </Pressable>

                {hasChildren && isOpen && (
                  <View style={styles.subList}>
                    {children.map((sub) => (
                      <Pressable
                        key={String(sub.id)}
                        style={styles.subRow}
                        onPress={() => {
                          onNavigateLink(sub.app_link, sub.name);
                          onClose();
                        }}
                      >
                        <Text style={styles.subText}>{sub.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
          <Text style={styles.note}>Take the long way home.</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.page },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brand: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  closeBtn: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  content: { padding: 20, gap: 4, paddingBottom: 40 },
  group: { borderBottomWidth: 1, borderBottomColor: "#e6e2dc" },
  parentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  parentText: { fontSize: 18, fontWeight: "700", color: COLORS.ink, letterSpacing: -0.3 },
  subList: { paddingLeft: 14, paddingBottom: 10, gap: 6 },
  subRow: { paddingVertical: 6 },
  subText: { fontSize: 14, fontWeight: "500", color: COLORS.muted },
  note: { marginTop: 22, fontSize: 13, color: COLORS.muted },
});
