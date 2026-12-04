# STRIDE — Monochrome 3D Sneaker E-Commerce Platform

Full-stack monochrome sneaker e-commerce storefront featuring an interactive 3D Three.js GLB/GLTF sneaker hero with GSAP ScrollTrigger choreography, 52 seeded sneaker silhouettes, MongoDB Atlas + Mongoose persistence, JWT authentication, saved addresses, Stripe test-mode / Cash on Delivery checkout, order tracking, wishlist, verified reviews, and an admin dashboard.

## Replacing Media & 3D Models (No Code Changes Required)

1. **Replace the Hero Fallback Image**:
   Overwrite `public/images/hero-shoe.webp` with your own sneaker image, or update `heroFallbackImage` in `src/config/mediaConfig.ts`.
2. **Replace Product Images (52 Silhouettes)**:
   Overwrite `public/images/products/shoe-01.webp` through `public/images/products/shoe-52.webp`. Keep the filenames identical (or upload new images directly from the Admin Dashboard).
3. **Add / Replace 3D GLB/GLTF Sneaker Models**:
   Place your `.glb` or `.gltf` file in `public/models/` (default hero model: `public/models/hero-sneaker.glb`). Product-level 3D models can also be uploaded or edited in `/admin` under **Products -> 3D GLB/GLTF Model URL**. If a 3D model URL is removed or unavailable, the viewer automatically falls back to the 2D studio image.

## MongoDB Atlas & Environment Setup

1. Create a `.env` file based on `.env.example`:
   - `PORT=3000`
   - `MONGODB_URI=<your MongoDB Atlas connection string>`
   - `STRIPE_SECRET_KEY=<your Stripe test mode secret key (sk_test_...)>`
   - `ADMIN_SETUP_PASSCODE=<optional admin claim passcode>`
   - `CLIENT_URL=http://localhost:3000`
2. Seed the 52 products into MongoDB:
   `npm run seed`
3. Start development server:
   `npm run dev`
4. Open `http://localhost:3000`.


## 3D viewer reliability update
- The homepage hero now keeps its supplied studio sneaker image visible while the GLB model downloads and initializes, preventing an empty hero stage during loading.
- The Three.js viewer now continuously renders with requestAnimationFrame on both hardware and software WebGL renderers. Software-rendered environments retain reduced-quality rendering instead of relying on GPU fence synchronization, which could stall the 3D animation loop.
- Failed GLB loads still switch to the supplied image fallback and log the model URL/error in the browser console.
