import { API_BASE_URL, API_ORIGIN } from "./config";
import { clearTokens, getAccessToken, getOrCreateSessionKey, getRefreshToken, setTokens } from "./storage";
import type {
  Category,
  Coupon,
  MenuItem,
  OrderRecord,
  Product,
  ProductFacets,
  ProductQuestion,
  ProductSummary,
  ReturnRequestRecord,
  Review,
  SavedAddress,
  SitePage,
  UserProfile,
  WalletData,
} from "./types";

export { API_BASE_URL };

export function resolveImageUrl(raw?: string | null): string {
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
}

export function extractProductPrice(p: Product): { price: number; mrp: number; discount: number } {
  const variants = p.variants ?? [];
  const v = variants.find((x) => (x.stock ?? 1) > 0) ?? variants[0];
  const price = Number(v?.price ?? p.price ?? 0);
  const mrp = Number(v?.mrp ?? p.mrp ?? price);
  const rawDisc = Number(v?.discount_percentage ?? p.discount_percentage ?? 0);
  const discount =
    rawDisc > 0
      ? Math.round(rawDisc)
      : mrp > price && mrp > 0
        ? Math.round(((mrp - price) / mrp) * 100)
        : 0;
  return { price, mrp: Math.max(mrp, price), discount };
}

export function extractProductImage(p: Product): string {
  const first = p.images?.[0];
  return resolveImageUrl(
    first?.image_url ?? first?.image ?? p.image_url ?? p.image ?? p.thumbnail ?? "",
  );
}

export function extractCategoryName(p: Product): string {
  if (p.category_name) return p.category_name;
  if (typeof p.category === "string") return p.category;
  return p.category?.name ?? "";
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = await getRefreshToken();
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) {
      await clearTokens();
      return null;
    }
    const data = (await res.json()) as { access?: string; refresh?: string };
    if (data.access) {
      await setTokens(data.access, data.refresh ?? refresh);
      return data.access;
    }
    return null;
  } catch {
    return null;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  const [token, sessionKey] = await Promise.all([getAccessToken(), getOrCreateSessionKey()]);
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Session-Key": sessionKey,
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401 && retryOn401 && token) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      return apiFetch<T>(path, options, false);
    }
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const msg =
      typeof data === "object" && data !== null && "detail" in data
        ? String((data as Record<string, unknown>).detail ?? "Request failed.")
        : typeof data === "object" && data !== null && "message" in data
          ? String((data as Record<string, unknown>).message ?? "Request failed.")
          : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray((data as { results: unknown }).results)
  ) {
    return (data as { results: T[] }).results;
  }
  return [];
}

