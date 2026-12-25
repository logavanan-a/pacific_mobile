import { reportScroll } from "../scrollState";
import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { Spinner } from "../components/Spinner";
import { COLORS, formatDate, formatInr } from "../theme";
import type {
  Coupon,
  OrderRecord,
  ReturnRequestRecord,
  SavedAddress,
  UserProfile,
  WalletData,
} from "../types";

type SubView = "menu" | "profile" | "addresses" | "orders" | "wallet" | "coupons" | "returns" | "support";

type Props = {
  isAuthenticated: boolean;
  onAuthChange: (authed: boolean) => void;
  onToast: (msg: string) => void;
};

export function AccountScreen({ isAuthenticated, onAuthChange, onToast }: Props) {
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authErr, setAuthErr] = useState("");

  const [subView, setSubView] = useState<SubView>("menu");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [editFirst, setEditFirst] = useState("");
  const [editLast, setEditLast] = useState("");
  const [editGender, setEditGender] = useState("male");
  const [savingProfile, setSavingProfile] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [returns, setReturns] = useState<ReturnRequestRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setProfile(null);
      setSubView("menu");
      return;
    }
    setLoading(true);
    void Promise.all([
      api.getProfile().catch(() => null),
      api.getAddresses().catch(() => []),
      api.getOrders().catch(() => []),
      api.getWallet().catch(() => null),
      api.getCoupons().catch(() => []),
      api.getReturnRequests().catch(() => []),
    ])
      .then(([p, a, o, w, c, r]) => {
        setProfile(p);
        setEditFirst(p?.first_name ?? "");
        setEditLast(p?.last_name ?? "");
        setEditGender((p?.gender ?? "male").toLowerCase());
        setAddresses(a);
        setOrders(o);
        setWallet(w);
        setCoupons(c);
        setReturns(r);
      })
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const handleSendOtp = async () => {
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setAuthErr("Enter a valid 10-digit mobile number.");
      return;
    }
    setAuthLoading(true);
    setAuthErr("");
    try {
      await api.sendOtp(mobile.trim());
      setOtpSent(true);
      onToast("OTP sent! Enter the 6-digit code.");
    } catch (e) {
      setAuthErr(e instanceof Error ? e.message : "Failed to send OTP.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp.trim())) {
      setAuthErr("Enter the 6-digit OTP.");
      return;
    }
    setAuthLoading(true);
    setAuthErr("");
    try {
      await api.verifyOtp(mobile.trim(), otp.trim());
      setOtpSent(false);
      setOtp("");
      onAuthChange(true);
      onToast("Signed in successfully!");
    } catch (e) {
      setAuthErr(e instanceof Error ? e.message : "Invalid OTP.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await api.logout();
    onAuthChange(false);
    onToast("Logged out.");
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.authWrap}>
        <View style={styles.authCard}>
          <Text style={styles.eyebrow}>PACIFIC. ACCOUNT</Text>
          <Text style={styles.authTitle}>Sign in with OTP</Text>
          <Text style={styles.authSub}>
            Access your orders, live tracking, store wallet, coupons, and return requests.
          </Text>
          <TextInput
            value={mobile}
            onChangeText={(t) => setMobile(t.replace(/\D/g, "").slice(0, 10))}
            keyboardType="phone-pad"
            placeholder="10-digit mobile number"
            placeholderTextColor={COLORS.subtle}
            style={styles.input}
          />
          {otpSent && (
            <TextInput
              value={otp}
              onChangeText={(t) => setOtp(t.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              placeholder="Enter 6-digit OTP"
              placeholderTextColor={COLORS.subtle}
              style={styles.input}
            />
          )}
          {authErr ? <Text style={styles.errText}>{authErr}</Text> : null}
          <Pressable
            style={styles.primaryBtn}
            disabled={authLoading}
            onPress={() => void (otpSent ? handleVerifyOtp() : handleSendOtp())}
          >
            <Text style={styles.primaryBtnText}>
              {authLoading ? "Please wait…" : otpSent ? "Verify & Sign In" : "Send OTP"}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Spinner label="Loading account…" />
      </View>
    );
  }

  const displayName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "Customer";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      scrollEventThrottle={32}
      onScroll={(e) => reportScroll(e.nativeEvent.contentOffset.y)}
    >
      {subView !== "menu" && (
        <Pressable style={styles.backBtn} onPress={() => setSubView("menu")}>
          <Ionicons name="arrow-back" size={18} color={COLORS.ink} />
          <Text style={styles.backText}>Back to Account</Text>
        </Pressable>
      )}

      {subView === "menu" && (
        <>
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>{displayName}</Text>
              {profile?.mobile ? <Text style={styles.profileMeta}>+91 {profile.mobile}</Text> : null}
              {profile?.email ? <Text style={styles.profileMeta}>{profile.email}</Text> : null}
            </View>
          </View>

          <View style={styles.menuCard}>
            <MenuItem
              icon="person-outline"
              label="Profile Information"
              onPress={() => setSubView("profile")}
            />
            <MenuItem
              icon="location-outline"
              label={`Manage Addresses (${addresses.length})`}
              onPress={() => setSubView("addresses")}
            />
            <MenuItem
              icon="receipt-outline"
              label={`Order History (${orders.length})`}
              onPress={() => setSubView("orders")}
            />
            <MenuItem
              icon="wallet-outline"
              label={`Store Wallet · ${formatInr(wallet?.balance ?? 0)}`}
              onPress={() => setSubView("wallet")}
            />
            <MenuItem
              icon="pricetag-outline"
              label={`Coupon Details (${coupons.length})`}
              onPress={() => setSubView("coupons")}
            />
            <MenuItem
              icon="return-up-back-outline"
              label={`Return / Exchange (${returns.length})`}
              onPress={() => setSubView("returns")}
            />
            <MenuItem
              icon="headset-outline"
              label="24x7 Customer Care Support"
              onPress={() => setSubView("support")}
            />
          </View>

          <Pressable style={styles.logoutBtn} onPress={() => void handleLogout()}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.red} />
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </>
      )}

      {subView === "profile" && (
        <View style={styles.list}>
          <Text style={styles.heading}>Profile Information</Text>
          <View style={styles.card}>
            <Text style={styles.profileMeta}>First name</Text>
            <TextInput value={editFirst} onChangeText={setEditFirst} style={styles.input} placeholder="First name" />
            <Text style={styles.profileMeta}>Last name</Text>
            <TextInput value={editLast} onChangeText={setEditLast} style={styles.input} placeholder="Last name" />
            <Text style={styles.profileMeta}>Gender</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {["male", "female"].map((g) => (
                <Pressable
                  key={g}
                  onPress={() => setEditGender(g)}
                  style={[
                    styles.badge,
                    { paddingVertical: 8, paddingHorizontal: 16 },
                    editGender === g && { backgroundColor: COLORS.ink },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      editGender === g && { color: "#fff" },
                    ]}
                  >
                    {g}
                  </Text>
                </Pressable>
              ))}
            </View>
            {profile?.email ? <Text style={styles.profileMeta}>Email: {profile.email}</Text> : null}
            {profile?.mobile ? <Text style={styles.profileMeta}>Mobile: +91 {profile.mobile}</Text> : null}
            <Pressable
              style={[styles.primaryBtn, { marginTop: 8 }]}
              disabled={savingProfile}
              onPress={() => {
                setSavingProfile(true);
                void api
                  .updateProfile({
                    first_name: editFirst.trim(),
                    last_name: editLast.trim(),
                    gender: editGender,
                  })
                  .then((updated) => {
                    setProfile(updated);
                    onToast("Profile updated!");
                  })
                  .catch((e) => onToast(e instanceof Error ? e.message : "Update failed"))
                  .finally(() => setSavingProfile(false));
              }}
            >
              <Text style={styles.primaryBtnText}>{savingProfile ? "Saving…" : "Save Changes"}</Text>
            </Pressable>
          </View>
        </View>
      )}

      {subView === "addresses" && (
        <View style={styles.list}>
          <Text style={styles.heading}>Manage Addresses ({addresses.length})</Text>
          {addresses.length === 0 ? (
            <Text style={styles.empty}>No saved addresses yet.</Text>
          ) : (
            addresses.map((addr) => (
              <View key={addr.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{addr.full_name}</Text>
                  <Pressable
                    onPress={() => {
                      void api
                        .deleteAddress(addr.id)
                        .then(() => {
                          setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
                          onToast("Address removed.");
                        })
                        .catch(() => onToast("Could not remove address."));
                    }}
                  >
                    <Text style={{ color: COLORS.red, fontSize: 12, fontWeight: "700" }}>Delete</Text>
                  </Pressable>
                </View>
                <Text style={styles.profileMeta}>
                  {addr.address}, {addr.city}{addr.state ? `, ${addr.state}` : ""} — {addr.pincode}
                </Text>
                <Text style={styles.profileMeta}>+91 {addr.mobile}</Text>
              </View>
            ))
          )}
        </View>
      )}

      {subView === "support" && (
        <View style={styles.list}>
          <Text style={styles.heading}>24x7 Customer Care Support</Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>We&apos;re here to help</Text>
            <Text style={styles.profileMeta}>
              Questions about your order, delivery, return/exchange, or store wallet? Reach out anytime.
            </Text>
            <Text style={styles.cardTitle}>support@pacific.co.in</Text>
            <Text style={styles.profileMeta}>Mon – Sun · 24x7 Support</Text>
          </View>
        </View>
      )}

      {subView === "orders" && (
        <View style={styles.list}>
          <Text style={styles.heading}>My Orders ({orders.length})</Text>
          {orders.length === 0 ? (
            <Text style={styles.empty}>No orders yet.</Text>
          ) : (
            orders.map((o) => (
              <View key={o.order_number} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>#{o.order_number}</Text>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{o.status_label}</Text>
                  </View>
                </View>
                <Text style={styles.profileMeta}>
                  {o.items.map((i) => `${i.product_name} (${i.size} ×${i.qty})`).join(", ")}
                </Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.profileMeta}>{formatDate(o.server_created_on)} · {o.payment_label}</Text>
                  <Text style={styles.price}>{formatInr(o.grand_total)}</Text>
                </View>
                {Number(o.coupon_discount ?? 0) > 0 && (
                  <Text style={styles.greenMeta}>Coupon ({o.coupon_code}): −{formatInr(o.coupon_discount ?? 0)}</Text>
                )}
                {Number(o.wallet_amount ?? 0) > 0 && (
                  <Text style={styles.greenMeta}>Store Wallet Used: −{formatInr(o.wallet_amount ?? 0)}</Text>
                )}
              </View>
            ))
          )}
        </View>
      )}

      {subView === "wallet" && (
        <View style={styles.list}>
          <View style={styles.walletHero}>
            <Text style={styles.eyebrow}>PACIFIC. STORE WALLET</Text>
            <Text style={styles.walletAmount}>{formatInr(wallet?.balance ?? 0)}</Text>
            <View style={styles.walletStats}>
              <Text style={styles.walletStat}>Credited: {formatInr(wallet?.total_credited ?? 0)}</Text>
              <Text style={styles.walletStat}>Used: {formatInr(wallet?.total_debited ?? 0)}</Text>
            </View>
          </View>
          <Text style={styles.heading}>Transactions ({wallet?.transactions.length ?? 0})</Text>
          {(wallet?.transactions ?? []).length === 0 ? (
            <Text style={styles.empty}>No wallet transactions yet.</Text>
          ) : (
            wallet?.transactions.map((t) => (
              <View key={t.id} style={[styles.card, styles.rowBetween]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t.source_label}{t.reference ? ` · ${t.reference}` : ""}</Text>
                  <Text style={styles.profileMeta}>{t.description || formatDate(t.server_created_on)}</Text>
                </View>
                <Text style={t.transaction_type === "credit" ? styles.credit : styles.price}>
                  {t.transaction_type === "credit" ? "+" : "−"}{formatInr(t.amount)}
                </Text>
              </View>
            ))
          )}
        </View>
      )}

      {subView === "coupons" && (
        <View style={styles.list}>
          <Text style={styles.heading}>Available Coupons ({coupons.length})</Text>
          {coupons.map((c) => (
            <View key={c.code} style={[styles.card, { borderStyle: "dashed" }]}>
              <Text style={styles.couponCode}>{c.code}</Text>
              <Text style={styles.profileName}>{c.description}</Text>
              <Text style={styles.profileMeta}>Min order: {formatInr(c.min_order_amount)}</Text>
            </View>
          ))}
        </View>
      )}

      {subView === "returns" && (
        <View style={styles.list}>
          <Text style={styles.heading}>Return / Exchange Requests ({returns.length})</Text>
          {returns.length === 0 ? (
            <Text style={styles.empty}>No return or exchange requests yet.</Text>
          ) : (
            returns.map((r) => (
              <View key={r.request_number} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{r.request_number} · {r.request_type_label}</Text>
                  <View style={[styles.badge, r.request_status === "completed" && styles.badgeGreen]}>
                    <Text style={[styles.badgeText, r.request_status === "completed" && { color: COLORS.green }]}>
                      {r.status_label}
                    </Text>
                  </View>
                </View>
                <Text style={styles.profileMeta}>{r.product_name} · Order #{r.order_number}</Text>
                <Text style={styles.profileMeta}>{r.reason_label} · {formatDate(r.server_created_on)}</Text>
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

function MenuItem({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.menuItem} onPress={onPress}>
      <Ionicons name={icon} size={20} color={COLORS.ink} />
      <Text style={styles.menuLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={COLORS.subtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.page },
  container: { flex: 1, backgroundColor: COLORS.page },
  content: { padding: 16, paddingBottom: 38, gap: 14 },
  authWrap: { flex: 1, backgroundColor: COLORS.page, justifyContent: "center", padding: 20 },
  authCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
    gap: 12,
  },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 1.2, color: COLORS.orangeDark },
  authTitle: { fontSize: 22, fontWeight: "700", color: COLORS.ink },
  authSub: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: COLORS.surfaceAlt,
  },
  errText: { color: COLORS.red, fontSize: 12.5, fontWeight: "500" },
  primaryBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: COLORS.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "700" },
  profileName: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  profileMeta: { fontSize: 12.5, color: COLORS.muted },
  greenMeta: { fontSize: 12, fontWeight: "700", color: COLORS.green },
  menuCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0ede8",
  },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: COLORS.ink },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.red,
    backgroundColor: "#fff",
  },
  logoutText: { color: COLORS.red, fontSize: 13.5, fontWeight: "700" },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { fontSize: 13.5, fontWeight: "600", color: COLORS.ink },
  heading: { fontSize: 17, fontWeight: "700", color: COLORS.ink },
  list: { gap: 10 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 5,
  },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  cardTitle: { fontSize: 13.5, fontWeight: "700", color: COLORS.ink },
  badge: { backgroundColor: COLORS.orangeBg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  badgeGreen: { backgroundColor: COLORS.greenBg },
  badgeText: { fontSize: 10.5, fontWeight: "700", color: COLORS.orangeDark, textTransform: "uppercase" },
  price: { fontSize: 14, fontWeight: "700", color: COLORS.ink },
  credit: { fontSize: 14, fontWeight: "700", color: COLORS.green },
  walletHero: { backgroundColor: COLORS.ink, borderRadius: 16, padding: 20, gap: 6 },
  walletAmount: { color: "#fff", fontSize: 32, fontWeight: "700" },
  walletStats: { flexDirection: "row", gap: 16, marginTop: 6 },
  walletStat: { color: "rgba(255,255,255,0.75)", fontSize: 12.5 },
  couponCode: { fontSize: 14, fontWeight: "700", color: COLORS.orangeDark, letterSpacing: 1 },
  empty: { fontSize: 13.5, color: COLORS.muted },
});
