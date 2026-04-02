# 🍬 Mithai Palace — Sweet Shop E-Commerce

A fully featured, production-ready e-commerce website for a sweet shop.

## 📁 Project Structure

```
sweet-shop/
├── backend/
│   ├── server.js        ← Express REST API + SQLite DB
│   └── package.json
├── frontend/
│   └── index.html       ← Complete SPA (HTML/CSS/JS)
└── README.md
```

---

## ⚡ Quick Start (< 5 minutes)

### 1. Install Node.js
Download from: https://nodejs.org (v18 or higher)

### 2. Setup Backend
```bash
cd sweet-shop/backend
npm install
npm start
```
API will run at: **http://localhost:5000**

### 3. Open Frontend
Open `frontend/index.html` in any browser.
The frontend auto-connects to the API and falls back to demo data if the API is offline.

---

## 🗄️ Database (SQLite)
- File: `backend/sweetshop.db` (auto-created on first run)
- WAL mode enabled for high-traffic concurrent reads
- Auto-seeded with 12 products, 6 categories, and sample reviews

### Tables
| Table        | Description                        |
|--------------|------------------------------------|
| `categories` | Product categories (Mithai, Chocolates, etc.) |
| `products`   | All sweet products with prices, stock, etc. |
| `orders`     | Customer orders with items JSON     |
| `reviews`    | Product reviews & ratings          |

---

## 🔌 API Endpoints

| Method | Endpoint              | Description                       |
|--------|-----------------------|-----------------------------------|
| GET    | `/api/categories`     | All categories                    |
| GET    | `/api/products`       | Products (filter by category, search, pagination) |
| GET    | `/api/products/:slug` | Single product with reviews       |
| POST   | `/api/orders`         | Place a new order                 |
| POST   | `/api/reviews`        | Submit a product review           |
| GET    | `/api/stats`          | Admin stats (orders, revenue)     |

### Query Parameters for `/api/products`
- `?category=mithai` — filter by category slug
- `?featured=1` — only featured products
- `?search=kaju` — full-text search
- `?page=1&limit=12` — pagination

### Order POST body:
```json
{
  "customer_name": "Priya Sharma",
  "customer_email": "priya@example.com",
  "customer_phone": "+91 98765 43210",
  "address": "123 Main St, Mumbai",
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 7, "quantity": 1 }
  ]
}
```

---

## 🎨 Features

### Frontend
- ✅ Stunning artisan design with Cormorant Garamond fonts
- ✅ Smooth animations and hover effects
- ✅ Category filtering
- ✅ Real-time search with debounce
- ✅ Shopping cart with localStorage persistence
- ✅ Checkout modal with order placement
- ✅ Wishlist toggle
- ✅ Toast notifications
- ✅ Fully responsive (mobile-first)
- ✅ Works offline with demo data if API is down

### Backend
- ✅ RESTful Express API
- ✅ SQLite with WAL mode (optimized for high traffic reads)
- ✅ Input validation
- ✅ Server-side price calculation (secure)
- ✅ Automatic stock decrement on orders
- ✅ Pagination support
- ✅ Free delivery logic (orders ≥ ₹999)
- ✅ Admin stats endpoint

---

## 🚀 Production Deployment

### Option A: VPS (Ubuntu/Nginx)
```bash
# Install PM2 for process management
npm install -g pm2
pm2 start backend/server.js --name sweetshop
pm2 save && pm2 startup

# Nginx config (serve frontend as static, proxy API)
# /etc/nginx/sites-enabled/sweetshop
server {
  listen 80;
  server_name yourdomain.com;

  root /var/www/sweet-shop/frontend;
  index index.html;

  location /api {
    proxy_pass http://localhost:5000;
  }
}
```

### Option B: Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm install
COPY . .
EXPOSE 5000
CMD ["node", "backend/server.js"]
```

---

## 🛡️ Security Checklist for Production
- [ ] Add rate limiting: `npm install express-rate-limit`
- [ ] Add helmet: `npm install helmet`
- [ ] Use HTTPS (Let's Encrypt)
- [ ] Validate and sanitize all inputs
- [ ] Move DB to `/var/data/` with proper permissions
- [ ] Add admin authentication for `/api/stats`

---

## 📞 Support
Made with ❤️ — customize freely for your sweet shop!
