import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import Stripe from 'stripe';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  createOrderRecord,
  findOrderById,
  findProductByIdOrSlug,
  listOrdersForUser,
  saveCartItemsForUser,
  updateProductRecord,
} from '../services/storeService.ts';
import { asCleanString, isValidEmail } from '../utils/validators.ts';

const router = Router();

function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key);
}

async function computeAuthoritativeItems(rawItems: any[]) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Order must contain at least one item.');
  }

  let originalTotal = 0;
  let subtotal = 0;
  const orderItems: any[] = [];

  for (const entry of rawItems) {
    const pid = asCleanString(entry?.productId, 80);
    const size = Number(entry?.size);
    const quantity = Math.max(1, Math.min(20, Math.floor(Number(entry?.quantity) || 1)));
    const product = await findProductByIdOrSlug(pid);
    if (!product) {
      throw new Error(`Product ${pid} not found.`);
    }
    if (product.stock < quantity) {
      throw new Error(`Insufficient stock for ${product.name} (${product.stock} left).`);
    }
    const unitPrice = product.discountPrice ?? product.price;
    originalTotal += product.price * quantity;
    subtotal += unitPrice * quantity;
    orderItems.push({
      productId: product._id,
      productCode: product.productId,
      name: product.name,
      image: product.images[0],
      size: Number.isFinite(size) ? size : product.sizes[0],
      color: asCleanString(entry?.color, 40) || product.colors[0] || 'Core Black',
      quantity,
      unitPrice,
      currentStock: product.stock,
    });
  }

  const discount = Math.max(0, originalTotal - subtotal);
  const shippingCost = subtotal >= 200 ? 0 : 15;
  const totalAmount = subtotal + shippingCost;
  return { orderItems, subtotal, discount, shippingCost, totalAmount };
}

function validateAddress(addr: any) {
  const fullName = asCleanString(addr?.fullName, 100);
  const phone = asCleanString(addr?.phone, 30);
  const email = asCleanString(addr?.email, 120).toLowerCase();
  const houseNumber = asCleanString(addr?.houseNumber, 60);
  const street = asCleanString(addr?.street, 160);
  const city = asCleanString(addr?.city, 80);
  const state = asCleanString(addr?.state, 80);
  const postalCode = asCleanString(addr?.postalCode, 30);
  const country = asCleanString(addr?.country, 80);

  if (!fullName || !phone || !isValidEmail(email) || !houseNumber || !street || !city || !state || !postalCode || !country) {
    return null;
  }
  return { fullName, phone, email, houseNumber, street, city, state, postalCode, country };
}

// GET /api/orders/payment-config
router.get('/payment-config', (_req, res: Response) => {
  res.json({
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    codEnabled: true,
    freeShippingThreshold: 200,
    standardShippingFee: 15,
  });
});

// POST /api/orders/checkout-session
router.post('/checkout-session', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { orderItems, shippingCost, totalAmount } = await computeAuthoritativeItems(req.body?.items);
    const stripe = getStripeClient();

    if (!stripe) {
      res.json({
        mode: 'demo',
        totalAmount,
        message: 'Stripe test key is not configured on the server. Checkout is operating in verified Demo Mode.',
      });
      return;
    }

    const origin =
      process.env.APP_URL?.trim() ||
      process.env.CLIENT_URL?.trim() ||
      `${req.protocol}://${req.get('host')}`;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.user!.email,
      line_items: [
        ...orderItems.map((it) => ({
          price_data: {
            currency: 'usd',
            product_data: { name: `${it.name} (UK ${it.size})` },
            unit_amount: Math.round(it.unitPrice * 100),
          },
          quantity: it.quantity,
        })),
        ...(shippingCost > 0
          ? [
              {
                price_data: {
                  currency: 'usd',
                  product_data: { name: 'Standard Insured Shipping' },
                  unit_amount: Math.round(shippingCost * 100),
                },
                quantity: 1,
              },
            ]
          : []),
      ],
      success_url: `${origin}/checkout?stripe_session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout?stripe_cancelled=1`,
    });

    res.json({ mode: 'stripe', sessionId: session.id, url: session.url });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// POST /api/orders
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const address = validateAddress(req.body?.shippingAddress);
    if (!address) {
      res.status(400).json({ error: 'Complete shipping address with valid email is required.' });
      return;
    }

    const paymentMethod = req.body?.paymentMethod === 'stripe' ? 'stripe' : req.body?.paymentMethod === 'cod' ? 'cod' : null;
    if (!paymentMethod) {
      res.status(400).json({ error: 'Valid payment method (stripe or cod) is required.' });
      return;
    }

    const { orderItems, subtotal, discount, shippingCost, totalAmount } = await computeAuthoritativeItems(req.body?.items);
    const stripe = getStripeClient();

    let paymentStatus: 'pending' | 'paid' | 'demo_paid' | 'failed' = 'pending';
    let stripeSessionId: string | undefined;

    if (paymentMethod === 'stripe') {
      if (stripe) {
        const sid = asCleanString(req.body?.stripeSessionId, 200);
        if (!sid) {
          res.status(400).json({ error: 'Stripe payment session must be completed before placing order.' });
          return;
        }
        const session = await stripe.checkout.sessions.retrieve(sid);
        if (session.payment_status !== 'paid') {
          res.status(402).json({ error: 'Stripe payment has not been completed.' });
          return;
        }
        paymentStatus = 'paid';
        stripeSessionId = sid;
      } else {
        if (req.body?.demoConfirmed !== true) {
          res.status(400).json({ error: 'Please confirm Demo Mode payment authorization to proceed.' });
          return;
        }
        paymentStatus = 'demo_paid';
      }
    }

    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
    const orderNumber = `STR-${datePart}-${randPart}`;

    const cleanItems = orderItems.map(({ currentStock: _cs, ...rest }) => rest);
    const order = await createOrderRecord({
      orderNumber,
      userId: req.user!._id,
      customerName: req.user!.name,
      customerEmail: req.user!.email,
      items: cleanItems,
      shippingAddress: address,
      subtotal,
      discount,
      shippingCost,
      totalAmount,
      paymentMethod,
      paymentStatus,
      stripeSessionId,
      orderStatus: 'placed',
    });

    // Decrement stock and clear cart
    for (const item of orderItems) {
      await updateProductRecord(item.productId, { stock: Math.max(0, item.currentStock - item.quantity) });
    }
    if (!req.body?.buyNow) {
      await saveCartItemsForUser(req.user!._id, []);
    }

    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// GET /api/orders
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const orders = await listOrdersForUser(req.user!._id);
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load orders: ' + (err as Error).message });
  }
});

// GET /api/orders/:id
router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const order = await findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    if (order.userId !== req.user!._id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    res.json({ order });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load order: ' + (err as Error).message });
  }
});

export default router;
