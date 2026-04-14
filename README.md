# Dilli Kitab Ghar

A modern e-commerce book store built with Astro, Cloudflare Workers, and D1 database.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│ FRONTEND                    │ BACKEND                       │
│ Cloudflare Pages (Astro)    │ Cloudflare Workers (Hono.js) │
│ Prerendered static pages    │ API endpoints                │
│ React islands for cart/auth │ D1 SQLite database           │
└─────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology | Cost |
|-------|------------|------|
| Frontend | Astro 5 + React | Free |
| Backend | Hono.js on Workers | Free tier |
| Database | Cloudflare D1 | 5GB free |
| Storage | Cloudflare R2 | 10GB free |
| KV Store | Cloudflare KV | 1M reads/day free |
| Payments | Razorpay | 2% + GST per transaction |
| Email | Resend | 3000/month free |

**Total: $0-$5/month**

## Project Structure

```
dillikitabghar/
├── astro/                    # Frontend (Astro)
│   ├── src/
│   │   ├── components/       # React components (Cart, Auth)
│   │   ├── layouts/          # Astro layouts
│   │   ├── lib/              # API client
│   │   ├── pages/            # Routes
│   │   └── styles/           # Tailwind CSS
│   └── astro.config.mjs
│
├── workers/                  # Backend (Hono.js)
│   ├── src/
│   │   ├── index.ts          # Main entry
│   │   ├── schema.ts         # Drizzle schema
│   │   ├── routes/           # API routes
│   │   └── middleware/       # Auth middleware
│   └── wrangler.toml
│
├── database/
│   └── schema.sql            # D1 database schema
│
└── README.md
```

## Setup Instructions

### 1. Prerequisites

- Node.js 18+
- Wrangler CLI: `npm install -g wrangler`
- Cloudflare account

### 2. Clone and Install

```bash
cd dillikitabghar

# Frontend
cd astro
npm install

# Backend
cd ../workers
npm install
```

### 3. Cloudflare Resources

Create these resources in your Cloudflare dashboard:

1. **D1 Database**
   ```bash
   wrangler d1 create DILLI-KITAB-GHAR
   ```
   Copy the `database_id` to `wrangler.toml`

2. **KV Namespace**
   ```bash
   wrangler kv:namespace create CART
   ```
   Copy the `id` to `wrangler.toml`

3. **R2 Bucket**
   - Create bucket named `dillikitabghar-images` in Cloudflare R2 dashboard
   - Add to `wrangler.toml`

4. **Razorpay Account**
   - Get your `key_id` and `key_secret` from Razorpay Dashboard
   - Add `key_id` to `wrangler.toml` vars
   - Set `key_secret` as a secret: `wrangler secret put RAZORPAY_KEY_SECRET`

5. **JWT Secret**
   ```bash
   wrangler secret put JWT_SECRET
   # Generate a secure random string
   openssl rand -base64 32
   ```

### 4. Initialize Database

```bash
cd workers
wrangler d1 execute DILLI-KITAB-GHAR --remote --file=../database/schema.sql
```

### 5. Deploy

```bash
# Deploy backend
cd workers
wrangler deploy

# Deploy frontend
cd ../astro
npm run build
wrangler pages deploy dist
```

### 6. Configure Domain

1. Add custom domain in Cloudflare Pages for Astro frontend
2. Add route in Workers for API (e.g., `api.dillikitabghar.com`)
3. Update `RAZORPAY_KEY_ID` with actual domain in Razorpay dashboard

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/products` | List products |
| GET | `/api/products/:id` | Get product |
| GET | `/api/cart` | Get cart |
| POST | `/api/cart/items` | Add to cart |
| PUT | `/api/cart/items/:id` | Update quantity |
| DELETE | `/api/cart/items/:id` | Remove item |
| POST | `/api/checkout/create-order` | Create order |
| POST | `/api/checkout/verify` | Verify payment |
| GET | `/api/orders` | List orders (auth) |
| GET | `/api/orders/:id` | Get order (auth) |
| POST | `/api/admin/products` | Add product (admin) |
| PUT | `/api/admin/products/:id` | Update product (admin) |
| DELETE | `/api/admin/products/:id` | Delete product (admin) |
| GET | `/api/admin/orders` | List all orders (admin) |
| PUT | `/api/admin/orders/:id/status` | Update status (admin) |

## Development

```bash
# Frontend dev
cd astro
npm run dev

# Backend dev (local)
cd workers
wrangler dev
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `RAZORPAY_KEY_ID` | Razorpay API key |
| `RAZORPAY_KEY_SECRET` | Razorpay API secret (secret) |
| `JWT_SECRET` | Secret for JWT signing (secret) |

## Default Admin Login

- Email: `dillikitabghar@gmail.com`
- Password: `admin123` (change immediately!)

## Cost Breakdown

| Month | Requests | Cost |
|-------|----------|------|
| 1 | 10,000 | $0 |
| 6 | 50,000 | $0 |
| 12 | 100,000 | $0 or $5* |

*Workers Paid plan if you exceed free tier limits

## TODO

- [ ] Add product search functionality
- [ ] Implement email notifications via Resend
- [ ] Add order tracking status page
- [ ] Create admin sales dashboard
- [ ] Add newsletter subscription
- [ ] Implement wishlist feature
- [ ] Add book reviews/ratings

## License

Private - Dilli Kitab Ghar