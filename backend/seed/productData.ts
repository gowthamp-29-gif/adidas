export interface SeedProductInput {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  category:
    | 'Running shoes'
    | 'Lifestyle sneakers'
    | 'Originals'
    | 'Basketball shoes'
    | 'Training shoes'
    | 'Casual sneakers'
    | 'Performance shoes'
    | 'Premium collections';
  gender: 'men' | 'women' | 'unisex';
  collectionTag: string;
  description: string;
  price: number;
  discountPrice: number | null;
  images: string[];
  sizes: number[];
  colors: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  specifications: {
    upper: string;
    midsole: string;
    outsole: string;
    weight: string;
    drop: string;
    fit: string;
    origin: string;
  };
  modelUrl: string | null;
  featured: boolean;
  bestseller: boolean;
}

const CATEGORIES: SeedProductInput['category'][] = [
  'Running shoes',
  'Lifestyle sneakers',
  'Originals',
  'Basketball shoes',
  'Training shoes',
  'Casual sneakers',
  'Performance shoes',
  'Premium collections',
];

const MODEL_NAMES = [
  'Ultraboost Zero Mono',
  'NMD R1 Architectural',
  'Samba Studio Noir',
  'Superstar 82 Chalk',
  'Gazelle Indoor Stealth',
  'Forum 84 Low Triple Black',
  'Adizero Carbon Pro',
  'Campus 00s Graphite',
  'Stan Smith Lux Mono',
  'Ozweego Kinetic Slate',
  'Pureboost 24 Raw',
  'Supernova Rise Core',
  'Harden Vol. 8 Monochrome',
  'AE 1 Velocity Chalk',
  'Trae Unlimited Noir',
  'Dropset 3 Power Black',
  'Rapidmove Trainer Pro',
  'Nizza Platform Bone',
  'Rivalry Low 86 Studio',
  'SL 72 RS Obsidian',
  'Handball Spezial Chalk',
  'Solarcontrol Knit Zero',
  'Takumi Sen 10 Carbon',
  'Boston 12 Pace Mono',
  'Switch FWD Sculpted',
  'Response CL Stealth',
  'Retropy E5 Raw White',
  'Astir Sculpted Women',
  'Ozelia Monolith',
  '4DFWD 4 Lattice Black',
  'Prime X2 Strung Lab',
  'Samba OG Cloud Edition',
  'Forum Mid Archive',
  'Dame 9 Shadow Cut',
  'D Rose Son of Chi Mono',
  'Amplimove Gym Core',
  'Everyset Knit Trainer',
  'Courtic Clean White',
  'Grand Court Alpha Mono',
  'Runfalcon 5 Asphalt',
  'Duramo Speed Slate',
  'Supernova Prima Noir',
  'Adistar 3 Distance',
  'Y-3 Kaiwa Atelier',
  'Y-3 Qasa High Carbon',
  'Y-3 Runner 4D Halo',
  'Consortium Torsion Mono',
  'A-ZX Archive 001',
  'Terrex Free Hiker Mono',
  'Solarglide 6 Studio',
  'Centennial 85 Low Chalk',
  'Samba XLG Noir',
];

const COLLECTIONS = [
  'Originals Archive',
  'Adizero Lab',
  'Monochrome Atelier',
  'Court Heritage',
  'Studio Series',
];

const COLOR_PAIRS = [
  ['Cloud White', 'Core Black'],
  ['Core Black', 'Carbon Grey'],
  ['Chalk White', 'Slate Grey'],
  ['Obsidian Black', 'Off White'],
  ['Raw White', 'Charcoal'],
];

const SIZE_SETS = [
  [6, 7, 8, 9, 10, 11, 12],
  [7, 8, 8.5, 9, 9.5, 10, 11, 12],
  [5, 6, 7, 8, 9, 10],
  [7, 8, 9, 10, 11, 12, 13],
];

const MODEL_URLS = [
  '/models/hero-sneaker.glb',
  '/models/runner-sneaker.glb',
  '/models/hightop-sneaker.glb',
  '/models/court-sneaker.glb',
];

const TOTAL_PRODUCTS = 13;

export const SEED_PRODUCTS: SeedProductInput[] = MODEL_NAMES.slice(0, TOTAL_PRODUCTS).map((name, idx) => {
  const num = idx + 1;
  const padded = String(num).padStart(2, '0');
  const alt1 = padded;
  const alt2 = padded;
  const category = CATEGORIES[idx % CATEGORIES.length];
  const gender: SeedProductInput['gender'] =
    idx % 5 === 0 ? 'unisex' : idx % 3 === 1 ? 'women' : 'men';
  const basePrice = 110 + ((idx * 17) % 190);
  const hasDiscount = idx % 3 === 0;
  const discountPrice = hasDiscount ? Math.round(basePrice * 0.82) : null;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const modelUrl =
    category === 'Basketball shoes' || name.includes('High') || name.includes('Mid')
      ? MODEL_URLS[2]
      : category === 'Running shoes' || category === 'Performance shoes'
      ? MODEL_URLS[1]
      : category === 'Originals' || category === 'Casual sneakers'
      ? MODEL_URLS[3]
      : MODEL_URLS[0];

  return {
    productId: `STR-${String(1000 + num)}`,
    slug: `${slug}-${padded}`,
    name,
    brand: 'STRIDE',
    category,
    gender,
    collectionTag: COLLECTIONS[idx % COLLECTIONS.length],
    description: `Engineered in strict monochrome precision, the ${name} unites sculpted geometric cushioning with an ultra-clean ${category.toLowerCase()} silhouette. Designed for effortless everyday cadence, directional grip, and architectural presence.`,
    price: basePrice,
    discountPrice,
    images: [
      `/images/products/shoe-${padded}.webp`,
      `/images/products/shoe-${alt1}.webp`,
      `/images/products/shoe-${alt2}.webp`,
    ],
    sizes: SIZE_SETS[idx % SIZE_SETS.length],
    colors: COLOR_PAIRS[idx % COLOR_PAIRS.length],
    stock: 14 + ((idx * 7) % 45),
    rating: Number((4.4 + ((idx % 6) * 0.1)).toFixed(1)),
    reviewCount: 12 + ((idx * 5) % 86),
    specifications: {
      upper:
        idx % 2 === 0
          ? 'Seamless Engineered Primeknit Textile'
          : 'Full-Grain Matte Monochrome Leather & Suede',
      midsole:
        category === 'Running shoes' || category === 'Performance shoes'
          ? 'Lightstrike Pro Nitrogen-Infused Cushioning'
          : 'Sculpted High-Rebound EVA Chassis',
      outsole: 'Continental High-Traction Monochrome Rubber',
      weight: `${245 + (idx % 9) * 14} g (UK 8.5)`,
      drop: category === 'Originals' ? '4 mm' : `${6 + (idx % 5)} mm`,
      fit: 'True to size · Anatomical lock-down',
      origin: 'Herzogenaurach Concept Lab',
    },
    modelUrl,
    featured: true,
    bestseller: idx % 4 === 0,
  };
});
