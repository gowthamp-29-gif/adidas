import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function CartDrawer() {
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    subtotal,
    discount,
    shipping,
    total,
    updateQuantity,
    removeItem,
  } = useCart();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/55"
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 w-full max-w-md bg-white text-black h-full flex flex-col border-l border-[#E5E5E5]"
        aria-label="Shopping Bag"
      >
        <div className="px-6 py-5 border-b border-[#E5E5E5] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4" />
            <h2 className="font-display text-xl font-bold tracking-[0.08em] uppercase">
              Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 hover:bg-[#F2F2F2] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#808080] mb-4" strokeWidth={1.3} />
              <p className="text-sm font-semibold uppercase tracking-[0.12em]">Your bag is empty</p>
              <p className="text-xs text-[#808080] mt-2 max-w-[240px]">
                Explore our monochrome collection to add engineered footwear.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 px-6 py-3 bg-black text-white text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer hover:bg-[#222222]"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E5E5]">
              {items.map((item) => {
                const unitPrice = item.product.discountPrice ?? item.product.price;
                return (
                  <div key={`${item.productId}-${item.size}`} className="py-4 flex gap-4">
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="w-20 h-20 bg-[#F2F2F2] shrink-0 overflow-hidden flex items-center justify-center"
                    >
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-1.5"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.product.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-sm font-semibold truncate hover:underline"
                        >
                          {item.product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.size)}
                          aria-label={`Remove ${item.product.name}`}
                          className="text-[#808080] hover:text-black p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-[#808080] mt-0.5">
                        UK {item.size} · {item.color}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#E5E5E5]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.size, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 hover:bg-[#F2F2F2] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 text-xs font-mono-num">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.size, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 hover:bg-[#F2F2F2] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-sm font-mono-num font-medium">
                          ${(unitPrice * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#E5E5E5] bg-[#F2F2F2]/60 space-y-3">
            <div className="flex justify-between text-xs text-[#808080]">
              <span>Subtotal</span>
              <span className="font-mono-num text-black">${subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-xs text-[#808080]">
                <span>Archive Savings</span>
                <span className="font-mono-num text-black">-${discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-[#808080]">
              <span>Shipping</span>
              <span className="font-mono-num text-black">
                {shipping === 0 ? 'Complimentary' : `$${shipping.toFixed(2)}`}
              </span>
            </div>
            <div className="pt-2 border-t border-[#E5E5E5] flex justify-between text-sm font-semibold">
              <span>Total</span>
              <span className="font-mono-num">${total.toFixed(2)}</span>
            </div>
            <div className="pt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/cart');
                }}
                className="py-3 border border-black text-black text-xs font-semibold tracking-[0.14em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 bg-black text-white text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#222222] transition-colors cursor-pointer"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
