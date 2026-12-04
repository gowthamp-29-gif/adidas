import { Router, type Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { findProductByIdOrSlug, getCartForUser, saveCartItemsForUser } from '../services/storeService.ts';
import { asCleanString } from '../utils/validators.ts';

const router = Router();

// GET /api/cart
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const items = await getCartForUser(req.user!._id);
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load cart: ' + (err as Error).message });
  }
});

// POST /api/cart — add item or merge guest items array
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = await getCartForUser(req.user!._id);
    const itemsMap = new Map<string, { productId: string; size: number; color: string; quantity: number }>();

    for (const row of existing as any[]) {
      const key = `${row.productId}:${row.size}`;
      itemsMap.set(key, {
        productId: row.productId,
        size: row.size,
        color: row.color,
        quantity: row.quantity,
      });
    }

    const incomingList = Array.isArray(req.body?.items)
      ? req.body.items
      : [{ productId: req.body?.productId, size: req.body?.size, color: req.body?.color, quantity: req.body?.quantity }];

    for (const entry of incomingList) {
      const pid = asCleanString(entry?.productId, 80);
      const size = Number(entry?.size);
      const qty = Math.max(1, Math.min(20, Math.floor(Number(entry?.quantity) || 1)));
      if (!pid || !Number.isFinite(size)) continue;
      const product = await findProductByIdOrSlug(pid);
      if (!product) continue;
      const color = asCleanString(entry?.color, 40) || product.colors[0] || 'Core Black';
      const key = `${product._id}:${size}`;
      const prev = itemsMap.get(key);
      if (prev) {
        prev.quantity = Math.min(20, prev.quantity + qty);
      } else {
        itemsMap.set(key, { productId: product._id, size, color, quantity: qty });
      }
    }

    const updated = await saveCartItemsForUser(req.user!._id, Array.from(itemsMap.values()));
    res.json({ items: updated });
  } catch (err) {
    res.status(500).json({ error: 'Could not update cart: ' + (err as Error).message });
  }
});

// PUT /api/cart — update quantity or size for an existing cart entry
router.put('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = asCleanString(req.body?.productId, 80);
    const oldSize = Number(req.body?.oldSize ?? req.body?.size);
    const newSize = Number(req.body?.size);
    const quantity = Math.floor(Number(req.body?.quantity) || 1);

    if (!productId || !Number.isFinite(oldSize) || !Number.isFinite(newSize)) {
      res.status(400).json({ error: 'Valid productId and size are required.' });
      return;
    }

    const existing = await getCartForUser(req.user!._id);
    const nextItems: { productId: string; size: number; color: string; quantity: number }[] = [];

    for (const row of existing as any[]) {
      if (row.productId === productId && row.size === oldSize) {
        if (quantity > 0) {
          nextItems.push({
            productId: row.productId,
            size: newSize,
            color: row.color,
            quantity: Math.min(20, quantity),
          });
        }
      } else {
        nextItems.push({
          productId: row.productId,
          size: row.size,
          color: row.color,
          quantity: row.quantity,
        });
      }
    }

    // Deduplicate if size changed to match an existing line
    const dedup = new Map<string, { productId: string; size: number; color: string; quantity: number }>();
    for (const it of nextItems) {
      const k = `${it.productId}:${it.size}`;
      const prev = dedup.get(k);
      if (prev) prev.quantity = Math.min(20, prev.quantity + it.quantity);
      else dedup.set(k, it);
    }

    const updated = await saveCartItemsForUser(req.user!._id, Array.from(dedup.values()));
    res.json({ items: updated });
  } catch (err) {
    res.status(500).json({ error: 'Could not update cart item: ' + (err as Error).message });
  }
});

// DELETE /api/cart/:productId
router.delete('/:productId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = asCleanString(req.params.productId, 80);
    const sizeFilter = req.query.size !== undefined ? Number(req.query.size) : null;
    const existing = await getCartForUser(req.user!._id);
    const nextItems = (existing as any[])
      .filter((row) => {
        if (row.productId !== productId) return true;
        if (sizeFilter !== null && Number.isFinite(sizeFilter)) return row.size !== sizeFilter;
        return false;
      })
      .map((row) => ({
        productId: row.productId,
        size: row.size,
        color: row.color,
        quantity: row.quantity,
      }));

    const updated = await saveCartItemsForUser(req.user!._id, nextItems);
    res.json({ items: updated });
  } catch (err) {
    res.status(500).json({ error: 'Could not remove cart item: ' + (err as Error).message });
  }
});

export default router;
