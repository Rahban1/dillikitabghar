import { Hono } from 'hono';
import type { Env } from '../index';

const products = new Hono<{ Bindings: Env }>();

products.get('/', async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const offset = (page - 1) * limit;
    const category = c.req.query('category');
    const search = c.req.query('q');

    let query = 'SELECT * FROM products WHERE 1=1';
    const bindings: (string | number)[] = [];

    if (category) {
      query += ' AND category = ?';
      bindings.push(category);
    }

    if (search) {
      query += ' AND (title LIKE ? OR author LIKE ? OR editor LIKE ?)';
      const searchTerm = `%${search}%`;
      bindings.push(searchTerm, searchTerm, searchTerm);
    }

    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as count');
    const countResult = await c.env.DB
      .prepare(countQuery)
      .bind(...bindings)
      .first<{ count: number }>();

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    bindings.push(limit, offset);

    const result = await c.env.DB
      .prepare(query)
      .bind(...bindings)
      .all<{
        id: string;
        title: string;
        author: string | null;
        editor: string | null;
        price: number;
        image_url: string | null;
        category: string | null;
        stock: number;
      }>();

    return c.json({
      products: result.results.map(p => ({
        id: p.id,
        title: p.title,
        author: p.author,
        editor: p.editor,
        price: p.price / 100,
        imageUrl: p.image_url,
        category: p.category,
        stock: p.stock,
      })),
      total: countResult?.count || 0,
      page,
      limit,
      totalPages: Math.ceil((countResult?.count || 0) / limit),
    });
  } catch (error) {
    console.error('Products list error:', error);
    return c.json({ error: 'Failed to fetch products' }, 500);
  }
});

products.get('/:id', async (c) => {
  try {
    const id = c.req.param('id');

    const product = await c.env.DB
      .prepare('SELECT * FROM products WHERE id = ?')
      .bind(id)
      .first<{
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

    if (!product) {
      return c.json({ error: 'Product not found' }, 404);
    }

    return c.json({
      product: {
        id: product.id,
        title: product.title,
        author: product.author,
        editor: product.editor,
        price: product.price / 100,
        description: product.description,
        imageUrl: product.image_url,
        category: product.category,
        stock: product.stock,
      },
    });
  } catch (error) {
    console.error('Product detail error:', error);
    return c.json({ error: 'Failed to fetch product' }, 500);
  }
});

products.get('/categories', async (c) => {
  try {
    const result = await c.env.DB
      .prepare('SELECT DISTINCT category FROM products WHERE category IS NOT NULL')
      .all<{ category: string }>();

    return c.json({
      categories: result.results.map(r => r.category),
    });
  } catch (error) {
    console.error('Categories error:', error);
    return c.json({ error: 'Failed to fetch categories' }, 500);
  }
});

export { products as default };