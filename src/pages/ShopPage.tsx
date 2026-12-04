import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import QuickViewModal from '../components/QuickViewModal';
import { api } from '../services/api';
import type { Product } from '../types';

const CATEGORIES = [
  'All',
  'Running shoes',
  'Lifestyle sneakers',
  'Originals',
  'Basketball shoes',
  'Training shoes',
  'Casual sneakers',
  'Performance shoes',
  'Premium collections',
];

const SIZES = [5, 6, 7, 8, 8.5, 9, 9.5, 10, 11, 12, 13];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [gender, setGender] = useState(searchParams.get('gender') || 'all');
  const [size, setSize] = useState<string>(searchParams.get('size') || '');
  const [priceBracket, setPriceBracket] = useState<string>('all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Sync URL query params if user clicked top nav links
  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory(searchParams.get('category') || 'All');
    setGender(searchParams.get('gender') || 'all');
    setSize(searchParams.get('size') || '');
    setPage(Number(searchParams.get('page')) || 1);
  }, [searchParams]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let minPrice: number | undefined;
      let maxPrice: number | undefined;
      if (priceBracket === 'under150') maxPrice = 150;
      else if (priceBracket === '150to220') {
        minPrice = 150;
        maxPrice = 220;
      } else if (priceBracket === 'over220') {
        minPrice = 220;
      }

      const { data } = await api.get('/products', {
        params: {
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          gender: gender !== 'all' ? gender : undefined,
          size: size || undefined,
          minPrice,
          maxPrice,
          sort,
          page,
          limit: 12,
        },
      });
      setProducts(data.products || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (err) {
      setError((err as Error).message || 'Could not load catalog');
    } finally {
      setLoading(false);
    }
  }, [search, category, gender, size, priceBracket, sort, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setGender('all');
    setSize('');
    setPriceBracket('all');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        {/* Header */}
        <div className="pb-8 border-b border-[#E5E5E5] flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">
              Complete Monochrome Catalog · {total} Silhouettes
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-1">
              {category === 'All' ? 'All Sneakers' : category}
            </h1>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#808080] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search silhouette or SKU..."
                className="w-full pl-9 pr-3 py-2.5 text-xs border border-[#E5E5E5] focus:border-black outline-none bg-white"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort products"
              className="px-3 py-2.5 text-xs border border-[#E5E5E5] focus:border-black outline-none bg-white cursor-pointer"
            >
              <option value="newest">Sort: Newest</option>
              <option value="popular">Sort: Popularity</option>
              <option value="price_asc">Sort: Price Low to High</option>
              <option value="price_desc">Sort: Price High to Low</option>
            </select>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden px-3.5 py-2.5 border border-black text-xs font-semibold uppercase tracking-[0.12em] flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters
            </button>
          </div>
        </div>

        {/* Main Grid: Filters Sidebar + Product Cards */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
          {/* Filter Sidebar */}
          <aside
            className={`${
              mobileFiltersOpen ? 'block' : 'hidden'
            } lg:block space-y-7 border border-[#E5E5E5] lg:border-0 lg:border-r lg:pr-6 p-5 lg:p-0 bg-white`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em]">Refine</h2>
              <button
                type="button"
                onClick={clearFilters}
                className="text-[11px] underline text-[#808080] hover:text-black cursor-pointer"
              >
                Reset all
              </button>
            </div>

            {/* Category */}
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#808080] mb-2.5">
                Category
              </h3>
              <div className="space-y-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setPage(1);
                    }}
                    className={`block w-full text-left text-xs py-1 transition-colors cursor-pointer ${
                      category === cat
                        ? 'font-semibold text-black underline underline-offset-4'
                        : 'text-[#808080] hover:text-black'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Gender */}
            <div className="pt-4 border-t border-[#E5E5E5]">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#808080] mb-2.5">
                Department
              </h3>
              <div className="flex gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'men', label: 'Men' },
                  { id: 'women', label: 'Women' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setGender(g.id);
                      setPage(1);
                    }}
                    className={`flex-1 py-1.5 text-xs border cursor-pointer ${
                      gender === g.id
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-black border-[#E5E5E5] hover:border-black'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price */}
            <div className="pt-4 border-t border-[#E5E5E5]">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#808080] mb-2.5">
                Price Range
              </h3>
              <div className="space-y-1.5 text-xs">
                {[
                  { id: 'all', label: 'All Prices' },
                  { id: 'under150', label: 'Under $150' },
                  { id: '150to220', label: '$150 – $220' },
                  { id: 'over220', label: '$220 & Above' },
                ].map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      setPriceBracket(pr.id);
                      setPage(1);
                    }}
                    className={`block w-full text-left py-1 cursor-pointer ${
                      priceBracket === pr.id
                        ? 'font-semibold text-black underline underline-offset-4'
                        : 'text-[#808080] hover:text-black'
                    }`}
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            </div>

            {/* UK Size */}
            <div className="pt-4 border-t border-[#E5E5E5]">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#808080]">
                  UK Size
                </h3>
                {size && (
                  <button
                    type="button"
                    onClick={() => {
                      setSize('');
                      setPage(1);
                    }}
                    className="text-[11px] text-[#808080] hover:text-black flex items-center gap-0.5 cursor-pointer"
                  >
                    <X className="w-3 h-3" /> Clear
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setSize(String(sz) === size ? '' : String(sz));
                      setPage(1);
                    }}
                    className={`py-1.5 text-xs font-mono-num border cursor-pointer ${
                      String(sz) === size
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-black border-[#E5E5E5] hover:border-black'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Product Grid */}
          <div>
            {error ? (
              <div className="border border-black p-10 text-center space-y-3">
                <p className="text-sm font-semibold">{error}</p>
                <button
                  type="button"
                  onClick={fetchProducts}
                  className="px-5 py-2.5 bg-black text-white text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="border border-[#E5E5E5] p-4 space-y-3">
                    <div className="aspect-[4/3] bg-[#F2F2F2]" />
                    <div className="h-4 w-3/4 bg-[#F2F2F2]" />
                    <div className="h-4 w-1/3 bg-[#F2F2F2]" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="border border-[#E5E5E5] p-12 text-center space-y-3">
                <p className="text-sm font-semibold uppercase tracking-[0.14em]">
                  No silhouettes match your current filters
                </p>
                <p className="text-xs text-[#808080]">
                  Adjust your category, size, or search query to view the full archive.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-2 px-6 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {products.map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      onQuickView={(p) => setQuickViewProduct(p)}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {pages > 1 && (
                  <div className="mt-12 pt-8 border-t border-[#E5E5E5] flex items-center justify-between">
                    <p className="text-xs text-[#808080] font-mono-num">
                      Page {page} of {pages} · {total} results
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => {
                          setPage((p) => Math.max(1, p - 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="p-2 border border-[#E5E5E5] hover:border-black disabled:opacity-35 cursor-pointer"
                        aria-label="Previous page"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      {Array.from({ length: pages }).map((_, i) => (
                        <button
                          key={i + 1}
                          type="button"
                          onClick={() => {
                            setPage(i + 1);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-9 h-9 text-xs font-mono-num border cursor-pointer ${
                            page === i + 1
                              ? 'bg-black text-white border-black'
                              : 'bg-white text-black border-[#E5E5E5] hover:border-black'
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={page >= pages}
                        onClick={() => {
                          setPage((p) => Math.min(pages, p + 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="p-2 border border-[#E5E5E5] hover:border-black disabled:opacity-35 cursor-pointer"
                        aria-label="Next page"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
