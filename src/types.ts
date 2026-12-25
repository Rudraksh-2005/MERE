export interface User {
  id: string;
  name: string;
  email: string;
  role: 'shopper' | 'seller' | 'admin';
  city?: string;
}

export interface StoryChapter {
  title: string;
  body: string;
  highlight: string;
}

export interface Brand {
  id: string;
  slug: string;
  owner_id: string;
  name: string;
  tagline: string;
  origin_city: string;
  origin_state: string;
  region?: string;
  craft_tradition?: string;
  founded_year: number;
  founder_name: string;
  founder_quote: string;
  story_chapters: StoryChapter[];
  aesthetic_tags: string[];
  values_badges: string[];
  accent_color: string;
  hero_art: string;
  image_url?: string | null;
  verification_status?: 'pending' | 'verified' | 'rejected';
  followers_count: number;
  discovery_views: number;
  is_rising: boolean;
  is_hidden_gem?: boolean;
  is_new_noticed?: boolean;
}

export interface ProductVariant {
  name: string;
  options: string[];
}

export interface Product {
  id: string;
  brand_id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  price_inr: number;
  compare_at_inr: number | null;
  description: string;
  why_it_exists: string;
  materials: string;
  craft_origin: string;
  variants: ProductVariant[];
  personality_tags: string[];
  interest_tags: string[];
  occasion_tags: string[];
  art_theme: {
    palette: string[];
    motif: string;
    badge: string;
  };
  image_url?: string | null;
  craft_tags?: string[];
  stock: number;
  is_featured: boolean;
  is_launch_drop: boolean;
  is_weekly_drop?: boolean;
  rating: number;
  reviews_count: number;
  brand_name: string;
  brand_slug: string;
  origin_city: string;
  origin_state?: string;
  brand_tagline?: string;
  accent_color: string;
  founder_name?: string;
  aesthetic_tags?: string[];
  values_badges?: string[];
}

export interface Review {
  id: string;
  product_id: string;
  author_name: string;
  author_city: string;
  rating: number;
  title: string;
  body: string;
  verified_purchase: boolean | number;
  created_at: string;
}

export interface Campaign {
  id: string;
  brand_id: string;
  brand_name: string;
  brand_slug: string;
  origin_city: string;
  accent_color: string;
  title: string;
  subtitle: string;
  promo_code: string;
  discount_percent: number;
  ends_at: string;
  status: string;
}

export interface CartItem {
  product: Product;
  variant: string;
  quantity: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  brand_id: string;
  product_name: string;
  brand_name: string;
  variant: string;
  quantity: number;
  unit_price_inr: number;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: {
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
  payment_method: string;
  payment_status: string;
  promo_code: string | null;
  discount_inr: number;
  shipping_inr: number;
  total_inr: number;
  status: string;
  refund_status?: string;
  refund_amount_inr?: number;
  tracking_partner: string;
  tracking_id: string;
  return_reason: string | null;
  created_at: string;
  items: OrderItem[];
}
