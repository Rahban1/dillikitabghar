import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { etag } from 'hono/etag';
import { drizzle } from 'drizzle-orm/d1';
import { eq } from 'drizzle-orm';
import * as schema from './schema';

import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import cartRoutes from './routes/cart';
import checkoutRoutes from './routes/checkout';
import orderRoutes from './routes/orders';
import adminRoutes from './routes/admin';

export interface Env {
  DB: D1Database;
  CART: KVNamespace;
  IMAGES: R2Bucket;
  RAZORPAY_KEY_ID: string;
  JWT_SECRET: string;
}

const app = new Hono<{ Bindings: Env }>();

app.use('*', cors());
app.use('*', logger());
app.use('*', etag());

app.get('/', (c) => {
  return c.json({
    name: 'Dilli Kitab Ghar API',
    version: '1.0.0',
    status: 'running'
  });
});

app.route('/api/auth', authRoutes);
app.route('/api/products', productRoutes);
app.route('/api/cart', cartRoutes);
app.route('/api/checkout', checkoutRoutes);
app.route('/api/orders', orderRoutes);
app.route('/api/admin', adminRoutes);

app.notFound((c) => {
  return c.json({ error: 'Not Found' }, 404);
});

app.onError((err, c) => {
  console.error('Error:', err);
  return c.json({ error: 'Internal Server Error' }, 500);
});

export default app;