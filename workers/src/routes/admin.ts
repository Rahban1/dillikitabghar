import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { verify as verifyJWT } from 'jose';
import type { Env } from '../index';

const admin = new Hono<{ Bindings: Env }>();

const JWT_SECRET = new TextEncoder().encode('your-super-secret-jwt-key-change-in-production');

async function verifyAdmin(c: any) {
  const token = getCookie(c, 'auth_token');
  if (!token) return false;

  try {
    const payload = await verifyJWT(token, JWT_SECRET);
    return (payload as { role: string }).role === 'admin';
  } catch {
    return false;
  }
}

admin.use('*', async (c, next) => {
  const isAdmin = await verifyAdmin(c);
  if (!isAdmin) {
    return c.json({ error: 'Admin access required' }, 403);
  }
  await next();
});

admin.get('/products', async (c) => {
  try {
    const products = await c.env.DB
      .prepare('SELECT * FROM products ORDER BY created_at DESC')
      .all<{
        id: string;
        title: string;
        author: string | null;
        editor: string | null;
        price: number;
        description: string | null;
        image_url: string | null;
        category: string | null;
        stock: number;
      }>();

    return c.json({
      products: products.results.map(p => ({
        id: p.id,
        title: p.title,
        author: p.author,
        editor: p.editor,
        price: p.price / 100,
        description: p.description,
        imageUrl: p.image_url,
        category: p.category,
        stock: p.stock,
      })),
    });
  } catch (error) {
    console.error('Admin products error:', error);
    return c.json({ error: 'Failed to fetch products' }, 500);
  }
});

admin.post('/products', async (c) => {
  try {
    const { title, author, editor, price, description, imageUrl, category, stock } = await c.req.json();

    if (!title || !price) {
      return c.json({ error: 'Title and price are required' }, 400);
    }

    const id = crypto.randomUUID();
    const priceInPaisa = Math.round(price * 100);

    await c.env.DB
      .prepare(`
        INSERT INTO products (id, title, author, editor, price, description, image_url, category, stock)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(id, title, author || null, editor || null, priceInPaisa, description || null, imageUrl || null, category || 'Urdu Literature', stock || 0)
      .run();

    return c.json({ id, title, author, editor, price, description, imageUrl, category, stock });
  } catch (error) {
    console.error('Create product error:', error);
    return c.json({ error: 'Failed to create product' }, 500);
  }
});

admin.put('/products/:id', async (c) => {
  try {
    const { id } = c.req.param();
    const { title, author, editor, price, description, imageUrl, category, stock } = await c.req.json();

    const updates: string[] = [];
    const bindings: (string | number | null)[] = [];

    if (title !== undefined) {
      updates.push('title = ?');
      bindings.push(title);
    }
    if (author !== undefined) {
      updates.push('author = ?');
      bindings.push(author);
    }
    if (editor !== undefined) {
      updates.push('editor = ?');
      bindings.push(editor);
    }
    if (price !== undefined) {
      updates.push('price = ?');
      bindings.push(Math.round(price * 100));
    }
    if (description !== undefined) {
      updates.push('description = ?');
      bindings.push(description);
    }
    if (imageUrl !== undefined) {
      updates.push('image_url = ?');
      bindings.push(imageUrl);
    }
    if (category !== undefined) {
      updates.push('category = ?');
      bindings.push(category);
    }
    if (stock !== undefined) {
      updates.push('stock = ?');
      bindings.push(stock);
    }

    if (updates.length === 0) {
      return c.json({ error: 'No fields to update' }, 400);
    }

    bindings.push(id);

    await c.env.DB
      .prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`)
      .bind(...bindings)
      .run();

    return c.json({ success: true });
  } catch (error) {
    console.error('Update product error:', error);
    return c.json({ error: 'Failed to update product' }, 500);
  }
});

admin.delete('/products/:id', async (c) => {
  try {
    const { id } = c.req.param();

    await c.env.DB
      .prepare('DELETE FROM products WHERE id = ?')
      .bind(id)
      .run();

    return c.json({ success: true });
  } catch (error) {
    console.error('Delete product error:', error);
    return c.json({ error: 'Failed to delete product' }, 500);
  }
});

admin.get('/orders', async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const offset = (page - 1) * limit;
    const status = c.req.query('status');

    let query = `
      SELECT o.*, u.name as customer_name, u.email as customer_email,
        (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
    `;
    const bindings: (string | number)[] = [];

    if (status) {
      query += ' WHERE o.status = ?';
      bindings.push(status);
    }

    query += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
    bindings.push(limit, offset);

    const result = await c.env.DB.prepare(query).bind(...bindings).all<any>();

    const countQuery = status
      ? 'SELECT COUNT(*) as count FROM orders WHERE status = ?'
      : 'SELECT COUNT(*) as count FROM orders';
    const countBindings = status ? [status] : [];
    const countResult = await c.env.DB.prepare(countQuery).bind(...countBindings).first<{ count: number }>();

    return c.json({
      orders: result.results.map(o => ({
        id: o.id,
        status: o.status,
        total: o.total / 100,
        shippingName: o.shipping_name,
        shippingCity: o.shipping_city,
        customerName: o.customer_name,
        customerEmail: o.customer_email,
        itemCount: o.item_count,
        createdAt: o.created_at,
      })),
      total: countResult?.count || 0,
      page,
      limit,
    });
  } catch (error) {
    console.error('Admin orders error:', error);
    return c.json({ error: 'Failed to fetch orders' }, 500);
  }
});

admin.put('/orders/:id/status', async (c) => {
  try {
    const { id } = c.req.param();
    const { status } = await c.req.json();

    const validStatuses = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return c.json({ error: 'Invalid status' }, 400);
    }

    await c.env.DB
      .prepare('UPDATE orders SET status = ? WHERE id = ?')
      .bind(status, id)
      .run();

    return c.json({ success: true });
  } catch (error) {
    console.error('Update order status error:', error);
    return c.json({ error: 'Failed to update status' }, 500);
  }
});

admin.post('/upload', async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }

    const fileName = `${Date.now()}-${file.name}`;
    const uploadedFile = await c.env.IMAGES.put(fileName, file.stream(), {
      httpMetadata: {
        contentType: file.type,
      },
    });

    return c.json({
      url: `https://images.dillikitabghar.com/${fileName}`,
      key: uploadedFile.key,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return c.json({ error: 'Failed to upload file' }, 500);
  }
});

export { admin as default };