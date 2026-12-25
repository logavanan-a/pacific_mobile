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
import { api, extractCategoryName, extractProductImage, resolveImageUrl } from "../api";
import { SizeChartModal, type SizeChartData } from "../components/SizeChartModal";
import { Spinner } from "../components/Spinner";
import { COLORS, formatDate, formatInr } from "../theme";
import type { CartItem, Product, ProductQuestion, Review } from "../types";

type Props = {
  slug: string | null;
  liked: boolean;
  isAuthenticated: boolean;
  onClose: () => void;
  onAddToBag: (item: CartItem, goToBag?: boolean) => void;
  onToggleLike: (product: Product) => void;
  onRequireLogin: () => void;
  onToast: (msg: string) => void;
};

export function ProductDetailModal({
  slug,
  liked,
  isAuthenticated,
  onClose,
  onAddToBag,
  onToggleLike,
  onRequireLogin,
  onToast,
}: Props) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [qty, setQty] = useState(1);

  const [notifiedSizes, setNotifiedSizes] = useState<string[]>([]);
  const [notifying, setNotifying] = useState(false);

  const [pincode, setPincode] = useState("");
  const [pinMsg, setPinMsg] = useState("");
  const [checkingPin, setCheckingPin] = useState(false);

  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [sizeChartLoading, setSizeChartLoading] = useState(false);
  const [sizeChartError, setSizeChartError] = useState("");
  const [sizeChartData, setSizeChartData] = useState<SizeChartData | null>(null);

  const openSizeChart = () => {
    if (!product) return;
    setSizeChartOpen(true);
    setSizeChartLoading(true);
    setSizeChartError("");
    setSizeChartData(null);
    api
      .getSizeChart(product.slug)
      .then((data) => {
        setSizeChartData(data);
      })
      .catch((err) => {
        setSizeChartError(
          err instanceof Error ? err.message : "Size chart is not available for this product.",
        );
      })
      .finally(() => setSizeChartLoading(false));
  };

  useEffect(() => {
    if (!slug) {
      setProduct(null);
      return;
    }
    let active = true;
    setLoading(true);
    setActiveImg(0);
    setQty(1);
    setPinMsg("");
    void api.trackRecentlyViewed(slug);
    void Promise.all([
      api.getProduct(slug),
      api.getProductReviews(slug).catch(() => []),
      api.getProductQuestions(slug).catch(() => []),
      isAuthenticated ? api.getStockNotifications(slug).catch(() => []) : Promise.resolve([]),
    ])
      .then(([p, revs, qs, notifs]) => {
        if (!active) return;
        setProduct(p);
        setReviews(revs);
        setQuestions(qs);
        setNotifiedSizes(notifs.map((n) => (n.size || "").toUpperCase()));
        const variants = p.variants ?? [];
        const firstInStock = variants.find((v) => (v.stock ?? 0) > 0) ?? variants[0];
        setSelectedSize(firstInStock?.size_name ?? firstInStock?.size ?? "");
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, isAuthenticated]);

  const variants = product?.variants ?? [];
  const activeVariant =
    variants.find((v) => (v.size_name ?? v.size ?? "") === selectedSize) ?? variants[0];
  const inStock = activeVariant ? (activeVariant.stock ?? 1) > 0 && activeVariant.available !== false : true;
  const price = Number(activeVariant?.price ?? product?.price ?? 0);
  const mrp = Math.max(Number(activeVariant?.mrp ?? product?.mrp ?? price), price);
  const discount = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const images =
    product?.images?.map((i) => resolveImageUrl(i.image_url ?? i.image)).filter(Boolean) ?? [];
  const displayImages = images.length > 0 ? images : product ? [extractProductImage(product)] : [];
  const sizeKey = selectedSize.toUpperCase();
  const alreadyNotified = notifiedSizes.includes(sizeKey);

  const buildCartItem = (): CartItem | null => {
    if (!product) return null;
    return {
      id: `${product.slug}-${selectedSize}`,
      slug: product.slug,
      name: product.name,
      sku: activeVariant?.sku ?? product.product_code,
      size: selectedSize || "Free",
      price,
      mrp,
      qty,
      image: displayImages[0] ?? "",
    };
  };

  const handleNotifyMe = async () => {
    if (!product) return;
    if (!isAuthenticated) {
      onClose();
      onRequireLogin();
      onToast("Please login to get back-in-stock alerts.");
      return;
    }
    setNotifying(true);
    try {
      const res = await api.notifyStock(product.slug, sizeKey);
      setNotifiedSizes((prev) => (prev.includes(sizeKey) ? prev : [...prev, sizeKey]));
      onToast(res.detail || "We'll notify you when it's back in stock!");
    } catch (e) {
      onToast(e instanceof Error ? e.message : "Could not save notification.");
    } finally {
      setNotifying(false);
    }
  };

  const handleCheckPin = async () => {
    if (!/^[1-9]\d{5}$/.test(pincode.trim())) {
      setPinMsg("Enter a valid 6-digit PIN code.");
      return;
    }
    setCheckingPin(true);
    try {
      const res = await api.checkPincode(pincode.trim());
      setPinMsg(res.delivery_message || `Delivery available to ${pincode.trim()}`);
    } catch (e) {
      setPinMsg(e instanceof Error ? e.message : "Unable to check PIN code.");
    } finally {
      setCheckingPin(false);
    }
  };

  return (
    <Modal visible={Boolean(slug)} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.iconBtn}>
            <Ionicons name="close" size={24} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.topTitle} numberOfLines={1}>
            {product ? extractCategoryName(product) || "Product" : "Loading…"}
          </Text>
          {product ? (
            <Pressable onPress={() => onToggleLike(product)} hitSlop={10} style={styles.iconBtn}>
              <Ionicons
                name={liked ? "heart" : "heart-outline"}
                size={22}
                color={liked ? COLORS.red : COLORS.ink}
              />
            </Pressable>
          ) : (
            <View style={styles.iconBtn} />
          )}
        </View>

        {loading || !product ? (
          <View style={styles.center}>
            <Spinner label="Loading product…" />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            {/* Main Image */}
            <View style={styles.mainImgWrap}>
              {displayImages[activeImg] ? (
                <Image
                  source={{ uri: displayImages[activeImg] }}
                  style={styles.mainImg}
                  resizeMode="cover"
                />
              ) : null}
              {discount > 0 ? (
                <View style={styles.saleBadge}>
                  <Text style={styles.saleBadgeText}>{discount}% OFF</Text>
                </View>
              ) : null}
            </View>

            {/* Thumbnails */}
            {displayImages.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
                {displayImages.map((uri, idx) => (
                  <Pressable
                    key={`${uri}-${idx}`}
                    onPress={() => setActiveImg(idx)}
                    style={[styles.thumb, idx === activeImg && styles.thumbActive]}
                  >
                    <Image source={{ uri }} style={styles.thumbImg} resizeMode="cover" />
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <View style={styles.infoBlock}>
              <Text style={styles.name}>{product.name}</Text>
              <View style={styles.priceRow}>
                {mrp > price ? <Text style={styles.mrp}>{formatInr(mrp)}</Text> : null}
                <Text style={styles.price}>{formatInr(price)}</Text>
                {discount > 0 ? (
                  <View style={styles.offPill}>
                    <Text style={styles.offPillText}>{discount}% OFF</Text>
                  </View>
                ) : null}
              </View>
              {product.product_code ? (
                <Text style={styles.sku}>SKU: {product.product_code}</Text>
              ) : null}

              {/* Sizes */}
              {variants.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sizeHeader}>
                    <Text style={styles.label}>SIZE</Text>
                    <Pressable onPress={openSizeChart} hitSlop={8}>
                      <Text style={styles.sizeChartLink}>Size Chart</Text>
                    </Pressable>
                  </View>
                  <View style={styles.sizeRow}>
                    {variants.map((v) => {
                      const sz = v.size_name ?? v.size ?? "";
                      if (!sz) return null;
                      const avail = (v.stock ?? 1) > 0 && v.available !== false;
                      const active = sz === selectedSize;
                      return (
                        <Pressable
                          key={v.id}
                          style={[
                            styles.sizeBtn,
                            active && styles.sizeBtnActive,
                            !avail && styles.sizeBtnOos,
                          ]}
                          onPress={() => {
                            setSelectedSize(sz);
                          }}
                        >
                          <Text
                            style={[
                              styles.sizeText,
                              active && styles.sizeTextActive,
                              !avail && styles.sizeTextOos,
                            ]}
                          >
                            {sz}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              {!inStock ? (
                <View style={styles.oosWrap}>
                  <Text style={styles.oosText}>● Out of Stock</Text>
                  <Pressable
                    style={[styles.notifyBtn, alreadyNotified && styles.notifyBtnDone]}
                    disabled={notifying || alreadyNotified}
                    onPress={() => void handleNotifyMe()}
                  >
                    <Ionicons
                      name={alreadyNotified ? "checkmark-circle" : "notifications-outline"}
                      size={18}
                      color={alreadyNotified ? COLORS.green : "#fff"}
                    />
                    <Text style={[styles.notifyText, alreadyNotified && { color: COLORS.green }]}>
                      {notifying
                        ? "SAVING…"
                        : alreadyNotified
                          ? "WE'LL NOTIFY YOU"
                          : "NOTIFY ME"}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <View style={styles.qtyRow}>
                    <Pressable style={styles.qtyBtn} onPress={() => setQty((q) => Math.max(1, q - 1))}>
                      <Text style={styles.qtySymbol}>−</Text>
                    </Pressable>
                    <Text style={styles.qtyValue}>{qty}</Text>
                    <Pressable style={styles.qtyBtn} onPress={() => setQty((q) => q + 1)}>
                      <Text style={styles.qtySymbol}>+</Text>
                    </Pressable>
                  </View>

                  <View style={styles.actions}>
                    <Pressable
                      style={styles.addBtn}
                      onPress={() => {
                        const item = buildCartItem();
                        if (item) {
                          onAddToBag(item, false);
                          onToast("Added to your bag");
                        }
                      }}
                    >
                      <Ionicons name="bag-outline" size={18} color="#fff" />
                      <Text style={styles.addBtnText}>ADD TO BAG</Text>
                    </Pressable>
                    <Pressable
                      style={styles.buyBtn}
                      onPress={() => {
                        const item = buildCartItem();
                        if (item) {
                          onAddToBag(item, true);
                          onClose();
                        }
                      }}
                    >
                      <Text style={styles.buyBtnText}>BUY NOW</Text>
                    </Pressable>
                  </View>
                </>
              )}

              {/* PIN code delivery check */}
              <View style={styles.pinBox}>
                <TextInput
                  value={pincode}
                  onChangeText={(t) => setPincode(t.replace(/\D/g, "").slice(0, 6))}
                  keyboardType="number-pad"
                  placeholder="Enter PIN code to check delivery"
                  placeholderTextColor={COLORS.subtle}
                  style={styles.pinInput}
                />
                <Pressable onPress={() => void handleCheckPin()} disabled={checkingPin}>
                  <Text style={styles.pinBtn}>{checkingPin ? "…" : "CHECK"}</Text>
                </Pressable>
              </View>
              {pinMsg ? <Text style={styles.pinMsg}>{pinMsg}</Text> : null}

              {/* Highlights */}
              <View style={styles.highlights}>
                <Text style={styles.highlight}>✓ 7-Days Easy Return &amp; Exchange</Text>
                <Text style={styles.highlight}>✓ Free Shipping on Prepaid Orders</Text>
                <Text style={styles.highlight}>✓ Express Delivery Available</Text>
              </View>

              {/* Description */}
              {product.description ? (
                <View style={styles.section}>
                  <Text style={styles.label}>DESCRIPTION</Text>
                  <Text style={styles.body}>{product.description.replace(/<[^>]+>/g, " ").trim()}</Text>
                </View>
              ) : null}

              {/* Reviews */}
              <View style={styles.section}>
                <Text style={styles.label}>CUSTOMER REVIEWS ({reviews.length})</Text>
                {reviews.length === 0 ? (
                  <Text style={styles.body}>No reviews yet.</Text>
                ) : (
                  reviews.slice(0, 4).map((r) => (
                    <View key={r.id} style={styles.subCard}>
                      <Text style={styles.stars}>{"★".repeat(Math.max(1, r.rating || 5))}</Text>
                      {r.title ? <Text style={styles.subTitle}>{r.title}</Text> : null}
                      <Text style={styles.body}>{r.body}</Text>
                      <Text style={styles.sku}>
                        {r.reviewer_name} · {formatDate(r.server_created_on)}
                      </Text>
                    </View>
                  ))
                )}
              </View>

              {/* Q&A */}
              {questions.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.label}>QUESTIONS &amp; ANSWERS ({questions.length})</Text>
                  {questions.slice(0, 3).map((q) => (
                    <View key={q.id} style={styles.subCard}>
                      <Text style={styles.subTitle}>Q: {q.question}</Text>
                      {q.answer ? <Text style={styles.body}>A: {q.answer}</Text> : null}
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>
        )}
      </View>

      <SizeChartModal
        visible={sizeChartOpen}
        productName={product?.name ?? ""}
        selectedSize={selectedSize}
        chart={sizeChartData}
        loading={sizeChartLoading}
        error={sizeChartError}
        onClose={() => setSizeChartOpen(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.page },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topTitle: { flex: 1, textAlign: "center", fontSize: 14, fontWeight: "600", color: COLORS.ink },
  iconBtn: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { paddingBottom: 40 },
  mainImgWrap: { position: "relative", width: "100%", aspectRatio: 3 / 4, backgroundColor: "#eae7e1" },
  mainImg: { width: "100%", height: "100%" },
  saleBadge: {
    position: "absolute",
    top: 14,
    left: 14,
    backgroundColor: COLORS.red,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  saleBadgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  thumbs: { gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  thumb: { width: 58, height: 72, borderRadius: 8, overflow: "hidden", opacity: 0.6 },
  thumbActive: { opacity: 1, borderWidth: 2, borderColor: COLORS.ink },
  thumbImg: { width: "100%", height: "100%" },
  infoBlock: { padding: 16, gap: 10 },
  name: { fontSize: 18, fontWeight: "700", color: COLORS.ink, lineHeight: 24, textTransform: "uppercase" },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  mrp: { fontSize: 14, color: COLORS.subtle, textDecorationLine: "line-through" },
  price: { fontSize: 19, fontWeight: "700", color: COLORS.ink },
  offPill: { backgroundColor: COLORS.redBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  offPillText: { color: COLORS.red, fontSize: 11, fontWeight: "700" },
  sku: { fontSize: 11.5, color: COLORS.muted },
  section: { gap: 8, marginTop: 8 },
  label: { fontSize: 11.5, fontWeight: "700", color: COLORS.ink, letterSpacing: 0.6 },
  sizeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sizeBtn: {
    minWidth: 48,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  sizeBtnActive: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  sizeHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  sizeChartLink: { fontSize: 12.5, fontWeight: "700", color: COLORS.ink, textDecorationLine: "underline" },
  sizeBtnOos: { borderStyle: "dashed", backgroundColor: COLORS.surfaceAlt },
  sizeText: { fontSize: 13, fontWeight: "600", color: COLORS.ink },
  sizeTextActive: { color: "#fff" },
  sizeTextOos: { color: COLORS.subtle, textDecorationLine: "line-through" },
  oosWrap: { gap: 10, marginTop: 6 },
  oosText: { fontSize: 13, fontWeight: "600", color: COLORS.red },
  notifyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 999,
    backgroundColor: COLORS.ink,
  },
  notifyBtnDone: { backgroundColor: COLORS.greenBg, borderWidth: 1, borderColor: COLORS.green },
  notifyText: { color: "#fff", fontSize: 13, fontWeight: "700", letterSpacing: 0.4 },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.page,
    alignItems: "center",
    justifyContent: "center",
  },
  qtySymbol: { fontSize: 17, fontWeight: "600", color: COLORS.ink },
  qtyValue: { fontSize: 14, fontWeight: "700", color: COLORS.ink, minWidth: 18, textAlign: "center" },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
  addBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 999,
    backgroundColor: COLORS.ink,
  },
  addBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  buyBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: "#fff",
  },
  buyBtnText: { color: COLORS.ink, fontSize: 13, fontWeight: "700" },
  pinBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderStrong,
    paddingVertical: 10,
    marginTop: 8,
  },
  pinInput: { flex: 1, fontSize: 13.5, color: COLORS.ink },
  pinBtn: { fontSize: 12.5, fontWeight: "700", color: COLORS.ink, textDecorationLine: "underline" },
  pinMsg: { fontSize: 12.5, color: COLORS.green, fontWeight: "500" },
  highlights: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 5,
    marginTop: 6,
  },
  highlight: { fontSize: 12.5, color: COLORS.inkSoft },
  body: { fontSize: 13, lineHeight: 20, color: COLORS.muted },
  subCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
  },
  stars: { color: COLORS.orange, fontSize: 13 },
  subTitle: { fontSize: 13, fontWeight: "700", color: COLORS.ink },
});
