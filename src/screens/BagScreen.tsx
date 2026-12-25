import { reportScroll } from "../scrollState";
import React, { useEffect, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { COLORS, formatInr } from "../theme";
import type { AppliedCoupon, CartItem, Coupon, OrderRecord } from "../types";

type Props = {
  items: CartItem[];
  isAuthenticated: boolean;
  onUpdateQty: (id: string, qty: number) => void;
  onClearBag: () => void;
  onRequireLogin: () => void;
  onToast: (msg: string) => void;
};

const COD_FEE = 99;

export function BagScreen({
  items,
  isAuthenticated,
  onUpdateQty,
  onClearBag,
  onRequireLogin,
  onToast,
}: Props) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponErr, setCouponErr] = useState("");

  const [walletBalance, setWalletBalance] = useState(0);
  const [useWallet, setUseWallet] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<"upi" | "cod">("upi");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");

  const [placing, setPlacing] = useState(false);
  const [orderErr, setOrderErr] = useState("");
  const [confirmed, setConfirmed] = useState<OrderRecord | null>(null);

  useEffect(() => {
    void api.getCoupons().then(setCoupons).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setWalletBalance(0);
      setUseWallet(false);
      return;
    }
    void api
      .getWallet()
      .then((w) => setWalletBalance(Number(w.balance ?? 0)))
      .catch(() => {});
    void api
      .getProfile()
      .then((p) => {
        setFullName((cur) => cur || [p.first_name, p.last_name].filter(Boolean).join(" "));
        setMobile((cur) => cur || (p.mobile ?? "").replace(/\D/g, "").slice(-10));
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.qty, 0), [items]);
  const mrpTotal = useMemo(() => items.reduce((s, i) => s + Math.max(i.mrp, i.price) * i.qty, 0), [items]);
  const mrpDiscount = Math.max(0, mrpTotal - subtotal);
  const couponDiscount = appliedCoupon ? Math.min(appliedCoupon.discount_amount, subtotal) : 0;
  const codFee = paymentMethod === "cod" ? COD_FEE : 0;
  const beforeWallet = Math.max(0, subtotal - couponDiscount + codFee);
  const walletUsed = useWallet && walletBalance > 0 ? Math.min(walletBalance, beforeWallet) : 0;
  const grandTotal = Math.max(0, beforeWallet - walletUsed);

  const applyCoupon = async (codeRaw: string) => {
    const code = codeRaw.trim().toUpperCase();
    if (!code) return;
    setCouponErr("");
    try {
      const res = await api.applyCoupon(code, subtotal);
      setAppliedCoupon({
        code: res.code,
        description: res.description,
        discount_amount: Number(res.discount_amount ?? 0),
      });
      setCouponInput(res.code);
      onToast(`Coupon ${res.code} applied!`);
    } catch (e) {
      setAppliedCoupon(null);
      setCouponErr(e instanceof Error ? e.message : "Invalid coupon.");
    }
  };

  const handlePlaceOrder = async () => {
    setOrderErr("");
    if (!isAuthenticated) {
      onRequireLogin();
      onToast("Please login with OTP to place your order.");
      return;
    }
    if (!fullName.trim() || !/^[6-9]\d{9}$/.test(mobile.trim()) || !address.trim() || !city.trim() || !/^[1-9]\d{5}$/.test(pincode.trim())) {
      setOrderErr("Please fill name, 10-digit mobile, address, city, and 6-digit PIN.");
      return;
    }
    setPlacing(true);
    try {
      const order = await api.placeOrder({
        full_name: fullName.trim(),
        mobile: mobile.trim(),
        address: address.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        payment_method: paymentMethod,
        ...(appliedCoupon ? { coupon_code: appliedCoupon.code } : {}),
        ...(useWallet && walletBalance > 0 ? { use_wallet: true } : {}),
        items: items.map((i) => ({
          id: i.id,
          slug: i.slug,
          name: i.name,
          sku: i.sku,
          size: i.size,
          price: i.price,
          mrp: i.mrp,
          qty: i.qty,
          image: i.image,
        })),
      });
      setConfirmed(order);
      setAppliedCoupon(null);
      setUseWallet(false);
      onClearBag();
    } catch (e) {
      setOrderErr(e instanceof Error ? e.message : "Unable to place order.");
    } finally {
      setPlacing(false);
    }
  };

  if (confirmed) {
    return (
      <View style={styles.confirmWrap}>
        <View style={styles.confirmIcon}>
          <Ionicons name="checkmark" size={34} color={COLORS.green} />
        </View>
        <Text style={styles.confirmTitle}>Order Confirmed!</Text>
        <Text style={styles.confirmSub}>Order #{confirmed.order_number}</Text>
        <Text style={styles.confirmSub}>
          {confirmed.payment_label} · {formatInr(confirmed.grand_total)}
        </Text>
        <Pressable style={styles.primaryBtn} onPress={() => setConfirmed(null)}>
          <Text style={styles.primaryBtnText}>Continue Shopping</Text>
        </Pressable>
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View style={styles.confirmWrap}>
        <Ionicons name="bag-outline" size={44} color={COLORS.subtle} />
        <Text style={styles.confirmTitle}>Your bag is empty</Text>
        <Text style={styles.confirmSub}>Add pieces from Home or Shop to check out.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      scrollEventThrottle={32}
      onScroll={(e) => reportScroll(e.nativeEvent.contentOffset.y)}
    >
      <Text style={styles.heading}>Your Bag ({items.reduce((s, i) => s + i.qty, 0)})</Text>

      {items.map((item) => (
        <View key={item.id} style={styles.itemCard}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.itemImg} resizeMode="cover" />
          ) : (
            <View style={styles.itemImg} />
          )}
          <View style={styles.itemInfo}>
            <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
            <Text style={styles.itemMeta}>Size {item.size}</Text>
            <View style={styles.itemBottom}>
              <View style={styles.qtyPill}>
                <Pressable onPress={() => onUpdateQty(item.id, item.qty - 1)} hitSlop={8}>
                  <Text style={styles.qtyBtn}>−</Text>
                </Pressable>
                <Text style={styles.qtyNum}>{item.qty}</Text>
                <Pressable onPress={() => onUpdateQty(item.id, item.qty + 1)} hitSlop={8}>
                  <Text style={styles.qtyBtn}>+</Text>
                </Pressable>
              </View>
              <Text style={styles.itemPrice}>{formatInr(item.price * item.qty)}</Text>
            </View>
          </View>
        </View>
      ))}

      {/* Coupons */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>APPLY COUPON</Text>
          {appliedCoupon ? (
            <Pressable onPress={() => { setAppliedCoupon(null); setCouponInput(""); }}>
              <Text style={styles.removeLink}>Remove</Text>
            </Pressable>
          ) : null}
        </View>
        {appliedCoupon ? (
          <View style={styles.couponApplied}>
            <Text style={styles.couponAppliedText}>
              ✓ {appliedCoupon.code} · Save {formatInr(couponDiscount)}
            </Text>
          </View>
        ) : (
          <View style={styles.couponRow}>
            <TextInput
              value={couponInput}
              onChangeText={(t) => setCouponInput(t.toUpperCase())}
              placeholder="Enter coupon code"
              placeholderTextColor={COLORS.subtle}
              autoCapitalize="characters"
              style={styles.couponInput}
            />
            <Pressable style={styles.applyBtn} onPress={() => void applyCoupon(couponInput)}>
              <Text style={styles.applyBtnText}>Apply</Text>
            </Pressable>
          </View>
        )}
        {couponErr ? <Text style={styles.errText}>{couponErr}</Text> : null}
        {!appliedCoupon && coupons.length > 0 && (
          <View style={styles.chips}>
            {coupons.map((c) => (
              <Pressable key={c.code} style={styles.chip} onPress={() => void applyCoupon(c.code)}>
                <Text style={styles.chipCode}>{c.code}</Text>
                <Text style={styles.chipDesc}>{c.description}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Store Wallet */}
      {walletBalance > 0 && (
        <Pressable
          style={[styles.walletCard, useWallet && styles.walletCardActive]}
          onPress={() => setUseWallet((v) => !v)}
        >
          <Ionicons
            name={useWallet ? "checkbox" : "square-outline"}
            size={20}
            color={useWallet ? COLORS.green : COLORS.muted}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.walletTitle}>Use Store Wallet</Text>
            <Text style={styles.itemMeta}>Available balance: {formatInr(walletBalance)}</Text>
          </View>
          <Text style={styles.walletVal}>
            {useWallet ? `−${formatInr(walletUsed)}` : formatInr(walletBalance)}
          </Text>
        </Pressable>
      )}

      {/* Delivery & Payment */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>DELIVERY ADDRESS</Text>
        <TextInput value={fullName} onChangeText={setFullName} placeholder="Full name *" placeholderTextColor={COLORS.subtle} style={styles.input} />
        <TextInput value={mobile} onChangeText={(t) => setMobile(t.replace(/\D/g, "").slice(0, 10))} keyboardType="phone-pad" placeholder="10-digit mobile *" placeholderTextColor={COLORS.subtle} style={styles.input} />
        <TextInput value={address} onChangeText={setAddress} placeholder="Street address *" placeholderTextColor={COLORS.subtle} style={styles.input} />
        <View style={styles.twoCol}>
          <TextInput value={city} onChangeText={setCity} placeholder="City *" placeholderTextColor={COLORS.subtle} style={[styles.input, { flex: 1 }]} />
          <TextInput value={pincode} onChangeText={(t) => setPincode(t.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" placeholder="PIN code *" placeholderTextColor={COLORS.subtle} style={[styles.input, { flex: 1 }]} />
        </View>

        <Text style={[styles.cardTitle, { marginTop: 8 }]}>PAYMENT METHOD</Text>
        <View style={styles.payRow}>
          <Pressable
            style={[styles.payCard, paymentMethod === "upi" && styles.payCardActive]}
            onPress={() => setPaymentMethod("upi")}
          >
            <Text style={styles.payTitle}>UPI</Text>
            <Text style={styles.itemMeta}>Free · Instant</Text>
          </Pressable>
          <Pressable
            style={[styles.payCard, paymentMethod === "cod" && styles.payCardActive]}
            onPress={() => setPaymentMethod("cod")}
          >
            <Text style={styles.payTitle}>Cash on Delivery</Text>
            <Text style={styles.itemMeta}>+₹{COD_FEE} fee</Text>
          </Pressable>
        </View>
      </View>

      {/* Price Summary */}
      <View style={styles.card}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total MRP</Text>
          <Text style={styles.totalVal}>{formatInr(mrpTotal)}</Text>
        </View>
        {mrpDiscount > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Discount</Text>
            <Text style={styles.greenVal}>−{formatInr(mrpDiscount)}</Text>
          </View>
        )}
        {couponDiscount > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Coupon ({appliedCoupon?.code})</Text>
            <Text style={styles.greenVal}>−{formatInr(couponDiscount)}</Text>
          </View>
        )}
        {walletUsed > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Store Wallet</Text>
            <Text style={styles.greenVal}>−{formatInr(walletUsed)}</Text>
          </View>
        )}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Shipping</Text>
          <Text style={styles.greenVal}>FREE</Text>
        </View>
        {codFee > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>COD Handling Fee</Text>
            <Text style={styles.totalVal}>{formatInr(codFee)}</Text>
          </View>
        )}
        <View style={styles.divider} />
        <View style={styles.totalRow}>
          <Text style={styles.grandLabel}>To Pay</Text>
          <Text style={styles.grandVal}>{formatInr(grandTotal)}</Text>
        </View>
      </View>

      {orderErr ? <Text style={styles.errText}>{orderErr}</Text> : null}

      <Pressable
        style={styles.primaryBtn}
        disabled={placing}
        onPress={() => void handlePlaceOrder()}
      >
        <Text style={styles.primaryBtnText}>
          {placing ? "Placing Order…" : `Place Order · ${formatInr(grandTotal)}`}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.page },
  content: { padding: 16, paddingBottom: 38, gap: 12 },
  heading: { fontSize: 19, fontWeight: "700", color: COLORS.ink },
  itemCard: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemImg: { width: 68, height: 88, borderRadius: 8, backgroundColor: "#eae7e1" },
  itemInfo: { flex: 1, justifyContent: "space-between" },
  itemName: { fontSize: 13.5, fontWeight: "600", color: COLORS.ink },
  itemMeta: { fontSize: 12, color: COLORS.muted },
  itemBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  qtyPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.page,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  qtyBtn: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  qtyNum: { fontSize: 13, fontWeight: "700", color: COLORS.ink },
  itemPrice: { fontSize: 14, fontWeight: "700", color: COLORS.ink },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 11.5, fontWeight: "700", color: COLORS.ink, letterSpacing: 0.6 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  removeLink: { color: COLORS.orangeDark, fontSize: 12, fontWeight: "600", textDecorationLine: "underline" },
  couponRow: { flexDirection: "row", gap: 8 },
  couponInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.ink,
  },
  applyBtn: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  applyBtnText: { color: "#fff", fontSize: 12.5, fontWeight: "700" },
  couponApplied: {
    backgroundColor: COLORS.greenBg,
    borderWidth: 1,
    borderColor: "#b7dfc2",
    borderRadius: 8,
    padding: 10,
  },
  couponAppliedText: { color: COLORS.green, fontSize: 13, fontWeight: "700" },
  chips: { gap: 6 },
  chip: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipCode: { fontSize: 11.5, fontWeight: "700", color: COLORS.orangeDark },
  chipDesc: { fontSize: 11, color: COLORS.muted },
  walletCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 13,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  walletCardActive: { backgroundColor: COLORS.greenBg, borderColor: COLORS.green },
  walletTitle: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  walletVal: { fontSize: 13.5, fontWeight: "700", color: COLORS.green },
  input: {
    flexShrink: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13.5,
    color: COLORS.ink,
    backgroundColor: COLORS.surfaceAlt,
  },
  twoCol: { flexDirection: "row", gap: 8, width: "100%" },
  payRow: { flexDirection: "row", gap: 8 },
  payCard: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
  },
  payCardActive: { borderColor: COLORS.ink, borderWidth: 1.5, backgroundColor: "#fff" },
  payTitle: { fontSize: 13, fontWeight: "700", color: COLORS.ink },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  totalLabel: { fontSize: 13, color: COLORS.muted },
  totalVal: { fontSize: 13, fontWeight: "600", color: COLORS.ink },
  greenVal: { fontSize: 13, fontWeight: "700", color: COLORS.green },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 4 },
  grandLabel: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  grandVal: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  errText: { color: COLORS.red, fontSize: 12.5, fontWeight: "500" },
  primaryBtn: {
    height: 50,
    borderRadius: 999,
    backgroundColor: COLORS.ink,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  primaryBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  confirmWrap: {
    flex: 1,
    backgroundColor: COLORS.page,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 12,
  },
  confirmIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.greenBg,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmTitle: { fontSize: 20, fontWeight: "700", color: COLORS.ink },
  confirmSub: { fontSize: 13.5, color: COLORS.muted, textAlign: "center" },
});
