/**
 * Central Media & 3D Asset Configuration
 * --------------------------------------
 * Replace any path below to swap the hero 3D model, hero 2D fallback image,
 * or product catalog imagery without modifying application logic.
 */
export const MEDIA_CONFIG = {
  // Primary interactive 3D GLB/GLTF model for the black homepage hero
  heroModelUrl: '/models/hero-sneaker.glb',

  // High-resolution 2D fallback image displayed if a 3D model is unavailable,
  // WebGL is disabled, or Mobile Lightweight Mode is active
  heroFallbackImage: '/images/hero-shoe-fallback.webp',

  // Original studio sneaker photo reference uploaded by user
  userReferenceShoeImage: '/assets/aistudio/image_55cfd6c3.png',

  // Base directory for product catalog imagery (shoe-01.webp .. shoe-13.webp)
  productImagesDir: '/images/products',

  // Base directory for replaceable GLB/GLTF 3D product models
  modelsDir: '/models',

  // Helper to resolve product image paths safely with fallback
  getProductImage(indexOneBased: number): string {
    const padded = String(indexOneBased).padStart(2, '0');
    return `/images/products/shoe-${padded}.webp`;
  },
} as const;
