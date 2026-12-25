import React, { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api, resolveImageUrl } from "../api";
import { Spinner } from "../components/Spinner";
import { RevealScrollView } from "../components/Reveal";
import { MAX_CONTENT_WIDTH, useResponsive } from "../responsive";
import { COLORS, formatInr } from "../theme";
import type { ProductSummary } from "../types";

type Props = {
  refreshKey: number;
  onOpenProduct: (slug: string) => void;
  onRemoveWish: (slug: string) => void;
};

export function WishlistScreen({ refreshKey, onOpenProduct, onRemoveWish }: Props) {
  const { cellWidth, railCardWidth } = useResponsive();
  const [wishlist, setWishlist] = useState<ProductSummary[]>([]);
  const [recent, setRecent] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.all([
      api.getWishlist().catch(() => []),
      api.getRecentlyViewed().catch(() => []),
    ])
      .then(([w, r]) => {
        if (!active) return;
        setWishlist(w);
        setRecent(r);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading) {
    return (
      <View style={styles.center}>
        <Spinner label="Loading saved items…" />
      </View>
    );
  }

  return (
    <RevealScrollView style={styles.container} contentContainerStyle={[styles.content, styles.contentMax]}>
      <Text style={styles.title}>Liked by you ({wishlist.length})</Text>
      {wishlist.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="heart-outline" size={32} color={COLORS.subtle} />
          <Text style={styles.emptyText}>Tap the heart icon on any product to save it here.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {wishlist.map((item) => (
            <Pressable
              key={item.product_slug}
              style={[styles.card, { width: cellWidth }]}
              onPress={() => onOpenProduct(item.product_slug)}
            >
              <View style={styles.imgWrap}>
                {item.image_url ? (
                  <Image
                    source={{ uri: resolveImageUrl(item.image_url) }}
                    style={styles.img}
                    resizeMode="cover"
                  />
                ) : null}
                <Pressable
                  style={styles.heartBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    onRemoveWish(item.product_slug);
                  }}
                >
                  <Ionicons name="heart" size={18} color={COLORS.red} />
                </Pressable>
              </View>
              <Text style={styles.name} numberOfLines={2}>
                {item.product_name}
              </Text>
              <Text style={styles.price}>{formatInr(item.price)}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <Text style={[styles.title, { marginTop: 18 }]}>Recently viewed ({recent.length})</Text>
      {recent.length === 0 ? (
        <Text style={styles.emptySub}>Products you view will appear here.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {recent.map((item) => (
            <Pressable
              key={item.product_slug}
              style={[styles.recentCard, { width: railCardWidth }]}
              onPress={() => onOpenProduct(item.product_slug)}
            >
              <View style={styles.imgWrap}>
                {item.image_url ? (
                  <Image
                    source={{ uri: resolveImageUrl(item.image_url) }}
                    style={styles.img}
                    resizeMode="cover"
                  />
                ) : null}
              </View>
              <Text style={styles.name} numberOfLines={1}>
                {item.product_name}
              </Text>
              <Text style={styles.price}>{formatInr(item.price)}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </RevealScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.page,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.page,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.ink,
  },
  emptyCard: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 36,
    paddingHorizontal: 20,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    fontSize: 13.5,
    color: COLORS.muted,
    textAlign: "center",
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.muted,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -6,
  },
  contentMax: { width: "100%", maxWidth: MAX_CONTENT_WIDTH, alignSelf: "center" },
  card: {
    paddingHorizontal: 6,
    marginBottom: 16,
    gap: 4,
  },
  recentCard: {
    width: 148,
    gap: 4,
  },
  rail: {
    gap: 12,
  },
  imgWrap: {
    position: "relative",
    aspectRatio: 3 / 4,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#e6e3dd",
  },
  img: {
    width: "100%",
    height: "100%",
  },
  heartBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    marginTop: 4,
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.ink,
  },
  price: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.ink,
  },
});
