import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { verify as verifyJWT } from 'jose';
import type { Env } from '../index';

const orders = new Hono<{ Bindings: Env }>();

const JWT_SECRET = new TextEncoder().encode('your-super-secret-jwt-key-change-in-production');

async function getUser(c: any) {
  const token = getCookie(c, 'auth_token');
  if (!token) return null;

  try {
    const payload = await verifyJWT(token, JWT_SECRET);
    return payload as { userId: string; email: string; role: string };
  } catch {
    return null;
  }
}

orders.get('/', async (c) => {
  try {
    const user = await getUser(c);
    if (!user) {
      return c.json({ error: 'Authentication required' }, 401);
    }

    const ordersList = await c.env.DB
      .prepare(`
        SELECT o.*,
          (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count
        FROM orders o
        WHERE o.user_id = ?
        ORDER BY o.created_at DESC
      `)
      .bind(user.userId)
      .all<{
        id: string;
        status: string;
        total: number;
        shipping_name: string;
        shipping_city: string;
        created_at: string;
        item_count: number;
      }>();

    return c.json({
      orders: ordersList.results.map(o => ({
        id: o.id,
        status: o.status,
        total: o.total / 100,
        shippingName: o.shipping_name,
        shippingCity: o.shipping_city,
        itemCount: o.item_count,
        createdAt: o.created_at,
      })),
    });
  } catch (error) {
    console.error('Orders list error:', error);
    return c.json({ error: 'Failed to fetch orders' }, 500);
  }
});

orders.get('/:id', async (c) => {
  try {
    const user = await getUser(c);
    if (!user) {
      return c.json({ error: 'Authentication required' }, 401);
    }

    const orderId = c.req.param('id');

    const order = await c.env.DB
      .prepare(`
        SELECT * FROM orders WHERE id = ? AND user_id = ?
      `)
      .bind(orderId, user.userId)
      .first<{
        id: string;
        status: string;
        total: number;
        shipping_name: string;
        shipping_address: string;
        shipping_city: string;
        shipping_pincode: string;
        razorpay_order_id: string;
        razorpay_payment_id: string;
        created_at: string;
      }>();

    if (!order) {
      return c.json({ error: 'Order not found' }, 404);
    }

    const items = await c.env.DB
      .prepare(`
        SELECT oi.*, p.title, p.image_url
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `)
      .bind(orderId)
      .all<{
        id: string;
        quantity: number;
        price: number;
        title: string;
        image_url: string;
      }>();

    return c.json({
      order: {
        id: order.id,
        status: order.status,
        total: order.total / 100,
        shippingName: order.shipping_name,
        shippingAddress: order.shipping_address,
        shippingCity: order.shipping_city,
        shippingPincode: order.shipping_pincode,
        razorpayOrderId: order.razorpay_order_id,
        razorpayPaymentId: order.razorpay_payment_id,
        createdAt: order.created_at,
      },
      items: items.results.map(i => ({
        id: i.id,
        title: i.title,
        imageUrl: i.image_url,
        quantity: i.quantity,
        price: i.price / 100,
      })),
    });
  } catch (error) {
    console.error('Order detail error:', error);
    return c.json({ error: 'Failed to fetch order' }, 500);
  }
});

export { orders as default };