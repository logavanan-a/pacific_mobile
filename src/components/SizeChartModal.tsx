import React, { useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { resolveImageUrl } from "../api";
import { Spinner } from "./Spinner";
import { COLORS } from "../theme";

export type SizeChartNote = {
  label: string;
  description: string;
};

export type SizeChartRow = {
  id: number | string;
  sizeLabel: string;
  order?: number;
  measurementsCm?: Record<string, string | number>;
  measurementsIn?: Record<string, string | number>;
};

export type SizeChartData = {
  id: number | string;
  name: string;
  slug: string;
  garmentType?: string;
  toleranceNote?: string;
  diagramImage?: string | null;
  defaultUnit?: "cm" | "in";
  columns?: string[];
  notesHeading?: string;
  howToMeasure?: SizeChartNote[];
  rows?: SizeChartRow[];
};

type Props = {
  visible: boolean;
  productName: string;
  selectedSize?: string;
  chart: SizeChartData | null;
  loading?: boolean;
  error?: string;
  onClose: () => void;
};

export function SizeChartModal({
  visible,
  productName,
  selectedSize,
  chart,
  loading = false,
  error = "",
  onClose,
}: Props) {
  const [unit, setUnit] = useState<"cm" | "in">(chart?.defaultUnit ?? "cm");

  useEffect(() => {
    if (chart?.defaultUnit) setUnit(chart.defaultUnit);
  }, [chart]);

  const columns = chart?.columns ?? [];
  const rows = chart?.rows ?? [];
  const normalizedSelected = (selectedSize ?? "").trim().toUpperCase();
  const diagramUri = chart?.diagramImage ? resolveImageUrl(chart.diagramImage) : "";

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>Size Guide</Text>
              <Text style={styles.title} numberOfLines={1}>
                {chart?.name || productName}
              </Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityLabel="Close size chart">
              <Ionicons name="close" size={20} color={COLORS.ink} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.center}>
              <Spinner label="Loading size chart…" />
            </View>
          ) : error || !chart || rows.length === 0 ? (
            <View style={styles.center}>
              <Ionicons name="resize-outline" size={32} color={COLORS.muted} />
              <Text style={styles.emptyText}>
                {error || "Size chart is not available for this product."}
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
              {/* Unit toggle */}
              <View style={styles.unitRow}>
                <Text style={styles.unitLabel}>Measurements in</Text>
                <View style={styles.toggle}>
                  {(["cm", "in"] as const).map((u) => {
                    const active = unit === u;
                    return (
                      <Pressable
                        key={u}
                        style={[styles.toggleBtn, active && styles.toggleBtnActive]}
                        onPress={() => setUnit(u)}
                      >
                        <Text style={[styles.toggleText, active && styles.toggleTextActive]}>
                          {u === "cm" ? "CM" : "IN"}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Size table */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableScroll}>
                <View style={styles.table}>
                  <View style={[styles.tr, styles.thead]}>
                    <Text style={[styles.th, styles.sizeCol]}>SIZE</Text>
                    {columns.map((col) => (
                      <Text key={col} style={styles.th}>
                        {col}
                      </Text>
                    ))}
                  </View>
                  {rows.map((row) => {
                    const isSelected = row.sizeLabel.trim().toUpperCase() === normalizedSelected;
                    const map = unit === "cm" ? row.measurementsCm : row.measurementsIn;
                    return (
                      <View
                        key={String(row.id)}
                        style={[styles.tr, isSelected && styles.trSelected]}
                      >
                        <Text
                          style={[
                            styles.td,
                            styles.sizeCol,
                            styles.sizeCellText,
                            isSelected && styles.tdSelectedText,
                          ]}
                        >
                          {row.sizeLabel}
                        </Text>
                        {columns.map((col) => (
                          <Text
                            key={`${row.id}-${col}`}
                            style={[styles.td, isSelected && styles.tdSelectedText]}
                          >
                            {map?.[col] ?? "—"}
                          </Text>
                        ))}
                      </View>
                    );
                  })}
                </View>
              </ScrollView>

              {chart.toleranceNote ? (
                <Text style={styles.tolerance}>{chart.toleranceNote}</Text>
              ) : null}

              {diagramUri ? (
                <View style={styles.diagramWrap}>
                  <Image source={{ uri: diagramUri }} style={styles.diagramImg} resizeMode="contain" />
                </View>
              ) : null}

              {chart.howToMeasure && chart.howToMeasure.length > 0 ? (
                <View style={styles.notesCard}>
                  <Text style={styles.notesTitle}>
                    {chart.notesHeading || "How to measure"}
                  </Text>
                  {chart.howToMeasure.map((note, idx) => (
                    <View key={`${note.label}-${idx}`} style={styles.noteRow}>
                      <Text style={styles.noteLabel}>{note.label}</Text>
                      <Text style={styles.noteDesc}>{note.description}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(18, 18, 18, 0.55)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "86%",
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  kicker: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: COLORS.orange,
  },
  title: {
    marginTop: 2,
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.ink,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.page,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    padding: 36,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyText: {
    fontSize: 13.5,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 20,
  },
  body: {
    padding: 18,
    paddingBottom: 32,
    gap: 14,
  },
  unitRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  unitLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.muted,
  },
  toggle: {
    flexDirection: "row",
    backgroundColor: COLORS.page,
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  toggleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  toggleBtnActive: {
    backgroundColor: COLORS.ink,
  },
  toggleText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.muted,
  },
  toggleTextActive: {
    color: "#ffffff",
  },
  tableScroll: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  table: {
    minWidth: "100%",
  },
  tr: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: "#ffffff",
  },
  thead: {
    backgroundColor: COLORS.page,
  },
  trSelected: {
    backgroundColor: "#fff1df",
  },
  th: {
    minWidth: 78,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
    color: COLORS.ink,
    textTransform: "uppercase",
    textAlign: "center",
  },
  td: {
    minWidth: 78,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13,
    color: COLORS.ink,
    textAlign: "center",
  },
  sizeCol: {
    minWidth: 66,
    textAlign: "left",
    paddingLeft: 14,
  },
  sizeCellText: {
    fontWeight: "700",
  },
  tdSelectedText: {
    fontWeight: "800",
    color: "#934600",
  },
  tolerance: {
    fontSize: 11.5,
    color: COLORS.muted,
    fontStyle: "italic",
  },
  diagramWrap: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    alignItems: "center",
  },
  diagramImg: {
    width: "100%",
    height: 180,
  },
  notesCard: {
    backgroundColor: COLORS.page,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  notesTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.ink,
    marginBottom: 2,
  },
  noteRow: {
    gap: 2,
  },
  noteLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.ink,
  },
  noteDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.muted,
  },
});
