export interface ProductSpecifications {
  upper: string;
  midsole: string;
  outsole: string;
  weight: string;
  drop: string;
  fit: string;
  origin: string;
}

export interface Product {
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
  specifications: ProductSpecifications;
  modelUrl: string | null;
  featured: boolean;
  bestseller: boolean;
  createdAt?: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone?: string;
  createdAt?: string;
}

export interface CartItem {
  productId: string;
  product: Product;
  size: number;
  color: string;
  quantity: number;
}

export interface Address {
  _id: string;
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
}

export interface OrderItem {
  productId: string;
  productCode: string;
  name: string;
  image: string;
  size: number;
  color: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  _id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  shippingAddress: Omit<Address, '_id' | 'isDefault'>;
  subtotal: number;
  discount: number;
  shippingCost: number;
  totalAmount: number;
  paymentMethod: 'stripe' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'demo_paid' | 'failed';
  stripeSessionId?: string;
  orderStatus: 'placed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
}

export interface Review {
  _id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}
