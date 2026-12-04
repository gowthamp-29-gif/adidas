import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { isMongoConnected } from '../config/db.ts';
import { readLocalDb, writeLocalDb, type LocalProduct } from '../config/localStore.ts';
import { UserModel } from '../models/User.ts';
import { ProductModel } from '../models/Product.ts';
import { CartModel } from '../models/Cart.ts';
import { AddressModel } from '../models/Address.ts';
import { OrderModel } from '../models/Order.ts';
import { WishlistModel } from '../models/Wishlist.ts';
import { ReviewModel } from '../models/Review.ts';
import { SEED_PRODUCTS } from '../seed/productData.ts';

function genId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function toPlain<T>(doc: any): T {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (obj._id !== undefined) obj._id = String(obj._id);
  if (obj.userId !== undefined) obj.userId = String(obj.userId);
  return obj as T;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function ensureSeedProducts(): Promise<void> {
  if (isMongoConnected()) {
    const count = await ProductModel.countDocuments();
    if (count < 50) {
      for (const item of SEED_PRODUCTS) {
        await ProductModel.updateOne(
          { productId: item.productId },
          { $setOnInsert: item },
          { upsert: true }
        );
      }
      console.log(`[Seed] Verified ${SEED_PRODUCTS.length} products in MongoDB`);
    }
    return;
  }

  const db = readLocalDb();
  if (db.products.length < 50) {
    const existingIds = new Set(db.products.map((p) => p.productId));
    const now = new Date().toISOString();
    for (const item of SEED_PRODUCTS) {
      if (!existingIds.has(item.productId)) {
        db.products.push({
          _id: genId(),
          ...item,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    writeLocalDb(db);
    console.log(`[Seed] Loaded ${db.products.length} products into local store`);
  }
}

// ==================== USERS ====================

export async function findUserByEmail(email: string) {
  const cleanEmail = String(email).trim().toLowerCase();
  if (isMongoConnected()) {
    const doc = await UserModel.findOne({ email: cleanEmail });
    return doc ? toPlain<any>(doc) : null;
  }
  const db = readLocalDb();
  return db.users.find((u) => u.email === cleanEmail) || null;
}

export async function findUserById(id: string) {
  if (isMongoConnected()) {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await UserModel.findById(id);
    return doc ? toPlain<any>(doc) : null;
  }
  const db = readLocalDb();
  return db.users.find((u) => u._id === id) || null;
}

export async function countAdmins(): Promise<number> {
  if (isMongoConnected()) {
    return UserModel.countDocuments({ role: 'admin' });
  }
  const db = readLocalDb();
  return db.users.filter((u) => u.role === 'admin').length;
}

export async function createUser(data: {
  name: string;
  email: string;
  passwordHash: string;
  role?: 'customer' | 'admin';
  phone?: string;
}) {
  const cleanEmail = String(data.email).trim().toLowerCase();
  if (isMongoConnected()) {
    const doc = await UserModel.create({
      name: data.name,
      email: cleanEmail,
      passwordHash: data.passwordHash,
      role: data.role || 'customer',
      phone: data.phone || '',
    });
    return toPlain<any>(doc);
  }
  const db = readLocalDb();
  const now = new Date().toISOString();
  const user = {
    _id: genId(),
    name: data.name,
    email: cleanEmail,
    passwordHash: data.passwordHash,
    role: data.role || ('customer' as const),
    phone: data.phone || '',
    createdAt: now,
    updatedAt: now,
  };
  db.users.push(user);
  writeLocalDb(db);
  return user;
}

export async function updateUser(
  userId: string,
  updates: Partial<{ name: string; phone: string; passwordHash: string; role: 'customer' | 'admin' }>
) {
  if (isMongoConnected()) {
    if (!mongoose.isValidObjectId(userId)) return null;
    const doc = await UserModel.findByIdAndUpdate(userId, { $set: updates }, { new: true });
    return doc ? toPlain<any>(doc) : null;
  }
  const db = readLocalDb();
  const idx = db.users.findIndex((u) => u._id === userId);
  if (idx === -1) return null;
  db.users[idx] = { ...db.users[idx], ...updates, updatedAt: new Date().toISOString() };
  writeLocalDb(db);
  return db.users[idx];
}

export async function listCustomers() {
  if (isMongoConnected()) {
    const users = await UserModel.find({}).select('-passwordHash').sort({ createdAt: -1 });
    return users.map((u) => toPlain<any>(u));
  }
  const db = readLocalDb();
  return db.users
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ passwordHash: _pw, ...rest }) => rest);
}

// ==================== PRODUCTS ====================

export interface ProductQuery {
  search?: string;
  category?: string;
  gender?: string;
  collectionTag?: string;
  size?: number;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  bestseller?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

export async function queryProducts(q: ProductQuery) {
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(60, Math.max(1, Number(q.limit) || 12));

  if (isMongoConnected()) {
    const filter: Record<string, any> = {};
    if (q.search) {
      const re = new RegExp(escapeRegex(q.search.trim()), 'i');
      filter.$or = [{ name: re }, { category: re }, { collectionTag: re }, { productId: re }, { description: re }];
    }
    if (q.category && q.category !== 'All') filter.category = String(q.category);
    if (q.gender && q.gender !== 'all') filter.gender = { $in: [String(q.gender), 'unisex'] };
    if (q.collectionTag && q.collectionTag !== 'All') filter.collectionTag = String(q.collectionTag);
    if (q.size && Number.isFinite(q.size)) filter.sizes = Number(q.size);
    if (q.featured !== undefined) filter.featured = Boolean(q.featured);
    if (q.bestseller !== undefined) filter.bestseller = Boolean(q.bestseller);
    if (q.minPrice !== undefined || q.maxPrice !== undefined) {
      filter.price = {};
      if (q.minPrice !== undefined && Number.isFinite(q.minPrice)) filter.price.$gte = Number(q.minPrice);
      if (q.maxPrice !== undefined && Number.isFinite(q.maxPrice)) filter.price.$lte = Number(q.maxPrice);
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (q.sort === 'price_asc') sortObj = { price: 1 };
    else if (q.sort === 'price_desc') sortObj = { price: -1 };
    else if (q.sort === 'popular') sortObj = { reviewCount: -1, rating: -1 };
    else if (q.sort === 'newest') sortObj = { createdAt: -1 };

    const total = await ProductModel.countDocuments(filter);
    const docs = await ProductModel.find(filter)
      .sort(sortObj)
      .skip((page - 1) * limit)
      .limit(limit);

    return {
      products: docs.map((d) => toPlain<LocalProduct>(d)),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  const db = readLocalDb();
  let items = db.products.slice();

  if (q.search) {
    const term = q.search.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term) ||
        p.collectionTag.toLowerCase().includes(term) ||
        p.productId.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term)
    );
  }
  if (q.category && q.category !== 'All') {
    items = items.filter((p) => p.category === q.category);
  }
  if (q.gender && q.gender !== 'all') {
    items = items.filter((p) => p.gender === q.gender || p.gender === 'unisex');
  }
  if (q.collectionTag && q.collectionTag !== 'All') {
    items = items.filter((p) => p.collectionTag === q.collectionTag);
  }
  if (q.size && Number.isFinite(q.size)) {
    items = items.filter((p) => p.sizes.includes(Number(q.size)));
  }
  if (q.featured !== undefined) {
    items = items.filter((p) => p.featured === q.featured);
  }
  if (q.bestseller !== undefined) {
    items = items.filter((p) => p.bestseller === q.bestseller);
  }
  if (q.minPrice !== undefined && Number.isFinite(q.minPrice)) {
    items = items.filter((p) => (p.discountPrice ?? p.price) >= Number(q.minPrice));
  }
  if (q.maxPrice !== undefined && Number.isFinite(q.maxPrice)) {
    items = items.filter((p) => (p.discountPrice ?? p.price) <= Number(q.maxPrice));
  }

  if (q.sort === 'price_asc') {
    items.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
  } else if (q.sort === 'price_desc') {
    items.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
  } else if (q.sort === 'popular') {
    items.sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating);
  } else {
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const total = items.length;
  const start = (page - 1) * limit;
  const paged = items.slice(start, start + limit);

  return {
    products: paged,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function findProductByIdOrSlug(idOrSlug: string): Promise<LocalProduct | null> {
  const key = String(idOrSlug).trim();
  if (isMongoConnected()) {
    let doc = null;
    if (mongoose.isValidObjectId(key)) {
      doc = await ProductModel.findById(key);
    }
    if (!doc) {
      doc = await ProductModel.findOne({ $or: [{ slug: key }, { productId: key }] });
    }
    return doc ? toPlain<LocalProduct>(doc) : null;
  }

  const db = readLocalDb();
  return db.products.find((p) => p._id === key || p.slug === key || p.productId === key) || null;
}

export async function createProductRecord(data: any): Promise<LocalProduct> {
  if (isMongoConnected()) {
    const doc = await ProductModel.create(data);
    return toPlain<LocalProduct>(doc);
  }
  const db = readLocalDb();
  const now = new Date().toISOString();
  const product: LocalProduct = {
    _id: genId(),
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  db.products.unshift(product);
  writeLocalDb(db);
  return product;
}

export async function updateProductRecord(id: string, updates: any): Promise<LocalProduct | null> {
  if (isMongoConnected()) {
    let doc = null;
    if (mongoose.isValidObjectId(id)) {
      doc = await ProductModel.findByIdAndUpdate(id, { $set: updates }, { new: true });
    } else {
      doc = await ProductModel.findOneAndUpdate({ $or: [{ productId: id }, { slug: id }] }, { $set: updates }, { new: true });
    }
    return doc ? toPlain<LocalProduct>(doc) : null;
  }
  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p._id === id || p.productId === id || p.slug === id);
  if (idx === -1) return null;
  db.products[idx] = { ...db.products[idx], ...updates, updatedAt: new Date().toISOString() };
  writeLocalDb(db);
  return db.products[idx];
}

export async function deleteProductRecord(id: string): Promise<boolean> {
  if (isMongoConnected()) {
    if (mongoose.isValidObjectId(id)) {
      const res = await ProductModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const res = await ProductModel.findOneAndDelete({ $or: [{ productId: id }, { slug: id }] });
    return Boolean(res);
  }
  const db = readLocalDb();
  const before = db.products.length;
  db.products = db.products.filter((p) => p._id !== id && p.productId !== id && p.slug !== id);
  if (db.products.length !== before) {
    writeLocalDb(db);
    return true;
  }
  return false;
}

// ==================== CART ====================

export async function getCartForUser(userId: string) {
  if (isMongoConnected()) {
    const doc = await CartModel.findOne({ userId });
    const items = doc ? doc.items : [];
    const hydrated = [];
    for (const item of items) {
      const product = await findProductByIdOrSlug(String(item.productId));
      if (product) {
        hydrated.push({
          productId: product._id,
          product,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
        });
      }
    }
    return hydrated;
  }

  const db = readLocalDb();
  const cart = db.carts.find((c) => c.userId === userId);
  if (!cart) return [];
  return cart.items
    .map((item) => {
      const product = db.products.find((p) => p._id === item.productId || p.productId === item.productId);
      if (!product) return null;
      return {
        productId: product._id,
        product,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
      };
    })
    .filter(Boolean);
}

export async function saveCartItemsForUser(
  userId: string,
  items: { productId: string; size: number; color: string; quantity: number }[]
) {
  if (isMongoConnected()) {
    await CartModel.findOneAndUpdate(
      { userId },
      { $set: { items } },
      { upsert: true, new: true }
    );
    return getCartForUser(userId);
  }
  const db = readLocalDb();
  const idx = db.carts.findIndex((c) => c.userId === userId);
  const now = new Date().toISOString();
  if (idx === -1) {
    db.carts.push({ _id: genId(), userId, items, updatedAt: now });
  } else {
    db.carts[idx].items = items;
    db.carts[idx].updatedAt = now;
  }
  writeLocalDb(db);
  return getCartForUser(userId);
}

// ==================== ADDRESSES ====================

export async function listAddressesForUser(userId: string) {
  if (isMongoConnected()) {
    const docs = await AddressModel.find({ userId }).sort({ isDefault: -1, createdAt: -1 });
    return docs.map((d) => toPlain<any>(d));
  }
  const db = readLocalDb();
  return db.addresses
    .filter((a) => a.userId === userId)
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || b.createdAt.localeCompare(a.createdAt));
}

export async function createAddressForUser(userId: string, data: any) {
  if (isMongoConnected()) {
    if (data.isDefault) {
      await AddressModel.updateMany({ userId }, { $set: { isDefault: false } });
    }
    const existingCount = await AddressModel.countDocuments({ userId });
    const doc = await AddressModel.create({
      ...data,
      userId,
      isDefault: existingCount === 0 ? true : Boolean(data.isDefault),
    });
    return toPlain<any>(doc);
  }
  const db = readLocalDb();
  const userAddrs = db.addresses.filter((a) => a.userId === userId);
  const makeDefault = userAddrs.length === 0 ? true : Boolean(data.isDefault);
  if (makeDefault) {
    db.addresses.forEach((a) => {
      if (a.userId === userId) a.isDefault = false;
    });
  }
  const now = new Date().toISOString();
  const addr = {
    _id: genId(),
    userId,
    fullName: data.fullName,
    phone: data.phone,
    email: data.email,
    houseNumber: data.houseNumber,
    street: data.street,
    city: data.city,
    state: data.state,
    postalCode: data.postalCode,
    country: data.country,
    isDefault: makeDefault,
    createdAt: now,
    updatedAt: now,
  };
  db.addresses.push(addr);
  writeLocalDb(db);
  return addr;
}

export async function updateAddressForUser(userId: string, addressId: string, data: any) {
  if (isMongoConnected()) {
    if (!mongoose.isValidObjectId(addressId)) return null;
    if (data.isDefault) {
      await AddressModel.updateMany({ userId }, { $set: { isDefault: false } });
    }
    const doc = await AddressModel.findOneAndUpdate(
      { _id: addressId, userId },
      { $set: data },
      { new: true }
    );
    return doc ? toPlain<any>(doc) : null;
  }
  const db = readLocalDb();
  const idx = db.addresses.findIndex((a) => a._id === addressId && a.userId === userId);
  if (idx === -1) return null;
  if (data.isDefault) {
    db.addresses.forEach((a) => {
      if (a.userId === userId) a.isDefault = false;
    });
  }
  db.addresses[idx] = { ...db.addresses[idx], ...data, updatedAt: new Date().toISOString() };
  writeLocalDb(db);
  return db.addresses[idx];
}

export async function deleteAddressForUser(userId: string, addressId: string): Promise<boolean> {
  if (isMongoConnected()) {
    if (!mongoose.isValidObjectId(addressId)) return false;
    const res = await AddressModel.findOneAndDelete({ _id: addressId, userId });
    return Boolean(res);
  }
  const db = readLocalDb();
  const before = db.addresses.length;
  db.addresses = db.addresses.filter((a) => !(a._id === addressId && a.userId === userId));
  if (db.addresses.length !== before) {
    writeLocalDb(db);
    return true;
  }
  return false;
}

// ==================== ORDERS ====================

export async function createOrderRecord(data: any) {
  if (isMongoConnected()) {
    const doc = await OrderModel.create(data);
    return toPlain<any>(doc);
  }
  const db = readLocalDb();
  const now = new Date().toISOString();
  const order = {
    _id: genId(),
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  db.orders.unshift(order);
  writeLocalDb(db);
  return order;
}

export async function listOrdersForUser(userId: string) {
  if (isMongoConnected()) {
    const docs = await OrderModel.find({ userId }).sort({ createdAt: -1 });
    return docs.map((d) => toPlain<any>(d));
  }
  const db = readLocalDb();
  return db.orders
    .filter((o) => o.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllOrders() {
  if (isMongoConnected()) {
    const docs = await OrderModel.find({}).sort({ createdAt: -1 });
    return docs.map((d) => toPlain<any>(d));
  }
  const db = readLocalDb();
  return db.orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function findOrderById(orderId: string) {
  if (isMongoConnected()) {
    let doc = null;
    if (mongoose.isValidObjectId(orderId)) {
      doc = await OrderModel.findById(orderId);
    }
    if (!doc) {
      doc = await OrderModel.findOne({ orderNumber: orderId });
    }
    return doc ? toPlain<any>(doc) : null;
  }
  const db = readLocalDb();
  return db.orders.find((o) => o._id === orderId || o.orderNumber === orderId) || null;
}

export async function updateOrderStatusRecord(orderId: string, updates: { orderStatus?: string; paymentStatus?: string }) {
  if (isMongoConnected()) {
    let doc = null;
    if (mongoose.isValidObjectId(orderId)) {
      doc = await OrderModel.findByIdAndUpdate(orderId, { $set: updates }, { new: true });
    } else {
      doc = await OrderModel.findOneAndUpdate({ orderNumber: orderId }, { $set: updates }, { new: true });
    }
    return doc ? toPlain<any>(doc) : null;
  }
  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o._id === orderId || o.orderNumber === orderId);
  if (idx === -1) return null;
  db.orders[idx] = { ...db.orders[idx], ...updates, updatedAt: new Date().toISOString() } as any;
  writeLocalDb(db);
  return db.orders[idx];
}

// ==================== WISHLIST ====================

export async function getWishlistForUser(userId: string): Promise<LocalProduct[]> {
  if (isMongoConnected()) {
    const doc = await WishlistModel.findOne({ userId });
    if (!doc || !doc.products.length) return [];
    const docs = await ProductModel.find({ _id: { $in: doc.products } });
    return docs.map((d) => toPlain<LocalProduct>(d));
  }
  const db = readLocalDb();
  const wl = db.wishlists.find((w) => w.userId === userId);
  if (!wl) return [];
  return db.products.filter((p) => wl.products.includes(p._id) || wl.products.includes(p.productId));
}

export async function addWishlistProduct(userId: string, productId: string) {
  const product = await findProductByIdOrSlug(productId);
  if (!product) return null;
  if (isMongoConnected()) {
    await WishlistModel.findOneAndUpdate(
      { userId },
      { $addToSet: { products: product._id } },
      { upsert: true }
    );
    return getWishlistForUser(userId);
  }
  const db = readLocalDb();
  const idx = db.wishlists.findIndex((w) => w.userId === userId);
  const now = new Date().toISOString();
  if (idx === -1) {
    db.wishlists.push({ _id: genId(), userId, products: [product._id], updatedAt: now });
  } else if (!db.wishlists[idx].products.includes(product._id)) {
    db.wishlists[idx].products.push(product._id);
    db.wishlists[idx].updatedAt = now;
  }
  writeLocalDb(db);
  return getWishlistForUser(userId);
}

export async function removeWishlistProduct(userId: string, productId: string) {
  const product = await findProductByIdOrSlug(productId);
  const targetId = product ? product._id : productId;
  if (isMongoConnected()) {
    await WishlistModel.findOneAndUpdate({ userId }, { $pull: { products: targetId } });
    return getWishlistForUser(userId);
  }
  const db = readLocalDb();
  const idx = db.wishlists.findIndex((w) => w.userId === userId);
  if (idx !== -1) {
    db.wishlists[idx].products = db.wishlists[idx].products.filter((id) => id !== targetId && id !== productId);
    db.wishlists[idx].updatedAt = new Date().toISOString();
    writeLocalDb(db);
  }
  return getWishlistForUser(userId);
}

// ==================== REVIEWS ====================

export async function listReviewsForProduct(productId: string) {
  const product = await findProductByIdOrSlug(productId);
  const canonicalId = product ? product._id : productId;
  if (isMongoConnected()) {
    const docs = await ReviewModel.find({
      $or: [{ productId: canonicalId }, ...(product ? [{ productId: product.productId }] : [])],
    }).sort({ createdAt: -1 });
    return docs.map((d) => toPlain<any>(d));
  }
  const db = readLocalDb();
  return db.reviews
    .filter((r) => r.productId === canonicalId || (product && r.productId === product.productId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function hasUserPurchasedProduct(userId: string, productId: string): Promise<boolean> {
  const orders = await listOrdersForUser(userId);
  return orders.some(
    (o) =>
      o.orderStatus !== 'cancelled' &&
      o.items.some((item: any) => item.productId === productId || item.productCode === productId)
  );
}

export async function createReviewRecord(data: {
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
}) {
  if (isMongoConnected()) {
    const doc = await ReviewModel.create(data);
    const reviews = await listReviewsForProduct(data.productId);
    if (reviews.length > 0) {
      const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
      await updateProductRecord(data.productId, {
        rating: Number(avg.toFixed(1)),
        reviewCount: reviews.length,
      });
    }
    return toPlain<any>(doc);
  }
  const db = readLocalDb();
  const now = new Date().toISOString();
  const review = {
    _id: genId(),
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  db.reviews.unshift(review);
  const productReviews = db.reviews.filter((r) => r.productId === data.productId);
  const pIdx = db.products.findIndex((p) => p._id === data.productId);
  if (pIdx !== -1 && productReviews.length > 0) {
    const avg = productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length;
    db.products[pIdx].rating = Number(avg.toFixed(1));
    db.products[pIdx].reviewCount = productReviews.length;
  }
  writeLocalDb(db);
  return review;
}
