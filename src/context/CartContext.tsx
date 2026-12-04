import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import type { CartItem, Product } from '../types';

const GUEST_CART_KEY = 'stride_guest_cart_v1';

interface CartContextValue {
  items: CartItem[];
  loading: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  addItem: (product: Product, size: number, color?: string, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, size: number, quantity: number) => Promise<void>;
  updateSize: (productId: string, oldSize: number, newSize: number, quantity: number) => Promise<void>;
  removeItem: (productId: string, size: number) => Promise<void>;
  refreshCart: () => Promise<void>;
  clearCartAfterOrder: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    if (authLoading) return;
    if (!user) {
      setItems(readGuestCart());
      return;
    }

    setLoading(true);
    try {
      // Merge guest items if any exist upon login
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        const { data } = await api.post('/cart', {
          items: guestItems.map((g) => ({
            productId: g.productId,
            size: g.size,
            color: g.color,
            quantity: g.quantity,
          })),
        });
        localStorage.removeItem(GUEST_CART_KEY);
        setItems(data.items || []);
      } else {
        const { data } = await api.get('/cart');
        setItems(data.items || []);
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [user, authLoading]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = useCallback(
    async (product: Product, size: number, color?: string, quantity = 1) => {
      const selectedColor = color || product.colors[0] || 'Core Black';
      if (!user) {
        setItems((prev) => {
          const next = [...prev];
          const idx = next.findIndex((i) => i.productId === product._id && i.size === size);
          if (idx >= 0) {
            next[idx] = { ...next[idx], quantity: Math.min(20, next[idx].quantity + quantity) };
          } else {
            next.push({ productId: product._id, product, size, color: selectedColor, quantity });
          }
          writeGuestCart(next);
          return next;
        });
        setDrawerOpen(true);
        return;
      }

      const { data } = await api.post('/cart', {
        productId: product._id,
        size,
        color: selectedColor,
        quantity,
      });
      setItems(data.items || []);
      setDrawerOpen(true);
    },
    [user]
  );

  const updateQuantity = useCallback(
    async (productId: string, size: number, quantity: number) => {
      if (!user) {
        setItems((prev) => {
          const next =
            quantity <= 0
              ? prev.filter((i) => !(i.productId === productId && i.size === size))
              : prev.map((i) =>
                  i.productId === productId && i.size === size
                    ? { ...i, quantity: Math.min(20, quantity) }
                    : i
                );
          writeGuestCart(next);
          return next;
        });
        return;
      }
      const { data } = await api.put('/cart', { productId, oldSize: size, size, quantity });
      setItems(data.items || []);
    },
    [user]
  );

  const updateSize = useCallback(
    async (productId: string, oldSize: number, newSize: number, quantity: number) => {
      if (!user) {
        setItems((prev) => {
          const filtered = prev.filter((i) => !(i.productId === productId && i.size === oldSize));
          const target = prev.find((i) => i.productId === productId && i.size === oldSize);
          if (!target) return prev;
          const existingSameSize = filtered.find((i) => i.productId === productId && i.size === newSize);
          if (existingSameSize) {
            existingSameSize.quantity = Math.min(20, existingSameSize.quantity + quantity);
          } else {
            filtered.push({ ...target, size: newSize });
          }
          writeGuestCart(filtered);
          return filtered;
        });
        return;
      }
      const { data } = await api.put('/cart', { productId, oldSize, size: newSize, quantity });
      setItems(data.items || []);
    },
    [user]
  );

  const removeItem = useCallback(
    async (productId: string, size: number) => {
      if (!user) {
        setItems((prev) => {
          const next = prev.filter((i) => !(i.productId === productId && i.size === size));
          writeGuestCart(next);
          return next;
        });
        return;
      }
      const { data } = await api.delete(`/cart/${productId}?size=${size}`);
      setItems(data.items || []);
    },
    [user]
  );

  const clearCartAfterOrder = useCallback(() => {
    localStorage.removeItem(GUEST_CART_KEY);
    setItems([]);
  }, []);

  const totals = useMemo(() => {
    let originalSum = 0;
    let subtotal = 0;
    let count = 0;
    for (const it of items) {
      const unit = it.product.discountPrice ?? it.product.price;
      originalSum += it.product.price * it.quantity;
      subtotal += unit * it.quantity;
      count += it.quantity;
    }
    const discount = Math.max(0, originalSum - subtotal);
    const shipping = subtotal === 0 || subtotal >= 200 ? 0 : 15;
    const total = subtotal + shipping;
    return { itemCount: count, subtotal, discount, shipping, total };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        loading,
        drawerOpen,
        setDrawerOpen,
        ...totals,
        addItem,
        updateQuantity,
        updateSize,
        removeItem,
        refreshCart,
        clearCartAfterOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
