import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Heart, Minus, Plus, ShoppingBag, Star, Move3d, Image as ImageIcon } from 'lucide-react';
import SneakerViewer from '../three/SneakerViewer';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { api } from '../services/api';
import type { Product, Review } from '../types';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState<'3d' | 'gallery'>('3d');
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState<number>(9);
  const [selectedColor, setSelectedColor] = useState<string>('Core Black');
  const [quantity, setQuantity] = useState(1);

  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    api
      .get(`/products/${id}`)
      .then(async ({ data }) => {
        const p = data.product as Product;
        // Older MongoDB records may have a missing modelUrl from before the
        // 3D catalogue was added. Keep those products in the 3D viewer using
        // the bundled flagship model instead of silently switching to photos.
        const productWithModel = { ...p, modelUrl: p.modelUrl || '/models/hero-sneaker.glb' };
        setProduct(productWithModel);
        setSelectedSize(p.sizes[0] ?? 9);
        setSelectedColor(p.colors[0] ?? 'Core Black');
        setViewMode('3d');
        setActiveImage(0);

        const [relRes, revRes] = await Promise.all([
          api.get('/products', { params: { category: p.category, limit: 4 } }),
          api.get(`/reviews/${p._id}`),
        ]);
        setRelated((relRes.data.products || []).filter((r: Product) => r._id !== p._id).slice(0, 3));
        setReviews(revRes.data.reviews || []);
      })
      .catch(() => setError('Product not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="bg-white text-black pt-28 pb-20 max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="aspect-square bg-[#F2F2F2]" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 bg-[#F2F2F2]" />
            <div className="h-6 w-1/4 bg-[#F2F2F2]" />
            <div className="h-32 w-full bg-[#F2F2F2]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="bg-white text-black pt-32 pb-20 max-w-[1440px] mx-auto px-4 sm:px-8 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold uppercase">Sneaker Not Found</h1>
        <Link to="/shop" className="inline-block px-6 py-3 bg-black text-white text-xs uppercase tracking-[0.16em]">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const displayPrice = product.discountPrice ?? product.price;
  const wishlisted = isWishlisted(product._id);

  const handleAddToCart = async () => {
    await addItem(product, selectedSize, selectedColor, quantity);
  };

  const handleBuyNow = () => {
    navigate('/checkout', {
      state: {
        buyNowItem: {
          productId: product._id,
          product,
          size: selectedSize,
          color: selectedColor,
          quantity,
        },
      },
    });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        productId: product._id,
        rating: ratingInput,
        comment: commentInput,
      });
      setReviews((prev) => [data.review, ...prev]);
      setCommentInput('');
    } catch (err: any) {
      setReviewError(err?.response?.data?.error || 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        {/* Breadcrumb */}
        <nav className="text-xs text-[#808080] mb-6 flex items-center gap-2">
          <Link to="/" className="hover:text-black">Home</Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-black">Catalog</Link>
          <span>/</span>
          <span className="text-black font-medium truncate">{product.name}</span>
        </nav>

        {/* Main 2-Column Purchase Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: 3D Viewer & Multi-Image Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[4/3] bg-[#F2F2F2] border border-[#E5E5E5] overflow-hidden">
              {product.modelUrl && (
                <div className="absolute top-3 left-3 z-20 flex border border-black bg-white">
                  <button
                    type="button"
                    onClick={() => setViewMode('3d')}
                    className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] flex items-center gap-1.5 cursor-pointer ${
                      viewMode === '3d' ? 'bg-black text-white' : 'bg-white text-black'
                    }`}
                  >
                    <Move3d className="w-3.5 h-3.5" />
                    3D Model
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('gallery')}
                    className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'gallery' ? 'bg-black text-white' : 'bg-white text-black'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Photos
                  </button>
                </div>
              )}

              {viewMode === '3d' && product.modelUrl ? (
                <SneakerViewer
                  modelUrl={product.modelUrl}
                  fallbackImage={product.images[activeImage]}
                  altText={product.name}
                  theme="light"
                  enableWheelZoom={true}
                  compactControls={true}
                />
              ) : (
                <img
                  src={product.images[activeImage]}
                  alt={`${product.name} angle ${activeImage + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-8"
                />
              )}
            </div>

            {/* Thumbnail Strip */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveImage(idx);
                    setViewMode('gallery');
                  }}
                  className={`aspect-[4/3] bg-[#F2F2F2] border p-2 cursor-pointer transition-colors ${
                    viewMode === 'gallery' && activeImage === idx
                      ? 'border-black'
                      : 'border-[#E5E5E5] hover:border-black'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-5 border border-[#E5E5E5] p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#808080]">
                {product.category} <span aria-hidden="true">·</span> {product.productId} <span aria-hidden="true">·</span> {product.collectionTag}
              </p>
              <h1 className="font-display text-4xl font-bold uppercase tracking-tight mt-1">
                {product.name}
              </h1>

              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-baseline gap-3 font-mono-num">
                  <span className="text-2xl font-semibold">${displayPrice}</span>
                  {product.discountPrice && (
                    <span className="text-sm text-[#808080] line-through">${product.price}</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <Star className="w-3.5 h-3.5 fill-black text-black" />
                  <span className="font-mono-num font-semibold">{product.rating.toFixed(1)}</span>
                  <span className="text-[#808080]">({reviews.length || product.reviewCount})</span>
                </div>
              </div>
            </div>

            <p className="text-sm text-[#222222] leading-relaxed">{product.description}</p>

            {/* Colorway Selection */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] mb-2">
                Colorway — <span className="font-normal text-[#808080]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3.5 py-2 text-xs border cursor-pointer ${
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

            {/* Size Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em]">Select UK Size</p>
                <span className="text-xs text-[#808080] font-mono-num">
                  {product.stock > 0 ? `${product.stock} pairs in stock` : 'Currently out of stock'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`py-2.5 text-xs font-mono-num border cursor-pointer transition-colors ${
                      selectedSize === sz
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-black border-[#E5E5E5] hover:border-black'
                    }`}
                  >
                    UK {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em]">Quantity</span>
              <div className="inline-flex items-center border border-black">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 hover:bg-[#F2F2F2] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-4 text-xs font-mono-num">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                  className="p-2.5 hover:bg-[#F2F2F2] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={product.stock <= 0}
                  className="flex-1 py-3.5 bg-black text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#222222] disabled:bg-[#808080] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {product.stock > 0 ? 'Add to Shopping Bag' : 'Out of Stock'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  aria-label="Toggle Wishlist"
                  className={`px-4 border cursor-pointer ${
                    wishlisted ? 'bg-black text-white border-black' : 'bg-white text-black border-black hover:bg-[#F2F2F2]'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={product.stock <= 0}
                className="w-full py-3.5 border border-black text-black text-xs font-semibold tracking-[0.16em] uppercase hover:bg-black hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
              >
                Buy Now
              </button>
            </div>

            {/* Technical Specifications */}
            <div className="pt-5 border-t border-[#E5E5E5] space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em]">Specifications</h2>
              <dl className="grid grid-cols-1 gap-2 text-xs">
                {[
                  ['Upper', product.specifications.upper],
                  ['Midsole', product.specifications.midsole],
                  ['Outsole', product.specifications.outsole],
                  ['Weight', product.specifications.weight],
                  ['Heel Drop', product.specifications.drop],
                  ['Fit Profile', product.specifications.fit],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-1 border-b border-[#F2F2F2]">
                    <dt className="text-[#808080]">{label}</dt>
                    <dd className="text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <section className="mt-20 pt-12 border-t border-[#E5E5E5] grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight">
              Client Reviews ({reviews.length})
            </h2>
            {user ? (
              <form onSubmit={handleSubmitReview} className="border border-[#E5E5E5] p-5 space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em]">Write a Review</h3>
                <div>
                  <label className="text-xs text-[#808080] block mb-1.5">Rating</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingInput(star)}
                        className={`p-1.5 border cursor-pointer ${
                          star <= ratingInput ? 'bg-black text-white border-black' : 'border-[#E5E5E5]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" fill={star <= ratingInput ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-[#808080] block mb-1.5">Your Review</label>
                  <textarea
                    required
                    rows={3}
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="Share your fit, cushioning, and styling feedback..."
                    className="w-full p-3 text-xs border border-[#E5E5E5] focus:border-black outline-none"
                  />
                </div>
                {reviewError && <p className="text-xs text-black font-medium">{reviewError}</p>}
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-6 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                >
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </form>
            ) : (
              <div className="border border-[#E5E5E5] p-5 space-y-3">
                <p className="text-xs text-[#808080]">Sign in to leave a verified customer review.</p>
                <Link
                  to="/login"
                  className="inline-block px-5 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em]"
                >
                  Sign In to Review
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="border border-[#E5E5E5] p-8 text-center text-xs text-[#808080]">
                No client reviews yet for this silhouette. Be the first to share your experience.
              </div>
            ) : (
              reviews.map((rev) => (
                <article key={rev._id} className="border border-[#E5E5E5] p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <span className="text-[11px] uppercase tracking-[0.1em] text-[#222222] flex items-center gap-1">
                          <Check className="w-3 h-3" /> Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#808080] font-mono-num">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3 h-3"
                        fill={i < rev.rating ? 'currentColor' : 'none'}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[#222222] leading-relaxed">{rev.comment}</p>
                </article>
              ))
            )}
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-20 pt-12 border-t border-[#E5E5E5]">
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight mb-8">
              Related Silhouettes
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
