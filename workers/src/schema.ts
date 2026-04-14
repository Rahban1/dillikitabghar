import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const products = sqliteTable('products', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  author: text('author'),
  editor: text('editor'),
  price: integer('price').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  category: text('category').default('Urdu Literature'),
  stock: integer('stock').default(0),
  createdAt: text('created_at'),
});

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').unique().notNull(),
  passwordHash: text('password_hash').notNull(),
  name: text('name'),
  role: text('role').default('customer'),
  createdAt: text('created_at'),
});

export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id),
  status: text('status').default('pending'),
  total: integer('total').notNull(),
  shippingName: text('shipping_name'),
  shippingAddress: text('shipping_address'),
  shippingCity: text('shipping_city'),
  shippingPincode: text('shipping_pincode'),
  razorpayOrderId: text('razorpay_order_id'),
  razorpayPaymentId: text('razorpay_payment_id'),
  createdAt: text('created_at'),
});

export const orderItems = sqliteTable('order_items', {
  id: text('id').primaryKey(),
  orderId: text('order_id').references(() => orders.id),
  productId: text('product_id').references(() => products.id),
  quantity: integer('quantity').notNull(),
  price: integer('price').notNull(),
});