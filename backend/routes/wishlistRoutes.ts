import { Router, type Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { addWishlistProduct, getWishlistForUser, removeWishlistProduct } from '../services/storeService.ts';
import { asCleanString } from '../utils/validators.ts';

const router = Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const products = await getWishlistForUser(req.user!._id);
    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load wishlist: ' + (err as Error).message });
  }
});

router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = asCleanString(req.body?.productId, 80);
    if (!productId) {
      res.status(400).json({ error: 'productId is required.' });
      return;
    }
    const products = await addWishlistProduct(req.user!._id, productId);
    if (!products) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update wishlist: ' + (err as Error).message });
  }
});

router.delete('/:productId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const products = await removeWishlistProduct(req.user!._id, req.params.productId);
    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove from wishlist: ' + (err as Error).message });
  }
});

export default router;
