import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { extractCategoryName, extractProductImage, extractProductPrice } from "../api";
import { COLORS, formatInr } from "../theme";
import { PressableScale } from "./PressableScale";
import type { Product } from "../types";

type Props = {
  product: Product;
  liked: boolean;
  onPress: (slug: string) => void;
  onToggleLike: (product: Product) => void;
  width?: number;
};

export function ProductCard({ product, liked, onPress, onToggleLike, width }: Props) {
  const { price, mrp, discount } = extractProductPrice(product);
  const imageUrl = extractProductImage(product);
  const category = extractCategoryName(product);

  return (
    <PressableScale
      pressedScale={0.975}
      style={[styles.card, width ? { width } : undefined]}
      onPress={() => onPress(product.slug)}
    >
      <View style={styles.imageWrap}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder} />
        )}
        {discount > 0 ? (
          <View style={[styles.badge, styles.saleBadge]}>
            <Text style={styles.badgeText}>{discount}% OFF</Text>
          </View>
        ) : product.is_new_arrival ? (
          <View style={[styles.badge, styles.newBadge]}>
            <Text style={styles.badgeText}>NEW IN</Text>
          </View>
        ) : null}
        <Pressable
          style={styles.heartBtn}
          hitSlop={8}
          onPress={(e) => {
            e.stopPropagation();
            onToggleLike(product);
          }}
        >
          <Ionicons
            name={liked ? "heart" : "heart-outline"}
            size={18}
            color={liked ? COLORS.red : COLORS.inkSoft}
          />
        </Pressable>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {product.name}
      </Text>
      {discount > 0 ? (
        <Text style={styles.discountText}>{discount}% OFF</Text>
      ) : null}
      <View style={styles.priceRow}>
        {mrp > price ? <Text style={styles.mrp}>{formatInr(mrp)}</Text> : null}
        <Text style={styles.price}>{formatInr(price)}</Text>
      </View>
      {category ? (
        <Text style={styles.meta} numberOfLines={1}>
          {category} · Free shipping
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: 4,
  },
  imageWrap: {
    position: "relative",
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#eae7e1",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    backgroundColor: "#e6e3dd",
  },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  saleBadge: {
    backgroundColor: COLORS.red,
  },
  newBadge: {
    backgroundColor: COLORS.green,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  heartBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginTop: 4,
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.ink,
    lineHeight: 17,
  },
  discountText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.green,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  mrp: {
    fontSize: 11.5,
    color: COLORS.subtle,
    textDecorationLine: "line-through",
  },
  price: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.ink,
  },
  meta: {
    fontSize: 11,
    color: COLORS.muted,
  },
});
