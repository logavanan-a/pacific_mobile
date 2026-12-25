export type ProductImage = {
  id?: number;
  image?: string;
  image_url?: string;
  order?: number;
};

export type ProductVariant = {
  id: number;
  sku?: string;
  size?: string;
  size_name?: string;
  color?: string;
  color_name?: string;
  price: string | number;
  mrp?: string | number;
  stock: number;
  in_stock?: boolean;
  available?: boolean;
  discount_percentage?: number;
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  product_code?: string;
  description?: string;
  category?: string | { name?: string; slug?: string };
  category_name?: string;
  brand?: string;
  fit?: string;
  pattern?: string;
  material?: string;
  occasion?: string;
  sleeves?: string;
  is_new_arrival?: boolean;
  is_featured?: boolean;
  image?: string;
  image_url?: string;
  thumbnail?: string;
  images?: ProductImage[];
  variants?: ProductVariant[];
  price?: string | number;
  mrp?: string | number;
  discount_percentage?: number;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  image?: string | null;
  parent?: string | null;
  product_count?: number;
};

export type SitePage = {
  slug: string;
  title: string;
  eyebrow?: string;
  intro?: string;
  layout?: "text" | "faq";
  sections: { heading: string; body: string }[];
};

export type ProductFacets = {
  brands: string[];
  genders: string[];
  colors: string[];
  sizes: string[];
  fits: string[];
  patterns: string[];
  materials: string[];
  occasions: string[];
  sleeves: string[];
};

export type Coupon = {
  code: string;
  description: string;
  discount_type: "percent" | "flat";
  discount_value: string | number;
  min_order_amount: string | number;
  max_discount_amount: string | number | null;
};

export type AppliedCoupon = {
  code: string;
  description: string;
  discount_amount: number;
};

export type CartItem = {
  id: string;
  slug: string;
  name: string;
  sku?: string;
  size: string;
  price: number;
  mrp: number;
  qty: number;
  image: string;
};

export type OrderItem = {
  id: number;
  product_slug: string;
  product_name: string;
  sku: string;
  size: string;
  color: string;
  image_url: string;
  price: string | number;
  mrp: string | number;
  qty: number;
};

export type OrderRecord = {
  id: number;
  order_number: string;
  full_name: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  payment_method: string;
  payment_label: string;
  order_status: string;
  status_label: string;
  status_note: string;
  subtotal: string | number;
  mrp_total: string | number;
  discount_total: string | number;
  coupon_code?: string;
  coupon_discount?: string | number;
  wallet_amount?: string | number;
  cod_fee: string | number;
  grand_total: string | number;
  server_created_on: string;
  items: OrderItem[];
};

export type WalletTransaction = {
  id: number;
  transaction_type: "credit" | "debit";
  amount: string | number;
  source_label: string;
  reference: string;
  description: string;
  server_created_on: string;
};

export type WalletData = {
  balance: string | number;
  total_credited: string | number;
  total_debited: string | number;
  pending_refund_amount: string | number;
  pending_refund_count: number;
  transactions: WalletTransaction[];
};

export type ReturnRequestRecord = {
  id: number;
  request_number: string;
  order_number: string;
  product_name: string;
  image_url: string;
  request_type_label: string;
  reason_label: string;
  exchange_size: string;
  refund_mode_label: string;
  request_status: string;
  status_label: string;
  server_created_on: string;
};

export type ProductSummary = {
  product_slug: string;
  product_name: string;
  product_code?: string;
  category_name?: string;
  price: string | number;
  mrp: string | number;
  discount_percentage: number;
  image_url: string;
  size?: string;
};

export type Review = {
  id: number;
  reviewer_name: string;
  rating: number;
  title?: string;
  body: string;
  product_name?: string;
  product_slug?: string;
  image_url?: string;
  server_created_on?: string;
};

export type ProductQuestion = {
  id: number;
  asker_name: string;
  question: string;
  answer: string;
  server_created_on: string;
};

export type UserProfile = {
  first_name?: string;
  last_name?: string;
  email?: string;
  mobile?: string;
  gender?: string;
};

export type SavedAddress = {
  id: number;
  full_name: string;
  mobile: string;
  email?: string;
  address: string;
  city: string;
  state?: string;
  pincode: string;
  address_type?: string;
  is_default?: boolean;
};

export type MenuItem = {
  id: number | string;
  name: string;
  slug?: string | null;
  app_link?: string | null;
  icon?: string | null;
  display_on_menu?: number;
  sub_menus?: MenuItem[];
};

export type TabKey = "home" | "shop" | "bag" | "wishlist" | "account";
