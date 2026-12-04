import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDatabase } from './backend/config/db.ts';
import { ensureSeedProducts } from './backend/services/storeService.ts';
import authRoutes from './backend/routes/authRoutes.ts';
import productRoutes from './backend/routes/productRoutes.ts';
import cartRoutes from './backend/routes/cartRoutes.ts';
import addressRoutes from './backend/routes/addressRoutes.ts';
import orderRoutes from './backend/routes/orderRoutes.ts';
import wishlistRoutes from './backend/routes/wishlistRoutes.ts';
import reviewRoutes from './backend/routes/reviewRoutes.ts';
import adminRoutes from './backend/routes/adminRoutes.ts';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  await connectDatabase();
  await ensureSeedProducts();

  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigin = process.env.CLIENT_URL?.trim();
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigin && origin === allowedOrigin) return callback(null, true);
        // Allow same-origin preview / localhost hosts without wildcard '*'
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) || /\.run\.app$/i.test(new URL(origin).hostname)) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  // Serve public/ assets cleanly in both dev and prod
  app.use(express.static(path.resolve(process.cwd(), 'public')));

  // REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/addresses', addressRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/admin', adminRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Mount Vite in dev or serve built SPA in production
  const distDir = path.resolve(process.cwd(), 'dist');
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] STRIDE running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
