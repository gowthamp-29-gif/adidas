import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import type { Product } from '../types';

export default function WishlistPage() {
  const { items, removeFromWishlist } = useWishlist();
  const { addItem } = useCart();

  const handleMoveToBag = async (product: Product) => {
    await addItem(product, product.sizes[0] ?? 9, product.colors[0], 1);
    await removeFromWishlist(product._id);
  };

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="pb-6 border-b border-[#E5E5E5] flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">Saved Archive</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-1">
              Wishlist ({items.length})
            </h1>
          </div>
          <Link to="/shop" className="text-xs uppercase tracking-[0.14em] underline">
            Browse Catalog
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="py-24 text-center border border-[#E5E5E5] mt-8 space-y-4">
            <Heart className="w-10 h-10 mx-auto text-[#808080]" strokeWidth={1.3} />
            <h2 className="font-display text-2xl font-bold uppercase">No saved silhouettes yet</h2>
            <p className="text-xs text-[#808080]">
              Tap the heart icon on any sneaker to save it for later.
            </p>
            <Link
              to="/shop"
              className="inline-block px-6 py-3 bg-black text-white text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Explore Sneakers
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {items.map((product) => {
              const displayPrice = product.discountPrice ?? product.price;
              return (
                <div key={product._id} className="border border-[#E5E5E5] flex flex-col">
                  <Link to={`/product/${product.slug}`} className="aspect-[4/3] bg-[#F2F2F2] p-4 block">
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </Link>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#808080]">
                        {product.category}
                      </p>
                      <Link to={`/product/${product.slug}`} className="text-sm font-semibold hover:underline block mt-0.5">
                        {product.name}
                      </Link>
                      <p className="font-mono-num text-sm font-semibold mt-1">${displayPrice}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleMoveToBag(product)}
                        className="flex-1 py-2.5 bg-black text-white text-[11px] font-semibold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Move to Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromWishlist(product._id)}
                        aria-label="Remove from wishlist"
                        className="px-3 border border-[#E5E5E5] hover:border-black cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
