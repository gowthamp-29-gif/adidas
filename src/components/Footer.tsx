import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white text-black border-t border-[#E5E5E5]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <svg width="24" height="17" viewBox="0 0 28 20" fill="none" aria-hidden="true">
              <polygon points="3,19 8,19 6,12 1,14" fill="currentColor" />
              <polygon points="10,19 15,19 12,7 7,9" fill="currentColor" />
              <polygon points="17,19 22,19 18,2 13,4" fill="currentColor" />
            </svg>
            <span className="font-display text-xl font-bold tracking-[0.14em] uppercase">STRIDE</span>
          </div>
          <p className="text-xs text-[#808080] leading-relaxed max-w-xs">
            Monochrome athletic footwear studio. Precision-engineered silhouettes built in pure black and white.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.16em] uppercase mb-4">Collections</h3>
          <ul className="space-y-2.5 text-xs text-[#808080]">
            <li><Link to="/shop?category=Running%20shoes" className="hover:text-black">Running Shoes</Link></li>
            <li><Link to="/shop?category=Originals" className="hover:text-black">Originals</Link></li>
            <li><Link to="/shop?category=Basketball%20shoes" className="hover:text-black">Basketball Shoes</Link></li>
            <li><Link to="/shop?category=Premium%20collections" className="hover:text-black">Premium Collections</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.16em] uppercase mb-4">Client Service</h3>
          <ul className="space-y-2.5 text-xs text-[#808080]">
            <li><Link to="/account" className="hover:text-black">Account & Profile</Link></li>
            <li><Link to="/orders" className="hover:text-black">My Orders & Tracking</Link></li>
            <li><Link to="/wishlist" className="hover:text-black">Saved Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-black">Shopping Bag</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.16em] uppercase mb-4">Atelier</h3>
          <ul className="space-y-2.5 text-xs text-[#808080]">
            <li><Link to="/shop" className="hover:text-black">Full 50+ Catalog</Link></li>
            <li><Link to="/admin" className="hover:text-black">Admin Portal</Link></li>
            <li><span>Complimentary Shipping $200+</span></li>
            <li><span>Herzogenaurach Concept Lab</span></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E5E5E5] py-5 px-4 sm:px-8 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#808080]">
        <span>© {new Date().getFullYear()} STRIDE Footwear Atelier. All rights reserved.</span>
        <span>Strict Monochrome Edition</span>
      </div>
    </footer>
  );
}
