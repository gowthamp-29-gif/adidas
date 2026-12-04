import { Router, type Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  createReviewRecord,
  findProductByIdOrSlug,
  hasUserPurchasedProduct,
  listReviewsForProduct,
} from '../services/storeService.ts';
import { asCleanString } from '../utils/validators.ts';

const router = Router();

// GET /api/reviews/:productId
router.get('/:productId', async (req, res: Response) => {
  try {
    const reviews = await listReviewsForProduct(req.params.productId);
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load reviews: ' + (err as Error).message });
  }
});

// POST /api/reviews
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = asCleanString(req.body?.productId, 80);
    const rating = Math.round(Number(req.body?.rating));
    const comment = asCleanString(req.body?.comment, 1000);

    if (!productId || !Number.isFinite(rating) || rating < 1 || rating > 5 || comment.length < 4) {
      res.status(400).json({ error: 'Product ID, rating (1-5), and comment (min 4 chars) are required.' });
      return;
    }

    const product = await findProductByIdOrSlug(productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const verifiedPurchase = await hasUserPurchasedProduct(req.user!._id, product._id);
    const review = await createReviewRecord({
      productId: product._id,
      userId: req.user!._id,
      authorName: req.user!.name,
      rating,
      comment,
      verifiedPurchase,
    });

    res.status(201).json({ review });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit review: ' + (err as Error).message });
  }
});

export default router;
