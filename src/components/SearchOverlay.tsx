import React, { useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api, extractProductImage, extractProductPrice } from "../api";
import { Spinner } from "./Spinner";
import { COLORS, formatInr } from "../theme";
import type { Product } from "../types";

type Props = {
  visible: boolean;
  onClose: () => void;
  onOpenProduct: (slug: string) => void;
};

export function SearchOverlay({ visible, onClose, onOpenProduct }: Props) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 260);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setLoading(true);
    void api
      .getProducts({
        q: debounced || undefined,
        limit: 24,
      })
      .then((res) => {
        if (active) setItems(res.items);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, debounced]);

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Top bar: ←  [ Search...  🔍 ] */}
        <View style={styles.topBar}>
          <Pressable onPress={onClose} style={styles.backBtn} hitSlop={10}>
            <Ionicons name="arrow-back" size={22} color={COLORS.ink} />
          </Pressable>
          <View style={styles.searchPill}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search..."
              placeholderTextColor={COLORS.subtle}
              autoFocus
              style={styles.input}
            />
            {query ? (
              <Pressable onPress={() => setQuery("")} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={COLORS.subtle} />
              </Pressable>
            ) : (
              <Ionicons name="search-outline" size={20} color={COLORS.inkSoft} />
            )}
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {loading ? (
            <Spinner label="Searching…" />
          ) : items.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No products found for “{debounced}”</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {items.map((item) => {
                const { price, mrp, discount } = extractProductPrice(item);
                const img = extractProductImage(item);
                const codeLabel = (item.product_code || item.name).toUpperCase();
                return (
                  <Pressable
                    key={item.slug}
                    style={styles.cell}
                    onPress={() => {
                      onClose();
                      onOpenProduct(item.slug);
                    }}
                  >
                    <View style={styles.imgWrap}>
                      {img ? (
                        <Image source={{ uri: img }} style={styles.img} resizeMode="cover" />
                      ) : (
                        <View style={styles.imgPlaceholder} />
                      )}
                      {discount > 0 ? (
                        <View style={styles.ribbon}>
                          <Text style={styles.ribbonText}>{discount}% OFF</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.meta}>
                      <Text style={styles.code} numberOfLines={1}>
                        {codeLabel}
                      </Text>
                      <View style={styles.priceRow}>
                        <Text style={styles.price}>{formatInr(price)}</Text>
                        {mrp > price ? (
                          <Text style={styles.mrp}>{formatInr(mrp)}</Text>
                        ) : null}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: "#efece8",
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  searchPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#f0efed",
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  cell: {
    width: "50%",
    borderBottomWidth: 1,
    borderBottomColor: "#efece8",
    backgroundColor: COLORS.surface,
  },
  imgWrap: {
    position: "relative",
    width: "100%",
    aspectRatio: 3 / 4,
    backgroundColor: "#ecebe8",
    overflow: "hidden",
  },
  img: {
    width: "100%",
    height: "100%",
  },
  imgPlaceholder: {
    flex: 1,
    backgroundColor: "#e6e4e0",
  },
  ribbon: {
    position: "absolute",
    top: 10,
    left: 0,
    backgroundColor: "#d63b32",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  ribbonText: {
    color: "#ffffff",
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  meta: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 3,
  },
  code: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.ink,
    letterSpacing: 0.2,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  price: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.ink,
  },
  mrp: {
    fontSize: 12,
    color: COLORS.subtle,
    textDecorationLine: "line-through",
  },
  empty: {
    paddingVertical: 60,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.muted,
  },
});
