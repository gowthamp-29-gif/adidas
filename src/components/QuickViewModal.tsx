import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import type { Product } from '../types';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export default function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [selectedSize, setSelectedSize] = useState<number>(product?.sizes[0] ?? 9);
  const [selectedColor, setSelectedColor] = useState<string>(product?.colors[0] ?? 'Core Black');

  if (!product) return null;

  const displayPrice = product.discountPrice ?? product.price;
  const wishlisted = isWishlisted(product._id);

  const handleAdd = async () => {
    await addItem(product, selectedSize, selectedColor, 1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-3xl bg-white text-black border border-black grid grid-cols-1 md:grid-cols-2 overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-20 p-2 bg-white border border-[#E5E5E5] hover:border-black cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="bg-[#F2F2F2] flex items-center justify-center p-8 min-h-[280px]">
          <img
            src={product.images[0]}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full max-h-[280px] object-contain"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#808080]">
              {product.category} <span aria-hidden="true">·</span> {product.productId}
            </p>
            <h2 className="font-display text-3xl font-bold uppercase tracking-wide mt-1">
              {product.name}
            </h2>
            <div className="mt-2 flex items-baseline gap-3 font-mono-num">
              <span className="text-xl font-semibold">${displayPrice}</span>
              {product.discountPrice && (
                <span className="text-sm text-[#808080] line-through">${product.price}</span>
              )}
            </div>
            <p className="mt-3 text-xs text-[#222222] leading-relaxed line-clamp-3">
              {product.description}
            </p>

            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] mb-2">Colorway</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3 py-1.5 text-xs border cursor-pointer ${
                      selectedColor === c
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-black border-[#E5E5E5] hover:border-black'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] mb-2">Select UK Size</p>
              <div className="grid grid-cols-5 gap-1.5">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`py-2 text-xs font-mono-num border cursor-pointer ${
                      selectedSize === sz
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-black border-[#E5E5E5] hover:border-black'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#E5E5E5]">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAdd}
                disabled={product.stock <= 0}
                className="flex-1 py-3 bg-black text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#222222] disabled:bg-[#808080] flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                {product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist"
                className={`px-3.5 border cursor-pointer ${
                  wishlisted ? 'bg-black text-white border-black' : 'bg-white text-black border-black'
                }`}
              >
                <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>
            <Link
              to={`/product/${product.slug}`}
              onClick={onClose}
              className="block w-full py-2.5 text-center border border-[#E5E5E5] hover:border-black text-xs font-semibold tracking-[0.14em] uppercase"
            >
              View Full Product & 3D Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
