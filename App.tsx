import React, { useEffect, useState } from "react";
import { Platform, Pressable, StatusBar, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api, extractProductImage, extractProductPrice } from "./src/api";
import { getAccessToken, loadBag, saveBag } from "./src/storage";
import { COLORS } from "./src/theme";
import { ViewportWidthContext } from "./src/responsive";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ShopScreen } from "./src/screens/ShopScreen";
import { BagScreen } from "./src/screens/BagScreen";
import { WishlistScreen } from "./src/screens/WishlistScreen";
import { AccountScreen } from "./src/screens/AccountScreen";
import { ProductDetailModal } from "./src/screens/ProductDetailModal";
import { AnnouncementBar } from "./src/components/AnnouncementBar";
import { reportScroll, useIsAtTop, useIsCompact } from "./src/scrollState";
import { Reveal } from "./src/components/Reveal";
import { SearchModal } from "./src/screens/SearchModal";
import { PageModal } from "./src/screens/PageModal";
import { MenuDrawer } from "./src/components/MenuDrawer";
import { SearchOverlay } from "./src/components/SearchOverlay";
import { SocialRail } from "./src/components/SocialRail";
import type { CartItem, MenuItem, Product, TabKey } from "./src/types";

const TABS: Array<{ key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }> = [
  { key: "home", label: "Home", icon: "home-outline", activeIcon: "home" },
  { key: "shop", label: "Shop", icon: "grid-outline", activeIcon: "grid" },
  { key: "bag", label: "Bag", icon: "bag-outline", activeIcon: "bag" },
  { key: "wishlist", label: "Liked", icon: "heart-outline", activeIcon: "heart" },
  { key: "account", label: "Account", icon: "person-outline", activeIcon: "person" },
];

