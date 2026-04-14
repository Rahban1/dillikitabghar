import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import type { Env } from '../index';

interface CartItem {
  productId: string;
  quantity: number;
  title: string;
  price: number;
  imageUrl: string;
}

interface Cart {
  items: CartItem[];
  updatedAt: string;
}

const cart = new Hono<{ Bindings: Env }>();

function getCartId(c: any): string {
  let cartId = getCookie(c, 'cart_id');
  if (!cartId) {
    cartId = crypto.randomUUID();
    setCookie(c, 'cart_id', cartId, {
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return cartId;
}

cart.get('/', async (c) => {
  try {
    const cartId = getCartId(c);
    const cartData = await c.env.CART.get(cartId, 'json') as Cart | null;

    if (!cartData || !cartData.items.length) {
      return c.json({ items: [], total: 0 });
    }

    let total = 0;
    for (const item of cartData.items) {
      total += item.price * item.quantity;
    }

    return c.json({
      items: cartData.items,
      total,
    });
  } catch (error) {
    console.error('Cart get error:', error);
    return c.json({ error: 'Failed to get cart' }, 500);
  }
});

cart.post('/items', async (c) => {
  try {
    const { productId, quantity = 1 } = await c.req.json();
    const cartId = getCartId(c);

    const product = await c.env.DB
      .prepare('SELECT id, title, price, image_url, stock FROM products WHERE id = ?')
      .bind(productId)
      .first<{ id: string; title: string; price: number; image_url: string; stock: number }>();

    if (!product) {
      return c.json({ error: 'Product not found' }, 404);
    }

    const cartData = (await c.env.CART.get(cartId, 'json') as Cart | null) || {
      items: [],
      updatedAt: new Date().toISOString(),
    };

    const existingItem = cartData.items.find(item => item.productId === productId);

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      if (newQuantity > product.stock) {
        return c.json({ error: 'Not enough stock' }, 400);
      }
      existingItem.quantity = newQuantity;
    } else {
      if (quantity > product.stock) {
        return c.json({ error: 'Not enough stock' }, 400);
      }
      cartData.items.push({
        productId,
        quantity,
        title: product.title,
        price: product.price / 100,
        imageUrl: product.image_url,
      });
    }

    cartData.updatedAt = new Date().toISOString();
    await c.env.CART.put(cartId, JSON.stringify(cartData));

    let total = 0;
    for (const item of cartData.items) {
      total += item.price * item.quantity;
    }

    return c.json({ items: cartData.items, total });
  } catch (error) {
    console.error('Cart add error:', error);
    return c.json({ error: 'Failed to add item to cart' }, 500);
  }
});

cart.put('/items/:productId', async (c) => {
  try {
    const { productId } = c.req.param();
    const { quantity } = await c.req.json();
    const cartId = getCartId(c);

    if (quantity < 1) {
      return c.json({ error: 'Quantity must be at least 1' }, 400);
    }

    const product = await c.env.DB
      .prepare('SELECT id, stock FROM products WHERE id = ?')
      .bind(productId)
      .first<{ id: string; stock: number }>();

    if (!product) {
      return c.json({ error: 'Product not found' }, 404);
    }

    if (quantity > product.stock) {
      return c.json({ error: 'Not enough stock' }, 400);
    }

    const cartData = await c.env.CART.get(cartId, 'json') as Cart | null;

    if (!cartData) {
      return c.json({ error: 'Cart not found' }, 404);
    }

    const item = cartData.items.find(i => i.productId === productId);
    if (!item) {
      return c.json({ error: 'Item not in cart' }, 404);
    }

    item.quantity = quantity;
    cartData.updatedAt = new Date().toISOString();
    await c.env.CART.put(cartId, JSON.stringify(cartData));

    let total = 0;
    for (const i of cartData.items) {
      total += i.price * i.quantity;
    }

    return c.json({ items: cartData.items, total });
  } catch (error) {
    console.error('Cart update error:', error);
    return c.json({ error: 'Failed to update cart' }, 500);
  }
});

cart.delete('/items/:productId', async (c) => {
  try {
    const { productId } = c.req.param();
    const cartId = getCartId(c);

    const cartData = await c.env.CART.get(cartId, 'json') as Cart | null;

    if (!cartData) {
      return c.json({ error: 'Cart not found' }, 404);
    }

    cartData.items = cartData.items.filter(i => i.productId !== productId);
    cartData.updatedAt = new Date().toISOString();
    await c.env.CART.put(cartId, JSON.stringify(cartData));

    let total = 0;
    for (const item of cartData.items) {
      total += item.price * item.quantity;
    }

    return c.json({ items: cartData.items, total });
  } catch (error) {
    console.error('Cart delete error:', error);
    return c.json({ error: 'Failed to delete item' }, 500);
  }
});

cart.delete('/', async (c) => {
  try {
    const cartId = getCartId(c);
    await c.env.CART.delete(cartId);
    return c.json({ items: [], total: 0 });
  } catch (error) {
    console.error('Cart clear error:', error);
    return c.json({ error: 'Failed to clear cart' }, 500);
  }
});

export { cart as default };