import { hash, verify } from 'bcryptjs';
import { sign, verify as verifyJWT } from 'jose';
import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { Env } from '../index';

const auth = new Hono<{ Bindings: Env }>();

const JWT_SECRET = new TextEncoder().encode('your-super-secret-jwt-key-change-in-production');

auth.post('/register', async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    const existingUser = await c.env.DB
      .prepare('SELECT id FROM users WHERE email = ?')
      .bind(email)
      .first();

    if (existingUser) {
      return c.json({ error: 'User already exists' }, 409);
    }

    const passwordHash = await hash(password, 10);
    const userId = crypto.randomUUID();

    await c.env.DB
      .prepare('INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)')
      .bind(userId, email, passwordHash, name || null)
      .run();

    const token = await new signJwt({ userId, email, role: 'customer' });

    setCookie(c, 'auth_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return c.json({ user: { id: userId, email, name, role: 'customer' }, token });
  } catch (error) {
    console.error('Register error:', error);
    return c.json({ error: 'Registration failed' }, 500);
  }
});

auth.post('/login', async (c) => {
  try {
    const { email, password } = await c.req.json();

    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    const user = await c.env.DB
      .prepare('SELECT * FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string; email: string; password_hash: string; name: string; role: string }>();

    if (!user) {
      return c.json({ error: 'Invalid credentials' }, 401);
    }

    const isValid = await verify(password, user.password_hash);
    if (!isValid) {
      return c.json({ error: 'Invalid credentials' }, 401);
    }

    const token = await new signJwt({ userId: user.id, email: user.email, role: user.role });

    setCookie(c, 'auth_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return c.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    return c.json({ error: 'Login failed' }, 500);
  }
});

auth.post('/logout', async (c) => {
  deleteCookie(c, 'auth_token');
  return c.json({ success: true });
});

auth.get('/me', async (c) => {
  try {
    const token = getCookie(c, 'auth_token');
    if (!token) {
      return c.json({ error: 'Not authenticated' }, 401);
    }

    const payload = await verifyJWT(token, JWT_SECRET);
    const { userId } = payload as { userId: string };

    const user = await c.env.DB
      .prepare('SELECT id, email, name, role FROM users WHERE id = ?')
      .bind(userId)
      .first<{ id: string; email: string; name: string; role: string }>();

    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }

    return c.json({ user });
  } catch (error) {
    return c.json({ error: 'Invalid token' }, 401);
  }
});

async function signJwt(payload: { userId: string; email: string; role: string }) {
  return await new sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export { auth as default };