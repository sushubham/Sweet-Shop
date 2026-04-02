const express = require("express");
const Database = require("better-sqlite3");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

// ── Database Setup ────────────────────────────────────────────
const DB_PATH = path.join(__dirname, "sweetshop.db");
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance (high traffic)
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ── Schema ────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    name      TEXT    NOT NULL UNIQUE,
    slug      TEXT    NOT NULL UNIQUE,
    icon      TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER REFERENCES categories(id),
    name        TEXT    NOT NULL,
    slug        TEXT    NOT NULL UNIQUE,
    description TEXT,
    price       REAL    NOT NULL,
    weight      TEXT,
    stock       INTEGER DEFAULT 100,
    is_featured INTEGER DEFAULT 0,
    is_bestseller INTEGER DEFAULT 0,
    badge       TEXT,
    image_url   TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT   NOT NULL,
    customer_email TEXT  NOT NULL,
    customer_phone TEXT,
    address      TEXT,
    items        TEXT   NOT NULL,   -- JSON array
    subtotal     REAL   NOT NULL,
    delivery_fee REAL   DEFAULT 0,
    total        REAL   NOT NULL,
    status       TEXT   DEFAULT 'pending',
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER REFERENCES products(id),
    name       TEXT    NOT NULL,
    rating     INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment    TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
  CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);
  CREATE INDEX IF NOT EXISTS idx_reviews_product   ON reviews(product_id);
