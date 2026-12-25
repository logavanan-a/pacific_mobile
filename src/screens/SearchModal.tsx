import React, { useEffect, useRef, useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, extractProductImage, extractProductPrice } from "../api";
import { Spinner } from "../components/Spinner";
import { PressableScale } from "../components/PressableScale";
import { MAX_CONTENT_WIDTH } from "../responsive";
import { loadRecentSearches, saveRecentSearches } from "../storage";
import { COLORS, formatInr } from "../theme";
import type { Product } from "../types";

const RED = "#e8433f";

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Run a full search in the shop. */
  onSearch: (term: string) => void;
  onOpenProduct: (slug: string) => void;
};

type Result = { term: string; items: Product[]; count: number };

/** Web: the full-screen search sheet in HeaderSearch (back arrow, field, recent searches with Edit). */
export function SearchModal({ visible, onClose, onSearch, onOpenProduct }: Props) {
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const term = query.trim();

  useEffect(() => {
    if (!visible) return;
    setQuery("");
    setEditing(false);
    setResult(null);
    void loadRecentSearches().then(setRecent);
    const t = setTimeout(() => inputRef.current?.focus(), 250);
    return () => clearTimeout(t);
  }, [visible]);

  useEffect(() => {
    if (term.length < 2) return;
    let alive = true;
    const t = setTimeout(() => {
      api
        .getProducts({ q: term, limit: 6 })
        .then((r) => alive && setResult({ term, items: r.items, count: r.count }))
        .catch(() => alive && setResult({ term, items: [], count: 0 }));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [term]);

  const remember = (value: string) => {
    const v = value.trim();
    if (!v) return;
    const next = [v, ...recent.filter((r) => r.toLowerCase() !== v.toLowerCase())].slice(0, 8);
    setRecent(next);
    void saveRecentSearches(next);
  };

  const submit = (value: string) => {
    const v = value.trim();
    if (!v) return;
    remember(v);
    onSearch(v);
  };

  const removeOne = (item: string) => {
    const next = recent.filter((r) => r !== item);
    setRecent(next);
    void saveRecentSearches(next);
    if (!next.length) setEditing(false);
  };

  const showResults = term.length >= 2;
  const fresh = result && result.term === term ? result : null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.bar}>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close search">
            <Ionicons name="arrow-back" size={24} color={COLORS.ink} />
          </Pressable>
          <View style={styles.field}>
            <TextInput
              ref={inputRef}
              value={query}
              onChangeText={setQuery}
              placeholder="Search..."
              placeholderTextColor={COLORS.subtle}
              returnKeyType="search"
              onSubmitEditing={() => submit(query)}
              style={styles.input}
              autoCorrect={false}
            />
            <Pressable onPress={() => submit(query)} hitSlop={8} accessibilityLabel="Search">
              <Ionicons name="search-outline" size={20} color={COLORS.ink} />
            </Pressable>
          </View>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
          {!showResults ? (
            recent.length > 0 && (
              <>
                <View style={styles.recentHead}>
                  <Text style={styles.recentTitle}>RECENT SEARCHES</Text>
                  <PressableScale
                    style={styles.edit}
                    onPress={() => {
                      if (editing) {
                        setRecent([]);
                        void saveRecentSearches([]);
                      }
                      setEditing((e) => !e);
                    }}
                  >
                    <Text style={styles.editText}>{editing ? "Clear all" : "Edit"}</Text>
                  </PressableScale>
                </View>
                <View style={styles.chips}>
                  {recent.map((item) => (
                    <View key={item}>
                      <Pressable style={styles.chip} onPress={() => submit(item)}>
                        <Text style={styles.chipText}>{item}</Text>
                      </Pressable>
                      {editing ? (
                        <Pressable style={styles.chipX} onPress={() => removeOne(item)} hitSlop={6} accessibilityLabel={`Remove ${item}`}>
                          <Ionicons name="close" size={12} color="#fff" />
                        </Pressable>
                      ) : null}
                    </View>
                  ))}
                </View>
              </>
            )
          ) : !fresh ? (
            <Spinner label="Searching…" />
          ) : fresh.items.length === 0 ? (
            <Text style={styles.status}>No products found for “{term}”</Text>
          ) : (
            <>
              {fresh.items.map((p) => {
                const img = extractProductImage(p);
                const { price } = extractProductPrice(p);
                return (
                  <Pressable
                    key={p.slug}
                    style={styles.hit}
                    onPress={() => {
                      remember(term);
                      onOpenProduct(p.slug);
                    }}
                  >
                    <View style={styles.thumb}>{img ? <Image source={{ uri: img }} style={styles.thumbImg} resizeMode="cover" /> : null}</View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.name} numberOfLines={2}>
                        {p.name}
                      </Text>
                      <Text style={styles.price}>{formatInr(price)}</Text>
                    </View>
                  </Pressable>
                );
              })}
              <Pressable style={styles.viewAll} onPress={() => submit(term)}>
                <Text style={styles.viewAllText}>View all {fresh.count || fresh.items.length} results for “{term}” →</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  bar: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 12 },
  field: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, height: 46, paddingHorizontal: 14, borderRadius: 12, backgroundColor: "#f1eeee" },
  input: { flex: 1, fontSize: 16, color: COLORS.ink, minWidth: 0, padding: 0, outlineStyle: "none" } as object,
  body: { paddingHorizontal: 14, paddingBottom: 32, width: "100%", maxWidth: Math.min(MAX_CONTENT_WIDTH, 760), alignSelf: "center" },
  recentHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 18, paddingBottom: 14 },
  recentTitle: { fontSize: 13, fontWeight: "700", letterSpacing: 1.8, color: COLORS.ink, fontFamily: "serif" },
  edit: { backgroundColor: RED, paddingHorizontal: 28, paddingVertical: 9, borderRadius: 6 },
  editText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: RED, backgroundColor: "#fff" },
  chipText: { color: RED, fontSize: 13, fontWeight: "500" },
  chipX: { position: "absolute", top: -7, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.ink, alignItems: "center", justifyContent: "center" },
  status: { paddingVertical: 24, color: COLORS.muted, fontSize: 14 },
  hit: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  thumb: { width: 44, height: 54, borderRadius: 6, overflow: "hidden", backgroundColor: "#eae7e1" },
  thumbImg: { width: "100%", height: "100%" },
  name: { fontSize: 13.5, fontWeight: "600", color: COLORS.ink },
  price: { fontSize: 12.5, fontWeight: "700", color: COLORS.inkSoft },
  viewAll: { marginTop: 10, paddingVertical: 12, borderRadius: 10, backgroundColor: "#fafaf9", alignItems: "center" },
  viewAllText: { fontSize: 12.5, fontWeight: "700", color: COLORS.ink },
});
