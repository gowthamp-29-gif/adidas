import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { items, subtotal, discount, shipping, total, updateQuantity, updateSize, removeItem } = useCart();
  const navigate = useNavigate();

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="pb-6 border-b border-[#E5E5E5] flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">Review Items</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-1">
              Shopping Bag
            </h1>
          </div>
          <Link to="/shop" className="text-xs uppercase tracking-[0.14em] underline hover:opacity-70">
            Continue Shopping
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="py-24 text-center border border-[#E5E5E5] mt-8 space-y-4">
            <ShoppingBag className="w-12 h-12 mx-auto text-[#808080]" strokeWidth={1.25} />
            <h2 className="font-display text-2xl font-bold uppercase">Your shopping bag is empty</h2>
            <p className="text-xs text-[#808080] max-w-md mx-auto">
              Discover 13 monochrome silhouettes engineered for performance and minimalist luxury.
            </p>
            <Link
              to="/shop"
              className="inline-block mt-2 px-7 py-3 bg-black text-white text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Explore Collection
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 divide-y divide-[#E5E5E5] border-t border-b border-[#E5E5E5]">
              {items.map((item) => {
                const unit = item.product.discountPrice ?? item.product.price;
                return (
                  <div key={`${item.productId}-${item.size}`} className="py-6 flex flex-col sm:flex-row gap-5">
                    <Link
                      to={`/product/${item.product.slug}`}
                      className="w-full sm:w-32 h-28 bg-[#F2F2F2] shrink-0 flex items-center justify-center p-2"
                    >
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </Link>

                    <div className="flex-1 flex flex-col justify-between gap-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.14em] text-[#808080]">
                            {item.product.category} · {item.color}
                          </p>
                          <Link
                            to={`/product/${item.product.slug}`}
                            className="text-base font-semibold hover:underline"
                          >
                            {item.product.name}
                          </Link>
                        </div>
                        <p className="text-base font-mono-num font-semibold">
                          ${(unit * item.quantity).toFixed(2)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <label className="text-xs text-[#808080] flex items-center gap-2">
                            Size
                            <select
                              value={item.size}
                              onChange={(e) =>
                                updateSize(item.productId, item.size, Number(e.target.value), item.quantity)
                              }
                              className="border border-[#E5E5E5] px-2.5 py-1.5 text-xs font-mono-num text-black bg-white cursor-pointer"
                            >
                              {item.product.sizes.map((sz) => (
                                <option key={sz} value={sz}>
                                  UK {sz}
                                </option>
                              ))}
                            </select>
                          </label>

                          <div className="inline-flex items-center border border-[#E5E5E5]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.size, item.quantity - 1)}
                              className="p-2 hover:bg-[#F2F2F2] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-3 text-xs font-mono-num">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.size, item.quantity + 1)}
                              className="p-2 hover:bg-[#F2F2F2] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.size)}
                          className="text-xs text-[#808080] hover:text-black flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="lg:col-span-4 border border-black p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide">Order Summary</h2>
              <div className="space-y-2.5 text-xs pt-2 border-t border-[#E5E5E5]">
                <div className="flex justify-between">
                  <span className="text-[#808080]">Subtotal</span>
                  <span className="font-mono-num">${subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#808080]">Discounts Applied</span>
                    <span className="font-mono-num">-${discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#808080]">Shipping</span>
                  <span className="font-mono-num">
                    {shipping === 0 ? 'Complimentary' : `$${shipping.toFixed(2)}`}
                  </span>
                </div>
              </div>
              <div className="pt-3 border-t border-black flex justify-between text-base font-semibold">
                <span>Final Total</span>
                <span className="font-mono-num">${total.toFixed(2)}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full py-3.5 bg-black text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#222222] flex items-center justify-center gap-2 cursor-pointer"
              >
                Proceed to Checkout
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
