export type UserRole = "customer" | "admin";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  subtitle: string | null;
  description: string;
  price_cents: number;
  stock: number;
  volume_ml: string | null;
  skin_type: string;
  key_ingredients: string[];
  how_to_use: string | null;
  image_url: string | null;
  is_featured: boolean;
  is_active: boolean;
  rating: number;
  review_count: number;
  created_at?: string;
  updated_at?: string;
  category?: Category | null;
}

export interface CartItemWithProduct {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  product: Product;
}

export type OrderStatus =
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_slug: string | null;
  product_image: string | null;
  unit_price_cents: number;
  quantity: number;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  shipping_city: string;
  shipping_postal_code: string;
  shipping_country: string;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
  payment_method: string;
  payment_status: "paid" | "pending" | "refunded";
  status: OrderStatus;
  user_confirmed: boolean;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
}
