import fs from 'node:fs';
import path from 'node:path';

export interface LocalUser {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'customer' | 'admin';
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalProduct {
  _id: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  gender: 'men' | 'women' | 'unisex';
  collectionTag: string;
  description: string;
  price: number;
  discountPrice: number | null;
  images: string[];
  sizes: number[];
  colors: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  specifications: {
    upper: string;
    midsole: string;
    outsole: string;
    weight: string;
    drop: string;
    fit: string;
    origin: string;
  };
  modelUrl: string | null;
  featured: boolean;
  bestseller: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocalCart {
  _id: string;
  userId: string;
  items: { productId: string; size: number; color: string; quantity: number }[];
  updatedAt: string;
}

export interface LocalAddress {
  _id: string;
  userId: string;
  fullName: string;
  phone: string;
  email: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocalOrder {
  _id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  items: {
    productId: string;
    productCode: string;
    name: string;
    image: string;
    size: number;
    color: string;
    quantity: number;
    unitPrice: number;
  }[];
  shippingAddress: {
    fullName: string;
    phone: string;
    email: string;
    houseNumber: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  subtotal: number;
  discount: number;
  shippingCost: number;
  totalAmount: number;
  paymentMethod: 'stripe' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'demo_paid' | 'failed';
  stripeSessionId?: string;
  orderStatus: 'placed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface LocalWishlist {
  _id: string;
  userId: string;
  products: string[];
  updatedAt: string;
}

export interface LocalReview {
  _id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocalDbSchema {
  users: LocalUser[];
  products: LocalProduct[];
  carts: LocalCart[];
  addresses: LocalAddress[];
  orders: LocalOrder[];
  wishlists: LocalWishlist[];
  reviews: LocalReview[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

const EMPTY_DB: LocalDbSchema = {
  users: [],
  products: [],
  carts: [],
  addresses: [],
  orders: [],
  wishlists: [],
  reviews: [],
};

let cache: LocalDbSchema | null = null;

export function readLocalDb(): LocalDbSchema {
  if (cache) return cache;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    cache = structuredClone(EMPTY_DB);
    fs.writeFileSync(DB_FILE, JSON.stringify(cache, null, 2));
    return cache;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
    cache = {
      users: parsed.users || [],
      products: parsed.products || [],
      carts: parsed.carts || [],
      addresses: parsed.addresses || [],
      orders: parsed.orders || [],
      wishlists: parsed.wishlists || [],
      reviews: parsed.reviews || [],
    };
    return cache;
  } catch {
    cache = structuredClone(EMPTY_DB);
    return cache;
  }
}

export function writeLocalDb(db: LocalDbSchema): void {
  cache = db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}
