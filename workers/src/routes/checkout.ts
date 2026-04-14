import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { verify as verifyJWT } from 'jose';
import type { Env } from '../index';

const checkout = new Hono<{ Bindings: Env }>();

const JWT_SECRET = new TextEncoder().encode('your-super-secret-jwt-key-change-in-production');

async function getUserFromCookie(c: any) {
  const token = getCookie(c, 'auth_token');
  if (!token) return null;

  try {
    const payload = await verifyJWT(token, JWT_SECRET);
    return payload as { userId: string; email: string; role: string };
  } catch {
    return null;
  }
}

checkout.post('/create-order', async (c) => {
  try {
    const user = await getUserFromCookie(c);
    const { items, shipping } = await c.req.json();

    if (!items || items.length === 0) {
      return c.json({ error: 'Cart is empty' }, 400);
    }

    if (!shipping || !shipping.name || !shipping.address || !shipping.city || !shipping.pincode) {
      return c.json({ error: 'Complete shipping address required' }, 400);
    }

    let total = 0;
    for (const item of items) {
      total += item.price * item.quantity;
    }

    const razorpayKeyId = c.env.RAZORPAY_KEY_ID;
    const orderId = crypto.randomUUID();

    const razorpayOrder = {
      id: `order_${Date.now()}`,
      entity: 'order',
      amount: total * 100,
      amount_currency: 'INR',
      receipt: orderId,
      status: 'created',
    };

    return c.json({
      orderId,
      razorpayOrder,
      keyId: razorpayKeyId,
      amount: total * 100,
      currency: 'INR',
    });
  } catch (error) {
    console.error('Create order error:', error);
    return c.json({ error: 'Failed to create order' }, 500);
  }
});

checkout.post('/verify', async (c) => {
  try {
    const user = await getUserFromCookie(c);
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, items, shipping, total } = await c.req.json();

    const signatureVerification = verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);

    if (!signatureVerification) {
      return c.json({ error: 'Invalid payment signature' }, 400);
    }

    const userId = user?.userId || 'guest';

    const orderId = crypto.randomUUID();
    const orderTotal = total * 100;

    await c.env.DB
      .prepare(`
        INSERT INTO orders (id, user_id, status, total, shipping_name, shipping_address, shipping_city, shipping_pincode, razorpay_order_id, razorpay_payment_id)
        VALUES (?, ?, 'paid', ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        orderId,
        userId,
        orderTotal,
        shipping.name,
        shipping.address,
        shipping.city,
        shipping.pincode,
        razorpayOrderId,
        razorpayPaymentId
      )
      .run();

    for (const item of items) {
      const itemId = crypto.randomUUID();
      const itemPrice = Math.round(item.price * 100);

      await c.env.DB
        .prepare(`
          INSERT INTO order_items (id, order_id, product_id, quantity, price)
          VALUES (?, ?, ?, ?, ?)
        `)
        .bind(itemId, orderId, item.productId, item.quantity, itemPrice)
        .run();

      const product = await c.env.DB
        .prepare('SELECT stock FROM products WHERE id = ?')
        .bind(item.productId)
        .first<{ stock: number }>();

      if (product) {
        await c.env.DB
          .prepare('UPDATE products SET stock = stock - ? WHERE id = ?')
          .bind(item.quantity, item.productId)
          .run();
      }
    }

    return c.json({
      success: true,
      orderId,
      message: 'Order placed successfully',
    });
  } catch (error) {
    console.error('Verify order error:', error);
    return c.json({ error: 'Failed to verify order' }, 500);
  }
});

function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string): boolean {
  const expectedSignature = Buffer.from(
    orderId + '|' + paymentId
  ).toString('base64');

  return signature === expectedSignature;
}

export { checkout as default };