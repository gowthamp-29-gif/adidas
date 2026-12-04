import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import type { Product } from '../types';

const GUEST_WISHLIST_KEY = 'stride_guest_wishlist_v1';

interface WishlistContextValue {
  items: Product[];
  loading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: Product) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      try {
        const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
        setItems(raw ? JSON.parse(raw) : []);
      } catch {
        setItems([]);
      }
      return;
    }

    setLoading(true);
    api
      .get('/wishlist')
      .then(({ data }) => setItems(data.products || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const isWishlisted = useCallback(
    (productId: string) => items.some((p) => p._id === productId || p.productId === productId),
    [items]
  );

  const toggleWishlist = useCallback(
    async (product: Product) => {
      const exists = isWishlisted(product._id);
      if (!user) {
        setItems((prev) => {
          const next = exists ? prev.filter((p) => p._id !== product._id) : [product, ...prev];
          try {
            localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        return;
      }

      if (exists) {
        const { data } = await api.delete(`/wishlist/${product._id}`);
        setItems(data.products || []);
      } else {
        const { data } = await api.post('/wishlist', { productId: product._id });
        setItems(data.products || []);
      }
    },
    [user, isWishlisted]
  );

  const removeFromWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        setItems((prev) => {
          const next = prev.filter((p) => p._id !== productId);
          try {
            localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        return;
      }
      const { data } = await api.delete(`/wishlist/${productId}`);
      setItems(data.products || []);
    },
    [user]
  );

  return (
    <WishlistContext.Provider value={{ items, loading, isWishlisted, toggleWishlist, removeFromWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
