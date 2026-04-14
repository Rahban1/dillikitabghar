-- Dilli Kitab Ghar Database Schema
-- Run with: npx wrangler d1 execute DILLI-KITAB-GHAR --remote --file=schema.sql

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT,
  editor TEXT,
  price INTEGER NOT NULL,
  description TEXT,
  image_url TEXT,
  category TEXT DEFAULT 'Urdu Literature',
  stock INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  role TEXT DEFAULT 'customer',
  created_at TEXT DEFAULT (datetime('now'))
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  status TEXT DEFAULT 'pending',
  total INTEGER NOT NULL,
  shipping_name TEXT,
  shipping_address TEXT,
  shipping_city TEXT,
  shipping_pincode TEXT,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Order items
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT REFERENCES orders(id),
  product_id TEXT REFERENCES products(id),
  quantity INTEGER NOT NULL,
  price INTEGER NOT NULL
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_products_title ON products(title);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- Seed data for initial books
INSERT INTO products (id, title, author, editor, price, image_url, category, stock) VALUES
('1', 'Mushtaq Ahmed Zahidi ke Muntakhab Mazameen', NULL, 'Abdul Aziz', 30000, 'https://images.dillikitabghar.com/mushtaq-ahmed-zahidi.jpg', 'Urdu Literature', 50),
('2', 'Khwaja Fazl Ahmed Shaida Dehlavi ke mazameen', NULL, 'Abdul Aziz', 25000, 'https://images.dillikitabghar.com/khwaja-fazl.jpg', 'Urdu Literature', 30),
('3', 'Dunya Aurat Ki Nazar Mein', 'Daniel Majchrowicz', NULL, 60000, 'https://images.dillikitabghar.com/dunya-aurat.jpg', 'Philosophy', 20),
('4', 'Baqiyat Ghulam Abbas', NULL, 'Abdur Rasheed', 120000, 'https://images.dillikitabghar.com/baqiyat-ghulam-abbas.jpg', 'Urdu Literature', 15),
('5', 'Naqlen aur Hikayaten', NULL, 'Abdur Rasheed', 29900, 'https://images.dillikitabghar.com/naqlen-hikayaten.jpg', 'Urdu Literature', 25),
('6', 'Baqyat-e-Firaq', NULL, 'Abdul Aziz', 140000, 'https://images.dillikitabghar.com/baqyat-firaq.jpg', 'Urdu Literature', 10),
('7', 'Tarikh e Sultan Qutb Shah (Persian)', NULL, 'Zarina Parveen', 35000, 'https://images.dillikitabghar.com/tarikh-qutb-shah.jpg', 'Persian', 40),
('8', 'Maasir e Nizami (Persian)', NULL, 'Zarina Parveen', 35000, 'https://images.dillikitabghar.com/maasir-nizami.jpg', 'Persian', 35),
('9', 'Siayar ul Arifin (Persian)', NULL, 'Nikhat Fatema', 50000, 'https://images.dillikitabghar.com/siayar-arifin.jpg', 'Persian', 20),
('10', 'Rag Darshan', NULL, 'Chander Shekhar', 60000, 'https://images.dillikitabghar.com/rag-darshan.jpg', 'Urdu Literature', 18),
('11', 'Karnama e Shauq', NULL, 'Shehpar Rasool', 15000, 'https://images.dillikitabghar.com/karnama-shauq.jpg', 'Urdu Literature', 45),
('12', 'Waqai Asad Beg Qazvini', NULL, 'Chander Shekhar', 50000, 'https://images.dillikitabghar.com/waqai-asad.jpg', 'Urdu Literature', 22);

-- Create admin user (password: admin123 - CHANGE THIS!)
-- Hash generated with bcrypt, cost factor 10
INSERT INTO users (id, email, password_hash, name, role) VALUES
('admin-1', 'dillikitabghar@gmail.com', '$2a$10$rQnM1xfK8Y5vJ7lPdZ6XaOqWL8gH3kQ5Y6Z1wW2xV8yT9mN0pL3qK', 'Admin', 'admin');