export const api = {
  async getCategories(): Promise<Category[]> {
    const data = await apiFetch<unknown>("/categories/");
    return extractList<Category>(data);
  },

  async getPage(slug: string): Promise<SitePage> {
    return apiFetch<SitePage>(`/pages/${encodeURIComponent(slug)}/`);
  },

  async getMenus(): Promise<MenuItem[]> {
    const data = await apiFetch<unknown>("/menus/");
    return extractList<MenuItem>(data);
  },

  async getFacets(): Promise<ProductFacets> {
    return apiFetch<ProductFacets>("/products/facets/");
  },

  async getProducts(params: Record<string, string | number | boolean | undefined> = {}): Promise<{
    items: Product[];
    count: number;
  }> {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== false) {
        qs.set(k, String(v));
      }
    });
    const query = qs.toString();
    const data = await apiFetch<unknown>(`/products/${query ? `?${query}` : ""}`);
    const items = extractList<Product>(data);
    const count =
      typeof data === "object" && data !== null && "count" in data
        ? Number((data as { count: number }).count)
        : items.length;
    return { items, count };
  },

  async getProduct(slug: string): Promise<Product> {
    return apiFetch<Product>(`/products/${encodeURIComponent(slug)}/`);
  },

  async getProductReviews(slug: string): Promise<Review[]> {
    const data = await apiFetch<unknown>(`/products/${encodeURIComponent(slug)}/reviews/`);
    return extractList<Review>(data);
  },

  async getProductQuestions(slug: string): Promise<ProductQuestion[]> {
    const data = await apiFetch<unknown>(`/products/${encodeURIComponent(slug)}/questions/`);
    return extractList<ProductQuestion>(data);
  },

  async getFeaturedReviews(): Promise<Review[]> {
    const data = await apiFetch<unknown>("/reviews/");
    return extractList<Review>(data);
  },

  async getCoupons(): Promise<Coupon[]> {
    const data = await apiFetch<unknown>("/coupons/");
    return extractList<Coupon>(data);
  },

  async applyCoupon(code: string, subtotal: number): Promise<{
    code: string;
    description: string;
    discount_amount: string;
  }> {
    return apiFetch("/coupons/apply/", {
      method: "POST",
      body: JSON.stringify({ code, subtotal }),
    });
  },

  async checkPincode(pincode: string): Promise<{
    serviceable?: boolean;
    delivery_message?: string;
    city?: string;
    state?: string;
  }> {
    return apiFetch(`/check-pincode/?pincode=${encodeURIComponent(pincode)}`);
  },

  async getWishlist(): Promise<ProductSummary[]> {
    const data = await apiFetch<unknown>("/wishlist/");
    return extractList<ProductSummary>(data);
  },

  async addToWishlist(productSlug: string, size = ""): Promise<void> {
    await apiFetch("/wishlist/", {
      method: "POST",
      body: JSON.stringify({ product_slug: productSlug, size }),
    });
  },

  async removeFromWishlist(productSlug: string): Promise<void> {
    await apiFetch(`/wishlist/${encodeURIComponent(productSlug)}/`, { method: "DELETE" });
  },

  async getRecentlyViewed(): Promise<ProductSummary[]> {
    const data = await apiFetch<unknown>("/recently-viewed/");
    return extractList<ProductSummary>(data);
  },

  async trackRecentlyViewed(productSlug: string): Promise<void> {
    await apiFetch("/recently-viewed/", {
      method: "POST",
      body: JSON.stringify({ product_slug: productSlug }),
    }).catch(() => {});
  },

  async sendOtp(mobile: string): Promise<{ message?: string }> {
    return apiFetch("/send-otp/", {
      method: "POST",
      body: JSON.stringify({ mobile }),
    });
  },

  async verifyOtp(mobile: string, otp: string): Promise<{ access: string; refresh: string }> {
    const sessionKey = await getOrCreateSessionKey();
    const res = await apiFetch<{ access: string; refresh: string }>("/verify-otp/", {
      method: "POST",
      body: JSON.stringify({ mobile, otp, session_key: sessionKey }),
    });
    await setTokens(res.access, res.refresh);
    return res;
  },

  async logout(): Promise<void> {
    const refresh = await getRefreshToken();
    if (refresh) {
      await fetch(`${API_BASE_URL}/logout/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      }).catch(() => {});
    }
    await clearTokens();
  },

  async getProfile(): Promise<UserProfile> {
    const data = await apiFetch<{ profile?: UserProfile; data?: UserProfile }>("/profile/");
    return data.profile ?? data.data ?? (data as UserProfile);
  },

  async updateProfile(payload: Partial<UserProfile>): Promise<UserProfile> {
    const data = await apiFetch<{ profile?: UserProfile; data?: UserProfile }>("/profile/", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return data.profile ?? data.data ?? (data as UserProfile);
  },

  async getAddresses(): Promise<SavedAddress[]> {
    const data = await apiFetch<unknown>("/addresses/");
    return extractList<SavedAddress>(data);
  },

  async deleteAddress(id: number): Promise<void> {
    await apiFetch(`/addresses/${encodeURIComponent(id)}/`, { method: "DELETE" });
  },

  async getOrders(): Promise<OrderRecord[]> {
    const data = await apiFetch<unknown>("/orders/");
    return extractList<OrderRecord>(data);
  },

  async placeOrder(payload: Record<string, unknown>): Promise<OrderRecord> {
    return apiFetch<OrderRecord>("/orders/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async getWallet(): Promise<WalletData> {
    return apiFetch<WalletData>("/wallet/");
  },

  async getReturnRequests(): Promise<ReturnRequestRecord[]> {
    const data = await apiFetch<unknown>("/return-requests/");
    return extractList<ReturnRequestRecord>(data);
  },

  async getStockNotifications(productSlug: string): Promise<Array<{ size: string }>> {
    const data = await apiFetch<unknown>(
      `/stock-notifications/?product_slug=${encodeURIComponent(productSlug)}`,
    );
    return extractList<{ size: string }>(data);
  },

  async notifyStock(productSlug: string, size: string): Promise<{ detail: string }> {
    return apiFetch("/stock-notifications/", {
      method: "POST",
      body: JSON.stringify({ product_slug: productSlug, size }),
    });
  },

  async getSizeChart(productSlug: string): Promise<{
    id: number | string;
    name: string;
    slug: string;
    garmentType?: string;
    toleranceNote?: string;
    diagramImage?: string | null;
    defaultUnit?: "cm" | "in";
    columns?: string[];
    notesHeading?: string;
    howToMeasure?: Array<{ label: string; description: string }>;
    rows?: Array<{
      id: number | string;
      sizeLabel: string;
      order?: number;
      measurementsCm?: Record<string, string | number>;
      measurementsIn?: Record<string, string | number>;
    }>;
  }> {
    return apiFetch(`/products/${encodeURIComponent(productSlug)}/size-chart/`);
  },
};
