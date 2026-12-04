import { Router, type Response } from 'express';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  listAllOrders,
  listCustomers,
  listOrdersForUser,
  queryProducts,
  updateOrderStatusRecord,
} from '../services/storeService.ts';

const router = Router();

router.use(requireAuth, requireAdmin);

// GET /api/admin/dashboard
router.get('/dashboard', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [{ total: totalProducts, products }, orders, customers] = await Promise.all([
      queryProducts({ limit: 100 }),
      listAllOrders(),
      listCustomers(),
    ]);

    const totalSales = orders
      .filter((o: any) => o.orderStatus !== 'cancelled')
      .reduce((sum: number, o: any) => sum + Number(o.totalAmount || 0), 0);

    const lowStockCount = products.filter((p) => p.stock < 10).length;

    res.json({
      stats: {
        totalProducts,
        totalOrders: orders.length,
        totalCustomers: customers.filter((c: any) => c.role !== 'admin').length,
        totalSales: Math.round(totalSales * 100) / 100,
        lowStockCount,
      },
      recentOrders: orders.slice(0, 8),
    });
  } catch (err) {
    res.status(500).json({ error: 'Dashboard error: ' + (err as Error).message });
  }
});

// GET /api/admin/orders
router.get('/orders', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const orders = await listAllOrders();
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders: ' + (err as Error).message });
  }
});

// PUT /api/admin/orders/:id/status
router.put('/orders/:id/status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const allowedOrderStatuses = ['placed', 'processing', 'shipped', 'delivered', 'cancelled'];
    const allowedPaymentStatuses = ['pending', 'paid', 'demo_paid', 'failed'];
    const updates: { orderStatus?: string; paymentStatus?: string } = {};

    if (typeof req.body?.orderStatus === 'string') {
      if (!allowedOrderStatuses.includes(req.body.orderStatus)) {
        res.status(400).json({ error: 'Invalid order status' });
        return;
      }
      updates.orderStatus = req.body.orderStatus;
    }

    if (typeof req.body?.paymentStatus === 'string') {
      if (!allowedPaymentStatuses.includes(req.body.paymentStatus)) {
        res.status(400).json({ error: 'Invalid payment status' });
        return;
      }
      updates.paymentStatus = req.body.paymentStatus;
    }

    const updated = await updateOrderStatusRecord(req.params.id, updates);
    if (!updated) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    res.json({ order: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order status: ' + (err as Error).message });
  }
});

// GET /api/admin/customers
router.get('/customers', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [customers, orders] = await Promise.all([listCustomers(), listAllOrders()]);
    const enriched = customers.map((c: any) => {
      const custOrders = orders.filter((o: any) => o.userId === c._id);
      const totalSpent = custOrders
        .filter((o: any) => o.orderStatus !== 'cancelled')
        .reduce((s: number, o: any) => s + Number(o.totalAmount || 0), 0);
      return {
        ...c,
        orderCount: custOrders.length,
        totalSpent: Math.round(totalSpent * 100) / 100,
      };
    });
    res.json({ customers: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch customers: ' + (err as Error).message });
  }
});

// GET /api/admin/customers/:id/orders
router.get('/customers/:id/orders', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const orders = await listOrdersForUser(req.params.id);
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load customer orders: ' + (err as Error).message });
  }
});

export default router;
