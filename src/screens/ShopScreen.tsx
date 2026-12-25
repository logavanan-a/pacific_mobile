import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import {
  countActiveFilters,
  EMPTY_FILTERS,
  FilterModal,
  type MobileFilters,
} from "../components/FilterModal";
import { ProductCard } from "../components/ProductCard";
import { PressableScale } from "../components/PressableScale";
import { ProductGridSkeleton } from "../components/Skeleton";
import { Reveal, RevealScrollView } from "../components/Reveal";
import { MAX_CONTENT_WIDTH, useResponsive } from "../responsive";
import { COLORS } from "../theme";
import type { Category, Product, ProductFacets } from "../types";

type Preset = { category?: string; newArrival?: boolean; sale?: boolean; query?: string };

type Props = {
  preset?: Preset | null;
  likedSlugs: Set<string>;
  onOpenProduct: (slug: string) => void;
  onToggleLike: (product: Product) => void;
};

const SORT_OPTIONS = [
  { key: "featured", label: "Featured" },
  { key: "newest", label: "Newest" },
  { key: "price_asc", label: "Price: Low → High" },
  { key: "price_desc", label: "Price: High → Low" },
] as const;

export function ShopScreen({ preset, likedSlugs, onOpenProduct, onToggleLike }: Props) {
  const { columns, cellWidth } = useResponsive();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [facets, setFacets] = useState<ProductFacets | null>(null);
  const [filters, setFilters] = useState<MobileFilters>(() => ({
    ...EMPTY_FILTERS,
    category: preset?.category ?? "",
    newArrival: Boolean(preset?.newArrival),
    sale: Boolean(preset?.sale),
  }));
  const [filterOpen, setFilterOpen] = useState(false);
  const [ordering, setOrdering] = useState("featured");

  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!preset) return;
    setQuery(preset.query ?? "");
    setFilters((prev) => ({
      ...prev,
      category: preset.category ?? "",
      newArrival: Boolean(preset.newArrival),
      sale: Boolean(preset.sale),
    }));
  }, [preset]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    void Promise.all([api.getCategories(), api.getFacets()])
      .then(([cats, fac]) => {
        setCategories(
          cats.filter((c) => !/accessor|sunglass|perfume|sock|innerwear/i.test(c.name)).slice(0, 16),
        );
        setFacets(fac);
      })
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(
    async (offset = 0, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const res = await api.getProducts({
          q: debouncedQuery || undefined,
          category: filters.category || undefined,
          min_price: filters.minPrice || undefined,
          max_price: filters.maxPrice || undefined,
          min_discount: filters.minDiscount || undefined,
          new_arrival: filters.newArrival || undefined,
          sale: filters.sale || undefined,
          gender: filters.gender.join(",") || undefined,
          color: filters.color.join(",") || undefined,
          size: filters.size.join(",") || undefined,
          fit: filters.fit.join(",") || undefined,
          pattern: filters.pattern.join(",") || undefined,
          material: filters.material.join(",") || undefined,
          occasion: filters.occasion.join(",") || undefined,
          sleeves: filters.sleeves.join(",") || undefined,
          ordering,
          limit: 16,
          offset,
        });
        setProducts((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotalCount(res.count);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedQuery, filters, ordering],
  );

  useEffect(() => {
    void fetchProducts(0, false);
  }, [fetchProducts]);

  const activeCount = countActiveFilters(filters);
  const colors = facets?.colors ?? [];

  const clearAll = () => {
    setQuery("");
    setFilters(EMPTY_FILTERS);
    setOrdering("featured");
  };

  return (
    <View style={styles.container}>
      <View style={styles.controls}>
        {/* Search + Filter button row */}
        <View style={styles.topRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={17} color={COLORS.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search shirts, color, fit, SKU…"
              placeholderTextColor={COLORS.subtle}
              style={styles.searchInput}
            />
            {query ? (
              <Pressable onPress={() => setQuery("")} hitSlop={8}>
                <Ionicons name="close-circle" size={17} color={COLORS.subtle} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            style={[styles.filterBtn, activeCount > 0 && styles.filterBtnActive]}
            onPress={() => setFilterOpen(true)}
          >
            <Ionicons
              name="options-outline"
              size={16}
              color={activeCount > 0 ? "#fff" : COLORS.ink}
            />
            <Text style={[styles.filterBtnText, activeCount > 0 && styles.filterBtnTextActive]}>
              Filters{activeCount > 0 ? ` (${activeCount})` : ""}
            </Text>
          </Pressable>
        </View>

        {/* Category Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          <Pressable
            style={[styles.pill, !filters.category && !filters.newArrival && !filters.sale && styles.pillActive]}
            onPress={() => setFilters((f) => ({ ...f, category: "", newArrival: false, sale: false }))}
          >
            <Text style={[styles.pillText, !filters.category && !filters.newArrival && !filters.sale && styles.pillTextActive]}>
              All
            </Text>
          </Pressable>
          <Pressable
            style={[styles.pill, filters.newArrival && styles.pillGreen]}
            onPress={() => setFilters((f) => ({ ...f, newArrival: !f.newArrival }))}
          >
            <Text style={[styles.pillText, filters.newArrival && styles.pillTextActive]}>New In</Text>
          </Pressable>
          <Pressable
            style={[styles.pill, filters.sale && styles.pillRed]}
            onPress={() => setFilters((f) => ({ ...f, sale: !f.sale }))}
          >
            <Text style={[styles.pillText, filters.sale && styles.pillTextActive]}>Sale</Text>
          </Pressable>
          {categories.map((cat) => {
            const active = filters.category === cat.slug;
            return (
              <Pressable
                key={cat.slug}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => setFilters((f) => ({ ...f, category: active ? "" : cat.slug }))}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{cat.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Elastic Color Quick Chips */}
        {colors.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {colors.map((col) => {
              const active = filters.color.includes(col);
              return (
                <Pressable
                  key={col}
                  style={[styles.colorChip, active && styles.colorChipActive]}
                  onPress={() =>
                    setFilters((f) => ({
                      ...f,
                      color: active ? f.color.filter((c) => c !== col) : [...f.color, col],
                    }))
                  }
                >
                  <Text style={[styles.colorText, active && styles.colorTextActive]}>{col}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Count + Sort Bar */}
        <View style={styles.metaBar}>
          <Text style={styles.countText}>
            {loading ? "Searching…" : `${totalCount} product${totalCount === 1 ? "" : "s"}`}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortRow}>
            {SORT_OPTIONS.map((opt) => (
              <Pressable
                key={opt.key}
                style={[styles.sortPill, ordering === opt.key && styles.sortPillActive]}
                onPress={() => setOrdering(opt.key)}
              >
                <Text style={[styles.sortText, ordering === opt.key && styles.sortTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>

      <RevealScrollView contentContainerStyle={[styles.listContent, styles.contentMax]}>
        {loading ? (
          <ProductGridSkeleton columns={columns} />
        ) : products.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No matching products</Text>
            <Pressable style={styles.clearBtn} onPress={clearAll}>
              <Text style={styles.clearBtnText}>Clear all filters</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.grid}>
              {products.map((item, idx) => (
                <Reveal key={item.slug} variant="fade-up" index={idx % columns} stagger={60} style={[styles.gridCell, { width: cellWidth }]}>
                  <ProductCard
                    product={item}
                    liked={likedSlugs.has(item.slug)}
                    onPress={onOpenProduct}
                    onToggleLike={onToggleLike}
                  />
                </Reveal>
              ))}
            </View>
            {products.length < totalCount && (
              <PressableScale
                sheen
                style={styles.loadMoreBtn}
                disabled={loadingMore}
                onPress={() => void fetchProducts(products.length, true)}
              >
                <Text style={styles.loadMoreText}>
                  {loadingMore ? "Loading…" : `View more (${totalCount - products.length} left)`}
                </Text>
              </PressableScale>
            )}
          </>
        )}
      </RevealScrollView>

      <FilterModal
        visible={filterOpen}
        categories={categories}
        facets={facets}
        filters={filters}
        onApply={setFilters}
        onClose={() => setFilterOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.page },
  controls: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.ink },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 40,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
  },
  filterBtnActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  filterBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.ink },
  filterBtnTextActive: { color: "#fff" },
  row: { gap: 7 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  pillGreen: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  pillRed: { backgroundColor: COLORS.red, borderColor: COLORS.red },
  pillText: { fontSize: 11.5, fontWeight: "600", color: COLORS.inkSoft },
  pillTextActive: { color: "#fff" },
  colorChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: "#fff",
  },
  colorChipActive: { borderColor: COLORS.orangeDark, backgroundColor: COLORS.orangeBg },
  colorText: { fontSize: 11, color: COLORS.muted, fontWeight: "600" },
  colorTextActive: { color: COLORS.orangeDark },
  metaBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  countText: { fontSize: 11.5, color: COLORS.muted, fontWeight: "600" },
  sortRow: { gap: 6 },
  sortPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: COLORS.surfaceAlt },
  sortPillActive: { backgroundColor: COLORS.ink },
  sortText: { fontSize: 11, color: COLORS.muted, fontWeight: "600" },
  sortTextActive: { color: "#fff" },
  listContent: { padding: 12, paddingBottom: 32 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 },
  contentMax: { width: "100%", maxWidth: MAX_CONTENT_WIDTH, alignSelf: "center" },
  gridCell: { paddingHorizontal: 5, marginBottom: 16 },
  empty: { alignItems: "center", paddingVertical: 48, gap: 12 },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: COLORS.muted },
  clearBtn: { backgroundColor: COLORS.ink, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
  clearBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  loadMoreBtn: {
    alignSelf: "center",
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: COLORS.ink,
  },
  loadMoreText: { color: "#fff", fontSize: 13, fontWeight: "700" },
});
