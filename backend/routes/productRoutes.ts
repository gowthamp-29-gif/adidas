import fs from 'node:fs';
import path from 'node:path';
import { Router, type Response } from 'express';
import multer from 'multer';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  createProductRecord,
  deleteProductRecord,
  findProductByIdOrSlug,
  queryProducts,
  updateProductRecord,
} from '../services/storeService.ts';
import { asCleanString, asPositiveNumber, isSafeMediaUrl, resolveInsideDir } from '../utils/validators.ts';

const router = Router();

const IMAGE_UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'images', 'products');
const MODEL_UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'models');
fs.mkdirSync(IMAGE_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(MODEL_UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

const ALLOWED_IMAGE_EXT = new Set(['.webp', '.png', '.jpg', '.jpeg']);
const ALLOWED_MODEL_EXT = new Set(['.glb', '.gltf']);

// GET /api/products
router.get('/', async (req, res: Response) => {
  try {
    const result = await queryProducts({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      gender: typeof req.query.gender === 'string' ? req.query.gender : undefined,
      collectionTag: typeof req.query.collection === 'string' ? req.query.collection : undefined,
      size: req.query.size ? Number(req.query.size) : undefined,
      minPrice: req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : undefined,
      featured: req.query.featured === 'true' ? true : undefined,
      bestseller: req.query.bestseller === 'true' ? true : undefined,
      sort: typeof req.query.sort === 'string' ? req.query.sort : 'newest',
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 12,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load products: ' + (err as Error).message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res: Response) => {
  try {
    const product = await findProductByIdOrSlug(req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load product: ' + (err as Error).message });
  }
});

// POST /api/products/upload (Admin only — upload image or GLB model cleanly into public/)
router.post('/upload', requireAuth, requireAdmin, upload.single('file'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const ext = path.extname(file.originalname).toLowerCase();
    const isImage = ALLOWED_IMAGE_EXT.has(ext);
    const isModel = ALLOWED_MODEL_EXT.has(ext);
    if (!isImage && !isModel) {
      res.status(400).json({ error: 'Unsupported file type. Allowed: .webp, .png, .jpg, .glb, .gltf' });
      return;
    }

    const targetDir = isModel ? MODEL_UPLOAD_DIR : IMAGE_UPLOAD_DIR;
    const filename = `${Date.now()}-${path.basename(file.originalname)}`;
    const safePath = resolveInsideDir(targetDir, filename);
    if (!safePath) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }

    fs.writeFileSync(safePath, file.buffer);
    const publicUrl = isModel ? `/models/${path.basename(safePath)}` : `/images/products/${path.basename(safePath)}`;
    res.status(201).json({ url: publicUrl });
  } catch (err) {
    res.status(500).json({ error: 'Upload failed: ' + (err as Error).message });
  }
});

// POST /api/products (Admin only)
router.post('/', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const name = asCleanString(req.body?.name, 140);
    const category = asCleanString(req.body?.category, 60);
    const description = asCleanString(req.body?.description, 2000);
    const price = asPositiveNumber(req.body?.price, 0);
    const discountPrice = req.body?.discountPrice ? asPositiveNumber(req.body.discountPrice, 0) : null;
    const stock = Math.floor(asPositiveNumber(req.body?.stock, 10));
    const gender = ['men', 'women', 'unisex'].includes(req.body?.gender) ? req.body.gender : 'unisex';
    const collectionTag = asCleanString(req.body?.collectionTag, 80) || 'Monochrome Atelier';
    const rawImages = Array.isArray(req.body?.images) ? req.body.images : ['/images/products/shoe-01.webp'];
    const images = rawImages.filter((u: unknown) => typeof u === 'string' && isSafeMediaUrl(u));
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
      : [7, 8, 9, 10, 11];
    const colors = Array.isArray(req.body?.colors)
      ? req.body.colors.map((c: unknown) => asCleanString(c, 40)).filter(Boolean)
      : ['Core Black', 'Cloud White'];
    const modelUrl =
      typeof req.body?.modelUrl === 'string' && isSafeMediaUrl(req.body.modelUrl) ? req.body.modelUrl.trim() : null;

    if (!name || !category || !description || price <= 0 || images.length === 0) {
      res.status(400).json({ error: 'Name, category, description, valid price, and at least one image are required.' });
      return;
    }

    const codeNum = Math.floor(2000 + Math.random() * 7999);
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${codeNum}`;

    const created = await createProductRecord({
      productId: asCleanString(req.body?.productId, 30) || `STR-${codeNum}`,
      slug,
      name,
      brand: asCleanString(req.body?.brand, 40) || 'STRIDE',
      category,
      gender,
      collectionTag,
      description,
      price,
      discountPrice,
      images,
      sizes: sizes.length ? sizes : [7, 8, 9, 10, 11],
      colors: colors.length ? colors : ['Core Black'],
      stock,
      rating: 5.0,
      reviewCount: 0,
      specifications: req.body?.specifications || {
        upper: 'Engineered Primeknit Monochrome Mesh',
        midsole: 'Sculpted High-Rebound Foam',
        outsole: 'Continental Carbon Rubber',
        weight: '290 g (UK 8.5)',
        drop: '8 mm',
        fit: 'True to size',
        origin: 'Concept Lab',
      },
      modelUrl,
      featured: Boolean(req.body?.featured),
      bestseller: Boolean(req.body?.bestseller),
    });

    res.status(201).json({ product: created });
  } catch (err) {
    res.status(500).json({ error: 'Could not create product: ' + (err as Error).message });
  }
});

// PUT /api/products/:id (Admin only)
router.put('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updates: Record<string, any> = {};
    if (typeof req.body?.name === 'string' && req.body.name.trim()) updates.name = asCleanString(req.body.name, 140);
    if (typeof req.body?.category === 'string' && req.body.category.trim()) updates.category = asCleanString(req.body.category, 60);
    if (typeof req.body?.description === 'string' && req.body.description.trim()) updates.description = asCleanString(req.body.description, 2000);
    if (req.body?.price !== undefined) updates.price = asPositiveNumber(req.body.price, 1);
    if (req.body?.discountPrice !== undefined) {
      updates.discountPrice = req.body.discountPrice ? asPositiveNumber(req.body.discountPrice, 0) : null;
    }
    if (req.body?.stock !== undefined) updates.stock = Math.max(0, Math.floor(Number(req.body.stock) || 0));
    if (Array.isArray(req.body?.sizes)) {
      updates.sizes = req.body.sizes.map(Number).filter((n: number) => Number.isFinite(n) && n > 0);
    }
    if (Array.isArray(req.body?.images)) {
      const validImgs = req.body.images.filter((u: unknown) => typeof u === 'string' && isSafeMediaUrl(u));
      if (validImgs.length > 0) updates.images = validImgs;
    }
    if (req.body?.modelUrl !== undefined) {
      updates.modelUrl =
        typeof req.body.modelUrl === 'string' && isSafeMediaUrl(req.body.modelUrl) ? req.body.modelUrl.trim() : null;
    }
    if (typeof req.body?.featured === 'boolean') updates.featured = req.body.featured;
    if (typeof req.body?.bestseller === 'boolean') updates.bestseller = req.body.bestseller;

    const updated = await updateProductRecord(req.params.id, updates);
    if (!updated) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product: updated });
  } catch (err) {
    res.status(500).json({ error: 'Update failed: ' + (err as Error).message });
  }
});

// DELETE /api/products/:id (Admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = await deleteProductRecord(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Delete failed: ' + (err as Error).message });
  }
});

export default router;
