import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from 'lucide-react';
import SneakerViewer, { type ScrollAnimationState } from '../three/SneakerViewer';
import ProductCard from '../components/ProductCard';
import QuickViewModal from '../components/QuickViewModal';
import { MEDIA_CONFIG } from '../config/mediaConfig';
import { api } from '../services/api';
import type { Product } from '../types';

gsap.registerPlugin(ScrollTrigger);

export default function HomePage() {
  const heroPinRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const heroShoeStageRef = useRef<HTMLDivElement | null>(null);
  const scrollStateRef = useRef<ScrollAnimationState>({ rotationY: 0, offsetY: 0, scale: 1 });

  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    api
      .get('/products', { params: { featured: 'true', limit: 6 } })
      .then(({ data }) => setFeatured(data.products || []))
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  // Signature GSAP ScrollTrigger Choreography
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReducedMotion || !heroPinRef.current) return;

    const ctx = gsap.context(() => {
      // Smooth entrance animation on initial mount
      if (heroCopyRef.current) {
        gsap.fromTo(
          heroCopyRef.current.children,
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.75, stagger: 0.1, ease: 'power3.out' }
        );
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroPinRef.current,
          start: 'top top',
          end: '+=90%',
          pin: true,
          scrub: 0.9,
          anticipatePin: 1,
        },
      });

      // Rotate 3D sneaker smoothly, descend slightly, and scale cleanly into white section reveal
      tl.to(
        scrollStateRef.current,
        {
          rotationY: Math.PI * 1.15,
          offsetY: -0.22,
          scale: 0.88,
          ease: 'none',
        },
        0
      );

      if (heroShoeStageRef.current) {
        tl.to(
          heroShoeStageRef.current,
          {
            y: 40,
            ease: 'none',
          },
          0
        );
      }

      if (heroCopyRef.current) {
        tl.to(
          heroCopyRef.current,
          {
            opacity: 0.18,
            y: -24,
            ease: 'none',
          },
          0
        );
      }
    }, heroPinRef);

    return () => ctx.revert();
  }, []);

  const scrollToCollection = () => {
    const el = document.getElementById('featured-collection');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-white text-black">
      {/* SECTION 1: CINEMATIC PURE BLACK HERO WITH CENTERED 3D SNEAKER */}
      <section
        ref={heroPinRef}
        className="relative w-full h-screen min-h-[680px] bg-black text-white overflow-hidden flex flex-col justify-between pt-16"
      >
        {/* Subtle monochrome radial spotlight behind centered sneaker */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.11) 0%, rgba(34,34,34,0.22) 34%, rgba(0,0,0,1) 70%)',
          }}
        />

        {/* Top Minimal Editorial Title Overlay */}
        <div
          ref={heroCopyRef}
          className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-6 sm:pt-10 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="text-[11px] font-medium tracking-[0.26em] uppercase text-[#808080]">
            Monochrome Studio · Edition 01
          </p>
          <h1 className="font-display text-5xl sm:text-7xl lg:text-[84px] font-bold uppercase tracking-[0.04em] leading-[0.94] mt-2 text-balance max-w-4xl">
            IMPOSSIBLE IS NOTHING.
          </h1>
          <p className="mt-3 text-xs sm:text-sm tracking-[0.22em] uppercase text-white/80 max-w-xl">
            ENGINEERED FOR MOVEMENT. DESIGNED TO STAND OUT.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 pointer-events-auto">
            <Link
              to="/shop"
              className="px-7 py-3 bg-white text-black text-xs font-semibold tracking-[0.18em] uppercase hover:bg-[#F2F2F2] transition-colors whitespace-nowrap"
            >
              EXPLORE COLLECTION
            </Link>
            <button
              type="button"
              onClick={scrollToCollection}
              className="px-7 py-3 border border-white text-white text-xs font-semibold tracking-[0.18em] uppercase hover:bg-white hover:text-black transition-colors whitespace-nowrap cursor-pointer"
            >
              DISCOVER MORE
            </button>
          </div>
        </div>

        {/* Exact Horizontal & Vertical Centered Interactive 3D Sneaker */}
        <div
          ref={heroShoeStageRef}
          className="relative z-10 flex-1 w-full max-w-[1040px] mx-auto flex items-center justify-center min-h-[320px]"
        >
          <SneakerViewer
            modelUrl={MEDIA_CONFIG.heroModelUrl}
            fallbackImage={MEDIA_CONFIG.heroFallbackImage}
            altText="STRIDE Monochrome Flagship Sneaker in 3D"
            theme="dark"
            enableWheelZoom={false}
            scrollStateRef={scrollStateRef}
          />
        </div>

        {/* Minimal Scroll Indicator */}
        <div className="relative z-10 pb-4 flex justify-center pointer-events-none">
          <div className="flex flex-col items-center gap-1 text-[10px] tracking-[0.24em] uppercase text-[#808080]">
            <span>Scroll</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </div>
        </div>
      </section>

      {/* SECTION 2: WHITE FEATURED ARCHIVE COLLECTION */}
      <section
        id="featured-collection"
        className="bg-white text-black py-20 sm:py-24 border-t border-[#E5E5E5]"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E5E5E5]">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">
                Curated Archive · 13 Silhouettes
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-1">
                Featured Monochrome Drops
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 bg-black text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#222222] transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              View All 13 Sneakers
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="border border-[#E5E5E5] p-4 space-y-3">
                  <div className="aspect-[4/3] bg-[#F2F2F2]" />
                  <div className="h-4 w-2/3 bg-[#F2F2F2]" />
                  <div className="h-4 w-1/3 bg-[#F2F2F2]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
              {featured.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onQuickView={(p) => setQuickViewProduct(p)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: ARCHITECTURAL STUDIO SHOWCASE (INTEGRATING REFERENCE STUDIO ASSET) */}
      <section className="bg-[#F2F2F2] text-black py-20 border-t border-[#E5E5E5]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
          <div className="bg-white border border-[#E5E5E5] flex items-center justify-center p-10 min-h-[360px]">
            <img
              src={MEDIA_CONFIG.userReferenceShoeImage}
              alt="STRIDE Cloud White Studio Edition"
              referrerPolicy="no-referrer"
              className="w-full max-w-[440px] max-h-[360px] object-contain"
            />
          </div>

          <div className="bg-white border border-[#E5E5E5] p-8 sm:p-12 flex flex-col justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">
                Studio Craftsmanship · Pure Contrast
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-2 text-balance">
                Sculpted Form Without Color Distraction
              </h2>
              <p className="mt-4 text-sm text-[#222222] leading-relaxed max-w-lg">
                Every silhouette in the STRIDE catalog is rendered in disciplined monochrome. From dual-density energy-return midsoles to full-grain matte uppers, inspect every angle in interactive 3D before choosing your UK size.
              </p>
            </div>

            <div className="mt-8 pt-8 border-t border-[#E5E5E5] grid grid-cols-3 gap-6">
              <div>
                <p className="font-mono-num text-2xl font-semibold">13</p>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#808080] mt-1">
                  Silhouettes
                </p>
              </div>
              <div>
                <p className="font-mono-num text-2xl font-semibold">360°</p>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#808080] mt-1">
                  GLB Inspection
                </p>
              </div>
              <div>
                <p className="font-mono-num text-2xl font-semibold">8</p>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#808080] mt-1">
                  Disciplines
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/shop?category=Originals"
                className="px-6 py-3 bg-black text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#222222] transition-colors"
              >
                Shop Originals
              </Link>
              <Link
                to="/shop?category=Running%20shoes"
                className="px-6 py-3 border border-black text-black text-xs font-semibold tracking-[0.16em] uppercase hover:bg-black hover:text-white transition-colors"
              >
                Shop Running
              </Link>
            </div>
          </div>
        </div>
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