`);

// ── Seed Data ─────────────────────────────────────────────────
const categoryCount = db.prepare("SELECT COUNT(*) as c FROM categories").get().c;
if (categoryCount === 0) {
  const insertCat = db.prepare(
    "INSERT INTO categories (name, slug, icon) VALUES (?, ?, ?)"
  );
  const cats = db.transaction(() => {
    insertCat.run("Mithai",       "mithai",       "🍮");
    insertCat.run("Chocolates",   "chocolates",   "🍫");
    insertCat.run("Dry Fruit",    "dry-fruit",    "🥜");
    insertCat.run("Seasonal",     "seasonal",     "🎉");
    insertCat.run("Sugar Free",   "sugar-free",   "💚");
    insertCat.run("Gift Boxes",   "gift-boxes",   "🎁");
  });
  cats();

  const insertProd = db.prepare(`
    INSERT INTO products
      (category_id, name, slug, description, price, weight, stock, is_featured, is_bestseller, badge, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedProducts = db.transaction(() => {
    // Mithai (cat 1)
    insertProd.run(1,"Kaju Katli","kaju-katli","Premium cashew fudge made with pure desi ghee and finest cashews. Melt-in-mouth perfection.",699,"500g",80,1,1,"Bestseller","https://images.unsplash.com/photo-1666395523353-c52b5dccb9b0?w=400&q=80");
    insertProd.run(1,"Gulab Jamun","gulab-jamun","Soft khoya dumplings soaked in rose-flavored sugar syrup. Served warm.",299,"500g",100,1,1,"Popular","https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400&q=80");
    insertProd.run(1,"Rasgulla","rasgulla","Soft spongy cottage cheese balls in light sugar syrup — the classic Bengali delight.",279,"1kg",90,0,1,"Classic","https://images.unsplash.com/photo-1606312619070-d48b5exp?w=400&q=80");
    insertProd.run(1,"Motichoor Ladoo","motichoor-ladoo","Tiny boondi pearls bound together with saffron and cardamom. Festive favorite.",399,"500g",75,1,0,"Festive","https://images.unsplash.com/photo-1545015074-4e6c31b9b9a3?w=400&q=80");
    insertProd.run(1,"Barfi Assorted","barfi-assorted","Box of 16 mixed barfis — coconut, milk, pista and chocolate flavors.",549,"400g",60,0,0,null,"https://images.unsplash.com/photo-1619985469459-bb3f6ce2e13b?w=400&q=80");
    insertProd.run(1,"Halwa Sohan","halwa-sohan","Traditional Agra-style sohan papdi with layers of golden, flaky sweetness.",249,"250g",120,0,0,null,"https://images.unsplash.com/photo-1559060017-4d43f84b7a63?w=400&q=80");

    // Chocolates (cat 2)
    insertProd.run(2,"Dark Chocolate Box","dark-choco-box","75% single-origin dark chocolate truffles with sea salt and caramel.",799,"200g",50,1,0,"Premium","https://images.unsplash.com/photo-1548907040-4bea42b18e05?w=400&q=80");
    insertProd.run(2,"Milk Choco Barfi","milk-choco-barfi","Classic milk barfi dipped in Belgian milk chocolate. East meets West.",449,"300g",70,0,1,"New","https://images.unsplash.com/photo-1481391319762-47dff72954d9?w=400&q=80");

    // Dry Fruit (cat 3)
    insertProd.run(3,"Mixed Dry Fruit Box","dry-fruit-box","Premium California almonds, cashews, pistachios and Iranian dates, gift packed.",1299,"750g",40,1,0,"Gift Ready","https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=400&q=80");
    insertProd.run(3,"Kesar Pista Roll","kesar-pista-roll","Saffron-infused mawa rolls studded with premium pistachios.",599,"250g",55,0,1,"Signature","https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80");

    // Seasonal (cat 4)
    insertProd.run(4,"Diwali Special Hamper","diwali-hamper","5-box Diwali hamper with Kaju Katli, Ladoo, Barfi, Chocolates and Dry Fruits.",2499,"2.5kg",30,1,0,"Limited","https://images.unsplash.com/photo-1574316071802-0d684efa7bf5?w=400&q=80");

    // Sugar Free (cat 5)
    insertProd.run(5,"Sugar Free Kaju Katli","sf-kaju-katli","Same rich cashew taste with stevia. Perfect for health-conscious sweet lovers.",799,"250g",45,1,0,"Healthy","https://images.unsplash.com/photo-1610611424854-5f16599a40f4?w=400&q=80");

    // Gift Boxes (cat 6)
    insertProd.run(6,"Royal Gift Box","royal-gift-box","Hand-crafted wooden box with 12 assorted premium sweets. Perfect for gifting.",1999,"1kg",25,1,0,"Luxury","https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=400&q=80");
  });
  seedProducts();

  // Seed some reviews
  const insertRev = db.prepare("INSERT INTO reviews (product_id, name, rating, comment) VALUES (?,?,?,?)");
  const seedReviews = db.transaction(() => {
    insertRev.run(1,"Priya Sharma",5,"Absolutely loved it! The Kaju Katli was fresh and melted in my mouth. Will order again!");
    insertRev.run(1,"Rahul Gupta",5,"Ordered for Diwali — the whole family loved it. Quality is top notch.");
    insertRev.run(2,"Anita Verma",4,"Gulab Jamuns were soft and syrupy. Delivery was fast too!");
    insertRev.run(7,"Meera Nair",5,"The dark chocolate truffles are absolutely divine. Gift-worthy packaging too.");
  });
  seedReviews();

  console.log("✅ Database seeded with sample data");
}

// ─────────────────────────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────────────────────────

// GET /api/categories
app.get("/api/categories", (req, res) => {
  const rows = db.prepare("SELECT * FROM categories ORDER BY name").all();
  res.json({ success: true, data: rows });
});

