import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../theme";
import type { Category, ProductFacets } from "../types";

export type MobileFilters = {
  category: string;
  minPrice: string;
  maxPrice: string;
  minDiscount: string;
  newArrival: boolean;
  sale: boolean;
  gender: string[];
  color: string[];
  size: string[];
  fit: string[];
  pattern: string[];
  material: string[];
  occasion: string[];
  sleeves: string[];
};

export const EMPTY_FILTERS: MobileFilters = {
  category: "",
  minPrice: "",
  maxPrice: "",
  minDiscount: "",
  newArrival: false,
  sale: false,
  gender: [],
  color: [],
  size: [],
  fit: [],
  pattern: [],
  material: [],
  occasion: [],
  sleeves: [],
};

export function countActiveFilters(f: MobileFilters): number {
  return (
    (f.category ? 1 : 0) +
    (f.minPrice ? 1 : 0) +
    (f.maxPrice ? 1 : 0) +
    (f.minDiscount ? 1 : 0) +
    (f.newArrival ? 1 : 0) +
    (f.sale ? 1 : 0) +
    f.gender.length +
    f.color.length +
    f.size.length +
    f.fit.length +
    f.pattern.length +
    f.material.length +
    f.occasion.length +
    f.sleeves.length
  );
}

type ArrayKey = "gender" | "color" | "size" | "fit" | "pattern" | "material" | "occasion" | "sleeves";

const PRICE_RANGES = [
  { label: "Under ₹1,000", min: "", max: "1000" },
  { label: "₹1,000 – ₹1,500", min: "1000", max: "1500" },
  { label: "₹1,500 – ₹2,500", min: "1500", max: "2500" },
  { label: "₹2,500+", min: "2500", max: "" },
];

const DISCOUNTS = ["10", "20", "30", "40", "50"];

const GROUPS: Array<{ key: ArrayKey; label: string; facetKey: keyof ProductFacets }> = [
  { key: "gender", label: "GENDER", facetKey: "genders" },
  { key: "color", label: "COLOR", facetKey: "colors" },
  { key: "size", label: "SIZE", facetKey: "sizes" },
  { key: "fit", label: "FIT", facetKey: "fits" },
  { key: "pattern", label: "PATTERN", facetKey: "patterns" },
  { key: "material", label: "FABRIC", facetKey: "materials" },
  { key: "occasion", label: "OCCASION", facetKey: "occasions" },
  { key: "sleeves", label: "SLEEVE TYPE", facetKey: "sleeves" },
];

type Props = {
  visible: boolean;
  categories: Category[];
  facets: ProductFacets | null;
  filters: MobileFilters;
  onApply: (next: MobileFilters) => void;
  onClose: () => void;
};