export default function App() {
  const [tab, setTab] = useState<TabKey>("home");
  const [shopPreset, setShopPreset] = useState<{ category?: string; newArrival?: boolean; sale?: boolean; query?: string } | null>(null);
  const [bag, setBag] = useState<CartItem[]>([]);
  const [likedSlugs, setLikedSlugs] = useState<Set<string>>(() => new Set());
  const [wishRefresh, setWishRefresh] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const atTop = useIsAtTop();
  const compact = useIsCompact();
  useEffect(() => reportScroll(0), [tab]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openPage, setOpenPage] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerMenus, setHeaderMenus] = useState<MenuItem[]>([]);
  const [footerMenus, setFooterMenus] = useState<MenuItem[]>([]);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 2400);
  };

  useEffect(() => {
    void loadBag().then(setBag);
    void getAccessToken().then((t) => setIsAuthenticated(Boolean(t)));
    void api
      .getWishlist()
      .then((items) => setLikedSlugs(new Set(items.map((i) => i.product_slug))))
      .catch(() => {});
    void api
      .getMenus()
      .then((all) => {
        setHeaderMenus(all.filter((m) => (m.display_on_menu ?? 1) === 1));
        setFooterMenus(all.filter((m) => m.display_on_menu === 2));
      })
      .catch(() => {});
  }, []);

  const handleNavigateLink = (link?: string | null, label?: string) => {
    const clean = (link ?? "").trim().toLowerCase();
    if (!clean) {
      if (label) showToast(label);
      return;
    }
    if (clean.includes("new_arrival") || clean.includes("newarrival")) {
      setShopPreset({ newArrival: true });
      setTab("shop");
      return;
    }
    if (clean.includes("sale")) {
      setShopPreset({ sale: true });
      setTab("shop");
      return;
    }
    const pageMatch = clean.match(/\/pages\/([^/?#]+)/);
    if (pageMatch) {
      setOpenPage(pageMatch[1]);
      return;
    }
    const colMatch = clean.match(/\/collections\/([^/?#]+)/);
    if (colMatch && colMatch[1] !== "all") {
      setShopPreset({ category: colMatch[1] });
      setTab("shop");
      return;
    }
    if (clean.includes("/products") || clean.includes("/collections/all")) {
      setShopPreset({});
      setTab("shop");
      return;
    }
    if (clean.includes("/wishlist")) {
      setTab("wishlist");
      return;
    }
    if (
      clean.includes("/orders") ||
      clean.includes("/order-tracking") ||
      clean.includes("/return-exchange") ||
      clean.includes("/wallet") ||
      clean.includes("/coupons") ||
      clean.includes("/profile") ||
      clean.includes("/login")
    ) {
      setTab("account");
      return;
    }
    showToast(label || "Opened");
  };

  const updateBag = (next: CartItem[]) => {
    setBag(next);
    void saveBag(next);
  };

  const handleAddToBag = (item: CartItem, goToBag = false) => {
    const existing = bag.find((b) => b.id === item.id);
    const next = existing
      ? bag.map((b) => (b.id === item.id ? { ...b, qty: b.qty + item.qty } : b))
      : [...bag, item];
    updateBag(next);
    if (goToBag) setTab("bag");
  };

  const handleUpdateQty = (id: string, qty: number) => {
    if (qty <= 0) {
      updateBag(bag.filter((b) => b.id !== id));
    } else {
      updateBag(bag.map((b) => (b.id === id ? { ...b, qty } : b)));
    }
  };

  const handleToggleLike = (product: Product) => {
    const slug = product.slug;
    const isLiked = likedSlugs.has(slug);
    const next = new Set(likedSlugs);
    if (isLiked) {
      next.delete(slug);
      setLikedSlugs(next);
      void api.removeFromWishlist(slug).then(() => setWishRefresh((k) => k + 1)).catch(() => {});
      showToast("Removed from Liked");
    } else {
      next.add(slug);
      setLikedSlugs(next);
      const { price } = extractProductPrice(product);
      void api
        .addToWishlist(slug)
        .then(() => setWishRefresh((k) => k + 1))
        .catch(() => {});
      showToast(price > 0 ? "Saved to Liked" : "Saved");
    }
    void extractProductImage(product);
  };

  const handleRemoveWish = (slug: string) => {
    const next = new Set(likedSlugs);
    next.delete(slug);
    setLikedSlugs(next);
    void api.removeFromWishlist(slug).then(() => setWishRefresh((k) => k + 1)).catch(() => {});
  };

  const { width } = useWindowDimensions();
  const [phoneFrame, setPhoneFrame] = useState(true);
  const showPhoneFrame = Platform.OS === "web" && width > 640 && phoneFrame;
  const bagCount = bag.reduce((s, i) => s + i.qty, 0);

  return (
    <SafeAreaProvider>
      <ViewportWidthContext.Provider value={showPhoneFrame ? 370 : width}>
      <View style={showPhoneFrame ? styles.desktopBackdrop : styles.fullRoot}>
        <View style={showPhoneFrame ? styles.phoneShell : styles.fullRoot}>
          {showPhoneFrame && (
            <View style={styles.phoneNotch}>
              <View style={styles.phoneSpeaker} />
            </View>
          )}
          <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
            <StatusBar barStyle="dark-content" />

            {/* Announcement Bar matching pacific_web */}
            <AnnouncementBar atTop={atTop} />

            {/* Brand Header (always visible; search icon opens full SearchOverlay) */}
            <Reveal key="full" variant="fade" duration={300} style={styles.header}>
              <Pressable
                style={styles.menuBtn}
                onPress={() => setMenuOpen(true)}
                accessibilityLabel="Open menu"
                hitSlop={8}
              >
                <Ionicons name="menu-outline" size={26} color={COLORS.ink} />
              </Pressable>
              <Pressable onPress={() => setTab("home")} style={styles.brandWrap}>
                <Text style={styles.brand}>
                  PACIFIC<Text style={styles.brandDot}>.</Text>
                </Text>
              </Pressable>
              <View style={styles.headerActions}>
                {Platform.OS === "web" && width > 640 && (
                  <Pressable
                    style={styles.frameToggle}
                    onPress={() => setPhoneFrame((v) => !v)}
                  >
                    <Ionicons
                      name={phoneFrame ? "expand-outline" : "phone-portrait-outline"}
                      size={14}
                      color={COLORS.ink}
                    />
                  </Pressable>
                )}
                <Pressable style={styles.iconBtn} onPress={() => setSearchOpen(true)} accessibilityLabel="Search" hitSlop={6}>
                  <Ionicons name="search-outline" size={22} color={COLORS.ink} />
                </Pressable>
                <Pressable style={styles.iconBtn} onPress={() => setTab("wishlist")} accessibilityLabel="Liked" hitSlop={6}>
                  <Ionicons
                    name={likedSlugs.size > 0 ? "heart" : "heart-outline"}
                    size={22}
                    color={likedSlugs.size > 0 ? "#e0242b" : COLORS.ink}
                  />
                  {likedSlugs.size > 0 && (
                    <View style={styles.hdrBadge}>
                      <Text style={styles.hdrBadgeText}>{likedSlugs.size}</Text>
                    </View>
                  )}
                </Pressable>
                <Pressable style={styles.iconBtn} onPress={() => setTab("bag")} accessibilityLabel="Bag" hitSlop={6}>
                  <Ionicons name="bag-outline" size={22} color={COLORS.ink} />
                  {bagCount > 0 && (
                    <View style={styles.hdrBadge}>
                      <Text style={styles.hdrBadgeText}>{bagCount}</Text>
                    </View>
                  )}
                </Pressable>
              </View>
            </Reveal>

        {/* Active Screen */}
        <View style={styles.body}>
          {tab === "home" && (
            <HomeScreen
              likedSlugs={likedSlugs}
              footerMenus={footerMenus}
              onOpenProduct={setOpenSlug}
              onOpenSearch={() => setSearchOpen(true)}
              onToggleLike={handleToggleLike}
              onNavigateLink={handleNavigateLink}
              onNavigateShop={(preset) => {
                setShopPreset(preset ?? {});
                setTab("shop");
              }}
            />
          )}
          {tab === "shop" && (
            <ShopScreen
              preset={shopPreset}
              likedSlugs={likedSlugs}
              onOpenProduct={setOpenSlug}
              onToggleLike={handleToggleLike}
            />
          )}
          {tab === "bag" && (
            <BagScreen
              items={bag}
              isAuthenticated={isAuthenticated}
              onUpdateQty={handleUpdateQty}
              onClearBag={() => updateBag([])}
              onRequireLogin={() => setTab("account")}
              onToast={showToast}
            />
          )}
          {tab === "wishlist" && (
            <WishlistScreen
              refreshKey={wishRefresh}
              onOpenProduct={setOpenSlug}
              onRemoveWish={handleRemoveWish}
            />
          )}
          {tab === "account" && (
            <AccountScreen
              isAuthenticated={isAuthenticated}
              onAuthChange={(authed) => {
                setIsAuthenticated(authed);
                setWishRefresh((k) => k + 1);
              }}
              onToast={showToast}
            />
          )}
        </View>

        {/* Bottom Tab Bar */}
        <View style={styles.tabBar}>
          {TABS.map((t) => {
            const active = tab === t.key;
            const badgeCount = t.key === "bag" ? bagCount : t.key === "wishlist" ? likedSlugs.size : 0;
            return (
              <Pressable key={t.key} style={styles.tabItem} onPress={() => setTab(t.key)}>
                <View style={styles.iconWrap}>
                  <Ionicons
                    name={active ? t.activeIcon : t.icon}
                    size={22}
                    color={active ? COLORS.ink : COLORS.muted}
                  />
                  {badgeCount > 0 ? (
                    <View style={[styles.badge, t.key === "wishlist" && { backgroundColor: COLORS.red }]}>
                      <Text style={styles.badgeText}>{badgeCount > 99 ? "99" : badgeCount}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Outside the body, so it stays put when the announcement bar closes */}
        <SocialRail />

        <SearchModal
          visible={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSearch={(term) => {
            setSearchOpen(false);
            setShopPreset({ query: term });
            setTab("shop");
          }}
          onOpenProduct={(slug) => {
            setSearchOpen(false);
            setOpenSlug(slug);
          }}
        />

        <PageModal slug={openPage} onClose={() => setOpenPage(null)} />

        <ProductDetailModal
          slug={openSlug}
          liked={openSlug ? likedSlugs.has(openSlug) : false}
          isAuthenticated={isAuthenticated}
          onClose={() => {
            setOpenSlug(null);
            setWishRefresh((k) => k + 1);
          }}
          onAddToBag={handleAddToBag}
          onToggleLike={handleToggleLike}
          onRequireLogin={() => setTab("account")}
          onToast={showToast}
        />

        <MenuDrawer
          visible={menuOpen}
          menus={headerMenus}
          onClose={() => setMenuOpen(false)}
          onNavigateLink={handleNavigateLink}
        />

        <SearchOverlay
          visible={searchOpen}
          onClose={() => setSearchOpen(false)}
          onOpenProduct={setOpenSlug}
        />

        {toast ? (
          <View style={styles.toast} pointerEvents="none">
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}
          </SafeAreaView>
        </View>
      </View>
      </ViewportWidthContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fullRoot: { flex: 1 },
  desktopBackdrop: {
    flex: 1,
    backgroundColor: "#e6e3dd",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  phoneShell: {
    width: 390,
    maxWidth: "100%",
    height: 820,
    maxHeight: "100%",
    borderRadius: 42,
    borderWidth: 10,
    borderColor: "#171717",
    backgroundColor: COLORS.surface,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 14 },
  },
  phoneNotch: {
    height: 22,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  phoneSpeaker: {
    width: 84,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#171717",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  frameToggle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 4,
  },
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 40,
  },
  menuBtn: { marginRight: 10 },
  compactRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  compactField: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 46, paddingHorizontal: 14, borderRadius: 12, backgroundColor: "#f1eeee" },
  compactPlaceholder: { fontSize: 16, color: COLORS.subtle },
  brandWrap: { flex: 1 },
  iconBtn: { width: 34, height: 36, alignItems: "center", justifyContent: "center" },
  hdrBadge: { position: "absolute", top: 0, right: -2, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: "#e0242b", alignItems: "center", justifyContent: "center" },
  hdrBadgeText: { color: "#fff", fontSize: 10.5, fontWeight: "700" },
  brand: { fontSize: 18, fontWeight: "800", letterSpacing: -0.3, color: COLORS.ink },
  brandDot: { color: COLORS.orange },
  headerRight: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  headerTag: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8, color: COLORS.muted },
  body: { flex: 1, backgroundColor: COLORS.page },
  tabBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 8,
  },
  tabItem: { flex: 1, alignItems: "center", gap: 3 },
  iconWrap: { position: "relative" },
  badge: {
    position: "absolute",
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: COLORS.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#fff", fontSize: 9.5, fontWeight: "700" },
  tabLabel: { fontSize: 10.5, fontWeight: "600", color: COLORS.muted },
  tabLabelActive: { color: COLORS.ink, fontWeight: "700" },
  toast: {
    position: "absolute",
    top: 86,
    alignSelf: "center",
    backgroundColor: COLORS.ink,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    zIndex: 50,
  },
  toastText: { color: "#fff", fontSize: 12.5, fontWeight: "600" },
});