// GET /api/products  ?category=slug&featured=1&search=q&page=1&limit=12
app.get("/api/products", (req, res) => {
  const { category, featured, bestseller, search, page = 1, limit = 12 } = req.query;
  let query = `
    SELECT p.*, c.name as category_name, c.slug as category_slug,
           ROUND(AVG(r.rating), 1) as avg_rating,
           COUNT(r.id) as review_count
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN reviews r ON r.product_id = p.id
    WHERE 1=1
  `;
  const params = [];

  if (category) {
    query += " AND c.slug = ?";
    params.push(category);
  }
  if (featured === "1") {
    query += " AND p.is_featured = 1";
  }
  if (bestseller === "1") {
    query += " AND p.is_bestseller = 1";
  }
  if (search) {
    query += " AND (p.name LIKE ? OR p.description LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }

  query += " GROUP BY p.id ORDER BY p.is_featured DESC, p.created_at DESC";

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const countStmt = db.prepare(`SELECT COUNT(*) as total FROM (${query})`);
  const total = countStmt.get(...params).total;

  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), offset);

  const rows = db.prepare(query).all(...params);
  res.json({
    success: true,
    data: rows,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  });
});

// GET /api/products/:slug
app.get("/api/products/:slug", (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name as category_name,
           ROUND(AVG(r.rating), 1) as avg_rating,
           COUNT(r.id) as review_count
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN reviews r ON r.product_id = p.id
    WHERE p.slug = ?
    GROUP BY p.id
  `).get(req.params.slug);

  if (!product) return res.status(404).json({ success: false, error: "Product not found" });

  const reviews = db.prepare(
    "SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC LIMIT 10"
  ).all(product.id);

  res.json({ success: true, data: { ...product, reviews } });
});

// POST /api/orders
app.post("/api/orders", (req, res) => {
  const { customer_name, customer_email, customer_phone, address, items } = req.body;

  if (!customer_name || !customer_email || !items?.length) {
    return res.status(400).json({ success: false, error: "Missing required fields" });
  }

  // Compute totals from DB prices (never trust client prices)
  let subtotal = 0;
  for (const item of items) {
    const product = db.prepare("SELECT price FROM products WHERE id = ?").get(item.product_id);
    if (!product) return res.status(400).json({ success: false, error: `Invalid product id: ${item.product_id}` });
    subtotal += product.price * item.quantity;
  }

  const delivery_fee = subtotal >= 999 ? 0 : 49;
  const total = subtotal + delivery_fee;

  const result = db.prepare(`
    INSERT INTO orders (customer_name, customer_email, customer_phone, address, items, subtotal, delivery_fee, total)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    customer_name, customer_email, customer_phone || null,
    address || null, JSON.stringify(items), subtotal, delivery_fee, total
  );

  // Decrement stock
  const decrement = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?");
  for (const item of items) {
    decrement.run(item.quantity, item.product_id, item.quantity);
  }

  res.json({
    success: true,
    data: {
      order_id: result.lastInsertRowid,
      subtotal,
      delivery_fee,
      total,
      message: "Order placed successfully! 🎉",
    },
  });
});

// POST /api/reviews
app.post("/api/reviews", (req, res) => {
  const { product_id, name, rating, comment } = req.body;
  if (!product_id || !name || !rating) {
    return res.status(400).json({ success: false, error: "Missing required fields" });
  }
  const result = db.prepare(
    "INSERT INTO reviews (product_id, name, rating, comment) VALUES (?, ?, ?, ?)"
  ).run(product_id, name, rating, comment || null);

  res.json({ success: true, data: { id: result.lastInsertRowid } });
});

// GET /api/stats  (admin dashboard)
app.get("/api/stats", (req, res) => {
  const stats = {
    total_orders:   db.prepare("SELECT COUNT(*) as c FROM orders").get().c,
    total_products: db.prepare("SELECT COUNT(*) as c FROM products").get().c,
    total_reviews:  db.prepare("SELECT COUNT(*) as c FROM reviews").get().c,
    revenue:        db.prepare("SELECT ROUND(SUM(total),2) as s FROM orders").get().s || 0,
    low_stock:      db.prepare("SELECT * FROM products WHERE stock < 20").all(),
    recent_orders:  db.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 5").all(),
  };
  res.json({ success: true, data: stats });
});

// Catch-all → serve frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  🍬 Sweet Shop API is running!
  ─────────────────────────────
  Local:  http://localhost:${PORT}
  API:    http://localhost:${PORT}/api/products
  `);
});