export function FilterModal({ visible, categories, facets, filters, onApply, onClose }: Props) {
  const [draft, setDraft] = useState<MobileFilters>(filters);
  const [openSections, setOpenSections] = useState<Set<string>>(
    () => new Set(["categories", "price", "color", "size"]),
  );

  React.useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);

  const toggleSection = (key: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleArrayVal = (key: ArrayKey, val: string) => {
    setDraft((prev) => {
      const arr = prev[key];
      return {
        ...prev,
        [key]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val],
      };
    });
  };

  const activeCount = countActiveFilters(draft);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>Filters {activeCount > 0 ? `(${activeCount})` : ""}</Text>
          <View style={styles.headerRight}>
            {activeCount > 0 && (
              <Pressable onPress={() => setDraft(EMPTY_FILTERS)} hitSlop={8}>
                <Text style={styles.clearText}>Clear all</Text>
              </Pressable>
            )}
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={24} color={COLORS.ink} />
            </Pressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {/* Categories */}
          <Accordion
            title="CATEGORIES"
            open={openSections.has("categories")}
            onToggle={() => toggleSection("categories")}
          >
            <View style={styles.chipWrap}>
              <Chip
                label="All"
                active={!draft.category}
                onPress={() => setDraft({ ...draft, category: "" })}
              />
              {categories.map((c) => (
                <Chip
                  key={c.slug}
                  label={c.name}
                  active={draft.category === c.slug}
                  onPress={() =>
                    setDraft({ ...draft, category: draft.category === c.slug ? "" : c.slug })
                  }
                />
              ))}
            </View>
          </Accordion>

          {/* Price */}
          <Accordion
            title="PRICE"
            open={openSections.has("price")}
            onToggle={() => toggleSection("price")}
          >
            <View style={styles.chipWrap}>
              {PRICE_RANGES.map((r) => {
                const active = draft.minPrice === r.min && draft.maxPrice === r.max;
                return (
                  <Chip
                    key={r.label}
                    label={r.label}
                    active={active}
                    onPress={() =>
                      setDraft({
                        ...draft,
                        minPrice: active ? "" : r.min,
                        maxPrice: active ? "" : r.max,
                      })
                    }
                  />
                );
              })}
            </View>
          </Accordion>

          {/* Discount */}
          <Accordion
            title="DISCOUNT"
            open={openSections.has("discount")}
            onToggle={() => toggleSection("discount")}
          >
            <View style={styles.chipWrap}>
              {DISCOUNTS.map((d) => {
                const active = draft.minDiscount === d;
                return (
                  <Chip
                    key={d}
                    label={`${d}% or more`}
                    active={active}
                    onPress={() => setDraft({ ...draft, minDiscount: active ? "" : d })}
                  />
                );
              })}
            </View>
          </Accordion>

          {/* Offers */}
          <Accordion
            title="OFFERS"
            open={openSections.has("offers")}
            onToggle={() => toggleSection("offers")}
          >
            <View style={styles.chipWrap}>
              <Chip
                label="New Arrivals"
                active={draft.newArrival}
                onPress={() => setDraft({ ...draft, newArrival: !draft.newArrival })}
              />
              <Chip
                label="Sale / Discounted"
                active={draft.sale}
                onPress={() => setDraft({ ...draft, sale: !draft.sale })}
              />
            </View>
          </Accordion>

          {/* Dynamic Facet Groups (BRAND intentionally excluded to match clothing_store) */}
          {GROUPS.map((g) => {
            const values = facets?.[g.facetKey] ?? [];
            if (values.length === 0) return null;
            return (
              <Accordion
                key={g.key}
                title={g.label}
                open={openSections.has(g.key)}
                onToggle={() => toggleSection(g.key)}
              >
                <View style={styles.chipWrap}>
                  {values.map((val) => (
                    <Chip
                      key={val}
                      label={val}
                      active={draft[g.key].includes(val)}
                      onPress={() => toggleArrayVal(g.key, val)}
                    />
                  ))}
                </View>
              </Accordion>
            );
          })}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable style={styles.resetBtn} onPress={() => setDraft(EMPTY_FILTERS)}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
          <Pressable
            style={styles.applyBtn}
            onPress={() => {
              onApply(draft);
              onClose();
            }}
          >
            <Text style={styles.applyText}>
              Apply Filters{activeCount > 0 ? ` (${activeCount})` : ""}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Accordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Pressable style={styles.sectionBtn} onPress={onToggle}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={COLORS.muted} />
      </Pressable>
      {open ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.page },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 17, fontWeight: "700", color: COLORS.ink },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 14 },
  clearText: { fontSize: 12.5, fontWeight: "600", color: COLORS.orangeDark },
  content: { padding: 14, gap: 10, paddingBottom: 32 },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  sectionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.ink,
    letterSpacing: 0.6,
  },
  sectionBody: { paddingHorizontal: 14, paddingBottom: 14 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
  },
  chipActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  chipText: { fontSize: 12, fontWeight: "600", color: COLORS.inkSoft },
  chipTextActive: { color: "#fff" },
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  resetBtn: {
    flex: 0.4,
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  resetText: { fontSize: 13, fontWeight: "700", color: COLORS.ink },
  applyBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: COLORS.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  applyText: { fontSize: 13, fontWeight: "700", color: "#fff" },
});
