import { reportScroll } from "../scrollState";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  api,
  extractCategoryName,
  extractProductImage,
  extractProductPrice,
  resolveImageUrl,
} from "../api";
import { FadeInView } from "../components/FadeInView";
import { MobileFooter } from "../components/MobileFooter";
import { ProductCard } from "../components/ProductCard";
import { Spinner } from "../components/Spinner";
import { COLORS, formatInr } from "../theme";
import type { Category, MenuItem, Product, Review } from "../types";

type Props = {
  likedSlugs: Set<string>;
  footerMenus: MenuItem[];
  onOpenProduct: (slug: string) => void;
  onOpenSearch: () => void;
  onToggleLike: (product: Product) => void;
  onNavigateLink: (link?: string | null, label?: string) => void;
  onNavigateShop: (preset?: { category?: string; newArrival?: boolean; sale?: boolean }) => void;
};

const WORD = ["P", "A", "C", "I", "F", "I", "C"];

function MarqueeBand() {
  const tx = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(tx, {
        toValue: -380,
        duration: 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [tx]);

  return (
    <View style={styles.marqueeWrap}>
      <Animated.View style={[styles.marqueeTrack, { transform: [{ translateX: tx }] }]}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.marqueeItem}>
            <Text style={styles.marqueeWord}>PACIFIC</Text>
            <Text style={styles.marqueeDot}>●</Text>
            <Text style={styles.marqueeSub}>NEW DROP</Text>
            <Text style={styles.marqueeDot}>●</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

export function HomeScreen({
  likedSlugs,
  footerMenus,
  onOpenProduct,
  onOpenSearch,
  onToggleLike,
  onNavigateLink,
  onNavigateShop,
}: Props) {
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [saleItems, setSaleItems] = useState<Product[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroIdx, setHeroIdx] = useState(0);

  // Subtle floating animation for hero fan cards matching web Show.tsx
  const floatAnim = useRef(new Animated.Value(0)).current;
  const swapOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [floatAnim]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      api.getProducts({ new_arrival: true, limit: 8 }),
      api.getProducts({ sale: true, limit: 8 }),
      api.getProducts({ limit: 12 }),
      api.getCategories(),
      api.getFeaturedReviews(),
    ])
      .then(([na, sale, feat, cats, revs]) => {
        if (!active) return;
        setNewArrivals(na.items);
        setSaleItems(sale.items);
        setFeatured(feat.items);
        setCategories(
          cats.filter((c) => !/accessor|sunglass|perfume|sock|innerwear/i.test(c.name)).slice(0, 10),
        );
        setReviews(revs.slice(0, 6));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const showcaseItems = newArrivals.length >= 3 ? newArrivals : featured.slice(0, 5);
  const activeHero = showcaseItems[heroIdx % Math.max(1, showcaseItems.length)];

  const switchHero = (nextIdx: number) => {
    if (!showcaseItems.length) return;
    const wrapped = (nextIdx + showcaseItems.length) % showcaseItems.length;
    Animated.timing(swapOpacity, {
      toValue: 0.35,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
      setHeroIdx(wrapped);
      Animated.timing(swapOpacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }).start();
    });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Spinner size="large" label="Loading PACIFIC…" />
      </View>
    );
  }

  const floatUp = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const floatDown = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });

  const heroInfo = activeHero ? extractProductPrice(activeHero) : null;
  const heroImg = activeHero ? extractProductImage(activeHero) : "";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      scrollEventThrottle={32}
      onScroll={(e) => reportScroll(e.nativeEvent.contentOffset.y)}
    >
      {/* 1. PACIFIC Kinetic Hero matching web Show.tsx */}
      <FadeInView delay={0}>
        <View style={styles.wordHero}>
          <View style={styles.fanRow}>
            {showcaseItems.slice(0, 3).map((item, i) => {
              const img = extractProductImage(item);
              return (
                <Animated.View
                  key={item.slug}
                  style={[
                    styles.fanCard,
                    i === 0 && styles.fanLeft,
                    i === 1 && styles.fanCenter,
                    i === 2 && styles.fanRight,
                    { transform: [{ translateY: i === 1 ? floatUp : floatDown }, { rotate: i === 0 ? "-7deg" : i === 2 ? "7deg" : "0deg" }] },
                  ]}
                >
                  <Pressable style={styles.fanInner} onPress={() => onOpenProduct(item.slug)}>
                    {img ? <Image source={{ uri: img }} style={styles.fanImg} resizeMode="cover" /> : null}
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>

          <View style={styles.wordRow}>
            {WORD.map((ch, idx) => (
              <Text key={`${ch}-${idx}`} style={styles.bigLetter}>
                {ch}
              </Text>
            ))}
          </View>
          <Text style={styles.wordTagline}>Heavyweight clothes for days off.</Text>
        </View>
      </FadeInView>

      {/* 2. Interactive Showcase Stack (matching web hero photo → slider pill → product card) */}
      {activeHero && heroInfo && (
        <FadeInView delay={80} style={styles.showcaseStack}>
          {/* Full-width Hero Photo */}
          <Animated.View style={[styles.showcaseHeroFrame, { opacity: swapOpacity }]}>
            <Pressable style={styles.showcaseImgWrap} onPress={() => onOpenProduct(activeHero.slug)}>
              {heroImg ? (
                <Image source={{ uri: heroImg }} style={styles.showcaseImg} resizeMode="cover" />
              ) : null}
              {heroInfo.discount > 0 ? (
                <View style={styles.showcaseBadgeRed}>
                  <Text style={styles.badgeWhite}>{heroInfo.discount}% OFF</Text>
                </View>
              ) : activeHero.is_new_arrival ? (
                <View style={styles.showcaseBadgeGreen}>
                  <Text style={styles.badgeWhite}>NEW IN</Text>
                </View>
              ) : null}
            </Pressable>
          </Animated.View>

          {/* Centered Pill Slider right after the hero image */}
          <View style={styles.switchPill}>
            <Pressable style={styles.arrowBtn} onPress={() => switchHero(heroIdx - 1)}>
              <Ionicons name="chevron-back" size={16} color={COLORS.ink} />
            </Pressable>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbRow}
            >
              {showcaseItems.slice(0, 6).map((item, idx) => {
                const thumb = extractProductImage(item);
                const active = idx === heroIdx % showcaseItems.length;
                return (
                  <Pressable
                    key={item.slug}
                    onPress={() => switchHero(idx)}
                    style={[styles.thumb, active && styles.thumbActive]}
                  >
                    {thumb ? <Image source={{ uri: thumb }} style={styles.thumbImg} resizeMode="cover" /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable style={styles.arrowBtn} onPress={() => switchHero(heroIdx + 1)}>
              <Ionicons name="chevron-forward" size={16} color={COLORS.ink} />
            </Pressable>
          </View>

          {/* Full-width Product Card with 50/50 actions */}
          <Animated.View style={[styles.showcaseCard, { opacity: swapOpacity }]}>
            <Text style={styles.showcaseEyebrow}>
              {extractCategoryName(activeHero) || "Featured"} · New this week
            </Text>
            <Text style={styles.showcaseName} numberOfLines={2}>
              {activeHero.name.toUpperCase()}
            </Text>
            <View style={styles.priceRow}>
              {heroInfo.mrp > heroInfo.price && (
                <Text style={styles.mrpText}>{formatInr(heroInfo.mrp)}</Text>
              )}
              <Text style={styles.priceText}>{formatInr(heroInfo.price)}</Text>
              {heroInfo.discount > 0 && (
                <View style={styles.offPill}>
                  <Text style={styles.offPillText}>{heroInfo.discount}% OFF</Text>
                </View>
              )}
              <Text style={styles.taxNote}>Incl. of all taxes</Text>
            </View>
            {activeHero.product_code ? (
              <Text style={styles.showcaseSku}>SKU: {activeHero.product_code}</Text>
            ) : null}

            <View style={styles.actionRow}>
              <Pressable
                style={[styles.actionBtn, styles.actionBtnPrimary]}
                onPress={() => onOpenProduct(activeHero.slug)}
              >
                <Text style={styles.actionBtnPrimaryText}>SHOP NOW</Text>
                <Ionicons name="bag-outline" size={14} color="#fff" />
              </Pressable>
              <Pressable
                style={[styles.actionBtn, styles.actionBtnOutline]}
                onPress={() => onOpenProduct(activeHero.slug)}
              >
                <Text style={styles.actionBtnOutlineText}>SIZE CHART</Text>
              </Pressable>
            </View>
          </Animated.View>
        </FadeInView>
      )}

      {/* 3. Infinite Scrolling Marquee Band */}
      <MarqueeBand />

      {/* 4. Quick Search Shortcut */}
      <Pressable style={styles.searchBar} onPress={onOpenSearch}>
        <Ionicons name="search" size={17} color={COLORS.muted} />
        <Text style={styles.searchPlaceholder}>Search shirts, polos, hoodies, colors…</Text>
      </Pressable>

      {/* 5. Categories */}
      {categories.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
            {categories.map((cat) => (
              <Pressable
                key={cat.slug}
                style={styles.catPill}
                onPress={() => onNavigateShop({ category: cat.slug })}
              >
                <Text style={styles.catPillText}>{cat.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* 6. New Arrivals */}
      {newArrivals.length > 0 && (
        <FadeInView delay={90} style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>New Arrivals</Text>
            <Pressable onPress={() => onNavigateShop({ newArrival: true })}>
              <Text style={styles.seeAll}>See all →</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {newArrivals.map((item) => (
              <ProductCard
                key={item.slug}
                product={item}
                width={156}
                liked={likedSlugs.has(item.slug)}
                onPress={onOpenProduct}
                onToggleLike={onToggleLike}
              />
            ))}
          </ScrollView>
        </FadeInView>
      )}

      {/* 7. Offers & Sale */}
      {saleItems.length > 0 && (
        <FadeInView delay={140} style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Offers &amp; Sale</Text>
            <Pressable onPress={() => onNavigateShop({ sale: true })}>
              <Text style={styles.seeAll}>See all →</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {saleItems.map((item) => (
              <ProductCard
                key={item.slug}
                product={item}
                width={156}
                liked={likedSlugs.has(item.slug)}
                onPress={onOpenProduct}
                onToggleLike={onToggleLike}
              />
            ))}
          </ScrollView>
        </FadeInView>
      )}

      {/* 8. Field Notes / 001 Editorial Gallery (matching web full-height horizontal cards) */}
      <FadeInView delay={170} style={styles.section}>
        <View style={styles.fieldHeader}>
          <Text style={styles.fieldKick}>Field notes / 001</Text>
          <Text style={styles.fieldTitle}>Out for the day.</Text>
          <Text style={styles.fieldSub}>
            Easy layers, heavyweight favourites, and the pieces that make the long way home worthwhile.
          </Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fieldRail}>
          {featured.slice(0, 6).map((item, idx) => {
            const img = extractProductImage(item);
            const info = extractProductPrice(item);
            return (
              <Pressable
                key={item.slug}
                style={styles.fieldCard}
                onPress={() => onOpenProduct(item.slug)}
              >
                <View style={styles.fieldNoBadge}>
                  <Text style={styles.fieldNoText}>{String(idx + 1).padStart(2, "0")}</Text>
                </View>
                <View style={styles.fieldPic}>
                  {img ? <Image source={{ uri: img }} style={styles.fieldThumbImg} resizeMode="cover" /> : null}
                </View>
                <View style={styles.fieldMeta}>
                  <Text style={styles.fieldName} numberOfLines={2}>{item.name}</Text>
                  <Text style={styles.fieldPrice}>{formatInr(info.price)}</Text>
                </View>
                <Text style={styles.fieldCat}>{extractCategoryName(item) || "Apparel"}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </FadeInView>

      {/* 9. Explore Collection Grid */}
      {featured.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Explore Collection</Text>
            <Pressable onPress={() => onNavigateShop({})}>
              <Text style={styles.seeAll}>View all →</Text>
            </Pressable>
          </View>
          <View style={styles.grid}>
            {featured.map((item) => (
              <View key={item.slug} style={styles.gridCell}>
                <ProductCard
                  product={item}
                  liked={likedSlugs.has(item.slug)}
                  onPress={onOpenProduct}
                  onToggleLike={onToggleLike}
                />
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 10. Real Customer Reviews */}
      {reviews.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Good words. Good people.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {reviews.map((rev) => (
              <View key={rev.id} style={styles.reviewCard}>
                {rev.image_url ? (
                  <Image
                    source={{ uri: resolveImageUrl(rev.image_url) }}
                    style={styles.reviewImg}
                    resizeMode="cover"
                  />
                ) : null}
                <Text style={styles.stars}>{"★".repeat(Math.max(1, rev.rating || 5))}</Text>
                <Text style={styles.reviewBody} numberOfLines={4}>
                  “{rev.body}”
                </Text>
                <Text style={styles.reviewAuthor} numberOfLines={1}>
                  {rev.reviewer_name}
                  {rev.product_name ? ` · ${rev.product_name}` : ""}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* 11. Dynamic Website Footer */}
      {footerMenus.length > 0 && (
        <MobileFooter menus={footerMenus} onNavigateLink={onNavigateLink} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.page },
  container: { flex: 1, backgroundColor: COLORS.page },
  content: { padding: 14, paddingBottom: 24, gap: 18 },

  wordHero: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingTop: 18,
    paddingBottom: 16,
    paddingHorizontal: 14,
    alignItems: "center",
    overflow: "hidden",
    gap: 8,
  },
  fanRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: -14,
  },
  fanCard: {
    width: 92,
    aspectRatio: 3 / 4,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#e8e4dc",
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  fanLeft: { marginRight: -16, zIndex: 1 },
  fanCenter: { width: 108, zIndex: 3 },
  fanRight: { marginLeft: -16, zIndex: 2 },
  fanInner: { width: "100%", height: "100%" },
  fanImg: { width: "100%", height: "100%" },
  wordRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 2, zIndex: 4 },
  bigLetter: {
    fontSize: 44,
    fontWeight: "900",
    letterSpacing: -2,
    color: COLORS.ink,
    lineHeight: 46,
  },
  wordTagline: { fontSize: 12.5, color: COLORS.muted, fontWeight: "500" },

  showcaseStack: { gap: 12 },
  showcaseHeroFrame: {
    width: "100%",
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#e8e4dc",
  },
  showcaseImgWrap: {
    position: "relative",
    width: "100%",
    aspectRatio: 4 / 5,
    overflow: "hidden",
    backgroundColor: "#e8e4dc",
  },
  showcaseImg: { width: "100%", height: "100%" },
  showcaseBadgeRed: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: COLORS.red,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  showcaseBadgeGreen: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: COLORS.green,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeWhite: { color: "#fff", fontSize: 10, fontWeight: "700", letterSpacing: 0.4 },
  switchPill: {
    alignSelf: "center",
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.96)",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  arrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
  },
  thumbRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  thumb: { width: 34, height: 42, borderRadius: 8, overflow: "hidden", opacity: 0.5 },
  thumbActive: { opacity: 1, borderWidth: 1.5, borderColor: COLORS.ink },
  showcaseCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 6,
  },
  showcaseEyebrow: { fontSize: 12, color: COLORS.muted, fontWeight: "500" },
  showcaseName: { fontSize: 17, fontWeight: "800", color: COLORS.ink, lineHeight: 22, letterSpacing: -0.3 },
  priceRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", gap: 8, marginTop: 2 },
  mrpText: { fontSize: 13, color: COLORS.subtle, textDecorationLine: "line-through" },
  priceText: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  offPill: { backgroundColor: "#fee2e2", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  offPillText: { fontSize: 10, fontWeight: "700", color: "#b91c1c" },
  taxNote: { fontSize: 11.5, color: COLORS.muted },
  showcaseSku: { fontSize: 11, color: COLORS.muted, letterSpacing: 0.4, marginBottom: 4 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 8, width: "100%" },
  actionBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  actionBtnPrimary: { backgroundColor: COLORS.ink },
  actionBtnPrimaryText: { color: "#fff", fontSize: 12.5, fontWeight: "800", letterSpacing: 0.5 },
  actionBtnOutline: { backgroundColor: "#fff", borderWidth: 1.5, borderColor: COLORS.ink },
  actionBtnOutlineText: { color: COLORS.ink, fontSize: 12.5, fontWeight: "800", letterSpacing: 0.5 },
  thumbImg: { width: "100%", height: "100%" },

  marqueeWrap: {
    overflow: "hidden",
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingVertical: 9,
  },
  marqueeTrack: { flexDirection: "row", alignItems: "center", width: 1100 },
  marqueeItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingRight: 10 },
  marqueeWord: { color: "#fff", fontSize: 14, fontWeight: "800", letterSpacing: 1.2 },
  marqueeSub: { color: COLORS.gold, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  marqueeDot: { color: COLORS.orange, fontSize: 8 },

  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  searchPlaceholder: { color: COLORS.muted, fontSize: 13 },

  fieldHeader: { gap: 6, paddingHorizontal: 2 },
  fieldKick: { color: COLORS.orange, fontSize: 11.5, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
  fieldTitle: { color: COLORS.ink, fontSize: 28, fontWeight: "700", lineHeight: 30, letterSpacing: -0.6 },
  fieldSub: { color: COLORS.muted, fontSize: 13, lineHeight: 19 },
  fieldRail: { gap: 14, paddingTop: 10, paddingBottom: 4 },
  fieldCard: { width: 224, position: "relative", gap: 6 },
  fieldNoBadge: {
    position: "absolute",
    top: -10,
    left: 6,
    zIndex: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderWidth: 1,
    borderColor: COLORS.ink,
  },
  fieldNoText: { fontSize: 11, fontWeight: "800", color: COLORS.ink, letterSpacing: 0.5 },
  fieldPic: { width: "100%", aspectRatio: 4 / 5, borderRadius: 20, overflow: "hidden", backgroundColor: "#e8e4dc" },
  fieldThumbImg: { width: "100%", height: "100%" },
  fieldMeta: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginTop: 2 },
  fieldName: { flex: 1, fontSize: 13, fontWeight: "600", color: COLORS.ink, lineHeight: 18 },
  fieldPrice: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink, flexShrink: 0 },
  fieldCat: { fontSize: 11.5, color: COLORS.muted },

  section: { gap: 11 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 16.5, fontWeight: "700", color: COLORS.ink, letterSpacing: -0.2 },
  seeAll: { fontSize: 12.5, fontWeight: "600", color: COLORS.orangeDark },
  pillRow: { gap: 8 },
  catPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  catPillText: { fontSize: 12, fontWeight: "600", color: COLORS.inkSoft },
  rail: { gap: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 },
  gridCell: { width: "50%", paddingHorizontal: 5, marginBottom: 14 },

  reviewCard: {
    width: 240,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 14,
    gap: 7,
  },
  reviewImg: { width: 52, height: 66, borderRadius: 9 },
  stars: { color: COLORS.orange, fontSize: 13, letterSpacing: 1 },
  reviewBody: { fontSize: 12.5, lineHeight: 18, color: COLORS.ink },
  reviewAuthor: { fontSize: 11, fontWeight: "600", color: COLORS.muted },
});
