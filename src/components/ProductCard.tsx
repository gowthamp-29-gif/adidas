import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export default function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [selectedSize, setSelectedSize] = useState<number>(product.sizes[0] ?? 9);
  const [adding, setAdding] = useState(false);

  const wishlisted = isWishlisted(product._id);
  const displayPrice = product.discountPrice ?? product.price;
  const discountPct = product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0 || adding) return;
    setAdding(true);
    try {
      await addItem(product, selectedSize, product.colors[0], 1);
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product);
  };

  return (
    <article className="group bg-white border border-[#E5E5E5] hover:border-black transition-all duration-200 hover:-translate-y-0.5 flex flex-col">
      {/* Studio Image Container */}
      <div className="relative aspect-[4/3] bg-[#F2F2F2] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.images[0]}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-contain p-4 transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </Link>

        {/* Top-right subtle icon actions */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-8 h-8 flex items-center justify-center border transition-colors cursor-pointer ${
              wishlisted
                ? 'bg-black text-white border-black'
                : 'bg-white text-black border-[#E5E5E5] hover:border-black'
            }`}
          >
            <Heart className="w-3.5 h-3.5" fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
          {onQuickView && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onQuickView(product);
              }}
              aria-label={`Quick view ${product.name}`}
              className="w-8 h-8 flex items-center justify-center bg-white text-black border border-[#E5E5E5] hover:border-black transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Unboxed subtle discount/3D indicator at bottom-left */}
        <div className="absolute bottom-2.5 left-3 flex items-center gap-2 text-[10px] font-mono-num tracking-[0.12em] uppercase text-[#222222]">
          {discountPct > 0 && <span>-{discountPct}%</span>}
          {discountPct > 0 && product.modelUrl && <span aria-hidden="true">·</span>}
          {product.modelUrl && <span>3D</span>}
        </div>
      </div>

      {/* Product Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#808080]">
            {product.category} <span aria-hidden="true">·</span> {product.gender}
          </p>
          <Link
            to={`/product/${product.slug}`}
            className="mt-1 block text-sm font-semibold text-black hover:underline truncate"
          >
            {product.name}
          </Link>

          <div className="mt-1.5 flex items-baseline gap-2 font-mono-num">
            <span className="text-sm font-semibold text-black">${displayPrice}</span>
            {product.discountPrice && (
              <span className="text-xs text-[#808080] line-through">${product.price}</span>
            )}
          </div>
        </div>

        {/* Available Sizes Quick Selector */}
        <div className="space-y-2.5 pt-2 border-t border-[#F2F2F2]">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] uppercase tracking-[0.12em] text-[#808080] mr-1">UK</span>
            {product.sizes.slice(0, 5).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSelectedSize(sz)}
                className={`px-1.5 py-0.5 text-[11px] font-mono-num border transition-colors cursor-pointer ${
                  selectedSize === sz
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-black border-[#E5E5E5] hover:border-black'
                }`}
              >
                {sz}
              </button>
            ))}
            {product.sizes.length > 5 && (
              <span className="text-[10px] text-[#808080] font-mono-num">+{product.sizes.length - 5}</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/product/${product.slug}`}
              className="py-2 text-center border border-[#E5E5E5] hover:border-black text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors"
            >
              Details
            </Link>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock <= 0 || adding}
              className="py-2 bg-black text-white hover:bg-[#222222] disabled:bg-[#808080] text-[11px] font-semibold tracking-[0.12em] uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3 h-3" />
              {product.stock <= 0 ? 'Sold Out' : adding ? 'Adding' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
