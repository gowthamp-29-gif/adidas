import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { itemCount, setDrawerOpen } = useCart();
  const { items: wishlistItems } = useWishlist();

  const isHome = pathname === '/';
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > window.innerHeight * 0.72);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const darkHeader = isHome && !scrolledPastHero;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const navLinks = [
    { label: 'MEN', to: '/shop?gender=men' },
    { label: 'WOMEN', to: '/shop?gender=women' },
    { label: 'ORIGINALS', to: '/shop?category=Originals' },
    { label: 'RUNNING', to: '/shop?category=Running%20shoes' },
    { label: 'COLLECTIONS', to: '/shop' },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-200 ${
          darkHeader
            ? 'bg-black/90 text-white border-b border-white/15'
            : 'bg-white/95 text-black border-b border-[#E5E5E5]'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Adidas-inspired 3-bar emblem + Brand wordmark */}
          <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group">
            <svg
              width="28"
              height="20"
              viewBox="0 0 28 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <polygon points="3,19 8,19 6,12 1,14" fill="currentColor" />
              <polygon points="10,19 15,19 12,7 7,9" fill="currentColor" />
              <polygon points="17,19 22,19 18,2 13,4" fill="currentColor" />
            </svg>
            <span className="font-display text-2xl font-bold tracking-[0.14em] uppercase">
              STRIDE
            </span>
          </Link>

          {/* Zone 2: Single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className="text-xs font-semibold tracking-[0.16em] uppercase whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-current transition-colors"
              >
                {link.label}
              </Link>
            ))}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="text-xs font-semibold tracking-[0.16em] uppercase whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-current transition-colors"
              >
                ADMIN
              </Link>
            )}
          </nav>

          {/* Zone 3: Icon actions */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search sneakers"
              className="p-2 hover:opacity-65 transition-opacity cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <Link
              to={user ? '/account' : '/login'}
              aria-label="Account"
              className="p-2 hover:opacity-65 transition-opacity flex items-center gap-1.5"
            >
              <User className="w-[18px] h-[18px]" />
              {user && (
                <span className="hidden sm:inline text-[11px] font-medium tracking-[0.08em] uppercase max-w-[90px] truncate">
                  {user.name.split(' ')[0]}
                </span>
              )}
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 hover:opacity-65 transition-opacity"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlistItems.length > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 w-4 h-4 text-[10px] font-mono-num flex items-center justify-center ${
                    darkHeader ? 'bg-white text-black' : 'bg-black text-white'
                  }`}
                >
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Shopping Bag"
              className="relative p-2 hover:opacity-65 transition-opacity cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {itemCount > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 w-4 h-4 text-[10px] font-mono-num flex items-center justify-center ${
                    darkHeader ? 'bg-white text-black' : 'bg-black text-white'
                  }`}
                >
                  {itemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu"
              className="lg:hidden p-2 hover:opacity-65 transition-opacity cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Inline Search Bar */}
        {searchOpen && (
          <div className={`border-t ${darkHeader ? 'bg-black border-white/15' : 'bg-white border-[#E5E5E5]'}`}>
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-[1440px] mx-auto px-4 sm:px-8 py-3 flex items-center gap-3"
            >
              <Search className="w-4 h-4 opacity-60 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Ultraboost, Samba, Adizero, Basketball..."
                className="w-full bg-transparent text-sm outline-none placeholder:opacity-50"
              />
              <button
                type="submit"
                className={`px-4 py-1.5 text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer whitespace-nowrap ${
                  darkHeader ? 'bg-white text-black' : 'bg-black text-white'
                }`}
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className={`lg:hidden border-t ${darkHeader ? 'bg-black border-white/15' : 'bg-white border-[#E5E5E5]'}`}>
            <nav className="px-6 py-5 flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className="text-sm font-semibold tracking-[0.16em] uppercase py-1"
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-3 border-t border-current/15 flex items-center justify-between text-xs uppercase tracking-[0.14em]">
                <Link to={user ? '/account' : '/login'}>{user ? 'My Account' : 'Sign In'}</Link>
                <Link to="/cart">Shopping Bag ({itemCount})</Link>
                <Link to="/admin">Admin</Link>
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
