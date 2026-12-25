import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../api";
import { Reveal, RevealScrollView } from "../components/Reveal";
import { Spinner } from "../components/Spinner";
import { MAX_CONTENT_WIDTH } from "../responsive";
import { COLORS } from "../theme";
import type { SitePage } from "../types";

type Result = { slug: string; page: SitePage | null };

function Body({ text }: { text: string }) {
  return (
    <View style={{ gap: 6 }}>
      {text.split("\n").map((line, i) =>
        line.startsWith("- ") ? (
          <View key={i} style={styles.bulletRow}>
            <Text style={styles.body}>•</Text>
            <Text style={[styles.body, { flex: 1 }]}>{line.slice(2)}</Text>
          </View>
        ) : (
          <Text key={i} style={styles.body}>
            {line}
          </Text>
        ),
      )}
    </View>
  );
}

/** Footer / info pages (web: /pages/[slug]). */
export function PageModal({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const [result, setResult] = useState<Result | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    api
      .getPage(slug)
      .then((page) => alive && setResult({ slug, page }))
      .catch(() => alive && setResult({ slug, page: null }));
    return () => {
      alive = false;
    };
  }, [slug]);

  const current = result && result.slug === slug ? result : null;
  const page = current?.page ?? null;

  return (
    <Modal visible={!!slug} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.bar}>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
            <Ionicons name="close" size={24} color={COLORS.ink} />
          </Pressable>
        </View>
        {!current ? (
          <Spinner label="Loading…" />
        ) : !page ? (
          <Text style={styles.error}>We could not load this page. Please try again.</Text>
        ) : (
          <RevealScrollView contentContainerStyle={styles.content}>
            <Reveal variant="fade-up">
              {page.eyebrow ? <Text style={styles.eyebrow}>{page.eyebrow}</Text> : null}
              <Text style={styles.title}>{page.title}</Text>
              {page.intro ? <Text style={styles.intro}>{page.intro}</Text> : null}
            </Reveal>
            {page.sections.map((s, i) =>
              page.layout === "faq" ? (
                <Reveal key={i} variant="fade-up" index={i % 4} style={styles.card}>
                  <Pressable style={styles.faqHead} onPress={() => setOpen(open === i ? null : i)}>
                    <Text style={styles.faqQ}>{s.heading}</Text>
                    <Ionicons name={open === i ? "remove" : "add"} size={20} color={COLORS.ink} />
                  </Pressable>
                  {open === i ? <Body text={s.body} /> : null}
                </Reveal>
              ) : (
                <Reveal key={i} variant="fade-up" index={i % 4} style={styles.card}>
                  <Text style={styles.h2}>{s.heading}</Text>
                  <Body text={s.body} />
                </Reveal>
              ),
            )}
          </RevealScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.page },
  bar: { flexDirection: "row", justifyContent: "flex-end", padding: 14 },
  content: { padding: 18, paddingBottom: 48, gap: 14, width: "100%", maxWidth: Math.min(MAX_CONTENT_WIDTH, 820), alignSelf: "center" },
  eyebrow: { fontSize: 11.5, fontWeight: "700", letterSpacing: 2.4, color: COLORS.orangeDark, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: "800", color: COLORS.ink, lineHeight: 34 },
  intro: { marginTop: 10, fontSize: 16, lineHeight: 24, color: COLORS.muted },
  card: { backgroundColor: COLORS.surface, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, padding: 18, gap: 10 },
  h2: { fontSize: 17, fontWeight: "700", color: COLORS.ink },
  body: { fontSize: 15, lineHeight: 23, color: COLORS.inkSoft },
  bulletRow: { flexDirection: "row", gap: 8 },
  faqHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  faqQ: { flex: 1, fontSize: 15.5, fontWeight: "600", color: COLORS.ink },
  error: { padding: 24, textAlign: "center", color: COLORS.muted },
});
