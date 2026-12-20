import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import db from './db.js';
import {
  COOKIE_NAME,
  CUSTOMER_COOKIE_NAME,
  createCustomerSession,
  createSession,
  deleteCustomerSession,
  deleteSession,
  extractCustomerToken,
  extractToken,
  getAdminFromRequest,
  getCustomerFromRequest,
  hashPassword,
  normalizePhone,
  requireAdmin,
  requireCustomer,
  verifyPassword
} from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const uploadsDir = path.join(__dirname, 'uploads');
const publicImagesDir = path.join(rootDir, 'public', 'images');
const distDir = path.join(rootDir, 'dist');

fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-z0-9-_]/gi, '-')
      .toLowerCase()
      .slice(0, 32);
    cb(null, `${Date.now()}-${safeBase || 'item'}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpe?g|webp|gif|avif)$/i.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (PNG, JPG, WebP, GIF, AVIF) are allowed.'));
    }
  }
});

const app = express();
app.use(express.json({ limit: '2mb' }));

app.use('/uploads', express.static(uploadsDir, { dotfiles: 'allow' }));
app.use('/images', express.static(publicImagesDir, { dotfiles: 'allow' }));

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function parseJsonSafe(str, fallback = []) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function hydrateProduct(row) {
  return {
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.category_name || '',
    categorySlug: row.category_slug || '',
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: row.price,
    comparePrice: row.compare_price,
    imageUrl: row.image_url,
    variants: parseJsonSafe(row.variants_json, []),
    addons: parseJsonSafe(row.addons_json, []),
    badges: parseJsonSafe(row.badges_json, []),
    isAvailable: Boolean(row.is_available),
    isFeatured: Boolean(row.is_featured),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function hydrateOrder(row) {
  return {
    id: row.id,
    orderCode: row.order_code,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerAddress: row.customer_address,
    orderType: row.order_type,
    paymentMethod: row.payment_method,
    notes: row.notes,
    items: parseJsonSafe(row.items_json, []),
    subtotal: row.subtotal,
    discount: row.discount,
    deliveryFee: row.delivery_fee,
    total: row.total,
    promoCode: row.promo_code,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function computeDiscount(promoRow, subtotal) {
  if (!promoRow || !promoRow.is_active) return 0;
  if (subtotal < promoRow.min_order) return 0;
  if (promoRow.discount_type === 'percent') {
    return Math.min(subtotal, Math.round((subtotal * promoRow.discount_value) / 100));
  }
  return Math.min(subtotal, promoRow.discount_value);
}

// ---------- PUBLIC ENDPOINTS ----------

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get('/api/store', (_req, res) => {
  const settings = getSettingsMap();
  const categories = db
    .prepare('SELECT id, name, slug, description, sort_order AS sortOrder FROM categories ORDER BY sort_order ASC, id ASC')
    .all();

  const productRows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.sort_order ASC, p.id ASC`
    )
    .all();

  const activePromos = db
    .prepare('SELECT code, discount_type AS discountType, discount_value AS discountValue, min_order AS minOrder, description FROM promos WHERE is_active = 1')
    .all();

  res.json({
    settings,
    categories,
    products: productRows.map(hydrateProduct),
    promos: activePromos
  });
});

app.post('/api/promos/validate', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Number(req.body?.subtotal || 0);
  if (!code) {
    return res.status(400).json({ error: 'Please enter a promo code.' });
  }
  const promo = db.prepare('SELECT * FROM promos WHERE UPPER(code) = ?').get(code);
  if (!promo || !promo.is_active) {
    return res.status(404).json({ error: 'Invalid or expired promo code.' });
  }
  if (subtotal < promo.min_order) {
    return res.status(400).json({
      error: `Minimum order of ৳${promo.min_order} required for ${promo.code}.`
    });
  }
  const discount = computeDiscount(promo, subtotal);
  res.json({
    valid: true,
    code: promo.code,
    discount,
    description: promo.description
  });
});

app.post('/api/orders', (req, res) => {
  const {
    customerName,
    customerPhone,
    customerAddress = '',
    orderType = 'delivery',
    paymentMethod = 'Cash on Delivery',
    notes = '',
    promoCode = '',
    items = []
  } = req.body || {};

  if (!String(customerName || '').trim()) {
    return res.status(400).json({ error: 'Customer name is required.' });
  }
  if (!String(customerPhone || '').trim()) {
    return res.status(400).json({ error: 'Phone number is required.' });
  }
  if (!['delivery', 'pickup', 'dine-in'].includes(orderType)) {
    return res.status(400).json({ error: 'Invalid order type.' });
  }
  if (orderType === 'delivery' && !String(customerAddress || '').trim()) {
    return res.status(400).json({ error: 'Delivery address is required.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  const verifiedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(item.productId));
    if (!prod || !prod.is_available) {
      return res.status(400).json({
        error: `Sorry, "${item.name || 'an item'}" is currently unavailable.`
      });
    }

    const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
    const variants = parseJsonSafe(prod.variants_json, []);
    const addonsCatalog = parseJsonSafe(prod.addons_json, []);

    let basePrice = prod.price;
    let chosenVariant = null;
    if (variants.length > 0 && item.variant) {
      const matched = variants.find((v) => v.name === item.variant);
      if (matched) {
        basePrice = Number(matched.price);
        chosenVariant = matched.name;
      }
    }

    const chosenAddons = [];
    let addonsTotal = 0;
    if (Array.isArray(item.addons)) {
      for (const addonName of item.addons) {
        const nameStr = typeof addonName === 'string' ? addonName : addonName?.name;
        const matchedAddon = addonsCatalog.find((a) => a.name === nameStr);
        if (matchedAddon) {
          chosenAddons.push({ name: matchedAddon.name, price: Number(matchedAddon.price) });
          addonsTotal += Number(matchedAddon.price);
        }
      }
    }

    const unitPrice = basePrice + addonsTotal;
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;

    verifiedItems.push({
      productId: prod.id,
      name: prod.name,
      variant: chosenVariant,
      addons: chosenAddons,
      unitPrice,
      quantity: qty,
      lineTotal
    });
  }

  const settings = getSettingsMap();
  const baseDeliveryFee = Number(settings.deliveryFee || 50);
  const freeDeliveryMin = Number(settings.freeDeliveryMin || 800);

  let discount = 0;
  let appliedPromo = '';
  const cleanCode = String(promoCode || '').trim().toUpperCase();
  if (cleanCode) {
    const promo = db.prepare('SELECT * FROM promos WHERE UPPER(code) = ?').get(cleanCode);
    if (promo && promo.is_active && subtotal >= promo.min_order) {
      discount = computeDiscount(promo, subtotal);
      appliedPromo = promo.code;
    }
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const deliveryFee =
    orderType === 'delivery' && afterDiscount < freeDeliveryMin ? baseDeliveryFee : 0;
  const total = afterDiscount + deliveryFee;

  const maxRow = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM orders').get();
  const orderCode = `PB-${1001 + Number(maxRow.maxId)}`;
  const loggedCustomer = getCustomerFromRequest(req);

  const info = db
    .prepare(
      `INSERT INTO orders (
        order_code, customer_id, customer_name, customer_phone, customer_address,
        order_type, payment_method, notes, items_json,
        subtotal, discount, delivery_fee, total, promo_code, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(
      orderCode,
      loggedCustomer ? loggedCustomer.id : null,
      String(customerName).trim(),
      String(customerPhone).trim(),
      String(customerAddress).trim(),
      orderType,
      String(paymentMethod).trim(),
      String(notes).trim(),
      JSON.stringify(verifiedItems),
      subtotal,
      discount,
      deliveryFee,
      total,
      appliedPromo
    );

  if (loggedCustomer && orderType === 'delivery' && String(customerAddress).trim() && !loggedCustomer.address) {
    db.prepare('UPDATE customers SET address = ? WHERE id = ?').run(
      String(customerAddress).trim(),
      loggedCustomer.id
    );
  }

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ order: hydrateOrder(created) });
});

app.get('/api/orders/track/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const order = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?').get(code);
  if (!order) {
    return res.status(404).json({ error: 'No order found with that code.' });
  }
  const hydrated = hydrateOrder(order);
  res.json({
    order: {
      orderCode: hydrated.orderCode,
      status: hydrated.status,
      orderType: hydrated.orderType,
      paymentMethod: hydrated.paymentMethod,
      items: hydrated.items,
      subtotal: hydrated.subtotal,
      discount: hydrated.discount,
      deliveryFee: hydrated.deliveryFee,
      total: hydrated.total,
      createdAt: hydrated.createdAt,
      updatedAt: hydrated.updatedAt
    }
  });
});

// ---------- UNIFIED AUTH & CUSTOMER ACCOUNTS ----------

app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const rawPhone = String(req.body?.phone || '').trim();
  const phone = normalizePhone(rawPhone);
  const address = String(req.body?.address || '').trim();
  const password = String(req.body?.password || '');

  if (!name || name.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!phone || phone.length < 8) {
    return res.status(400).json({ error: 'Please enter a valid phone number.' });
  }
  if (rawPhone.includes('@')) {
    return res.status(400).json({ error: 'Please register with your phone number.' });
  }
  if (password && password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters (or leave blank).' });
  }

  const existing = db.prepare('SELECT id FROM customers WHERE phone = ?').get(phone);
  if (existing) {
    return res.status(409).json({
      error: 'An account with this phone number already exists. Please log in instead.'
    });
  }

  const passwordHash = password ? hashPassword(password) : '';
  const info = db
    .prepare('INSERT INTO customers (name, phone, address, password_hash) VALUES (?, ?, ?, ?)')
    .run(name, phone, address, passwordHash);

  const customerId = Number(info.lastInsertRowid);
  const { token, expiresAt } = createCustomerSession(customerId);
  res.cookie(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    expires: new Date(expiresAt)
  });

  res.status(201).json({
    role: 'customer',
    token,
    user: { id: customerId, name, phone, address }
  });
});

app.post('/api/auth/login', (req, res) => {
  const identifier = String(req.body?.identifier || req.body?.email || req.body?.phone || '').trim();
  const password = String(req.body?.password || '');

  if (!identifier) {
    return res.status(400).json({ error: 'Please enter your phone number or email.' });
  }

  // 1. Check if credentials match an Admin account
  const admin = db.prepare('SELECT * FROM admins WHERE LOWER(email) = ?').get(identifier.toLowerCase());
  if (admin) {
    if (!verifyPassword(password, admin.password_hash)) {
      return res.status(401).json({ error: 'Invalid admin password.' });
    }
    const { token, expiresAt } = createSession(admin.id);
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      expires: new Date(expiresAt)
    });
    return res.json({
      role: 'admin',
      token,
      user: { id: admin.id, email: admin.email, name: admin.name }
    });
  }

  // 2. Otherwise check Customer accounts by normalized phone number
  const phone = normalizePhone(identifier);
  if (!phone || phone.length < 8) {
    return res.status(401).json({
      error: 'Invalid credentials. Customers can log in with their phone number or create an account.'
    });
  }

  const customer = db.prepare('SELECT * FROM customers WHERE phone = ?').get(phone);
  if (!customer) {
    return res.status(401).json({
      error: 'No account found for this phone number. Switch to "Create Account" to sign up.'
    });
  }

  if (customer.password_hash) {
    if (!password || !verifyPassword(password, customer.password_hash)) {
      return res.status(401).json({ error: 'Incorrect password for this account.' });
    }
  }

  const { token, expiresAt } = createCustomerSession(customer.id);
  res.cookie(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    expires: new Date(expiresAt)
  });

  res.json({
    role: 'customer',
    token,
    user: {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      address: customer.address || ''
    }
  });
});

app.get('/api/auth/me', (req, res) => {
  const admin = getAdminFromRequest(req);
  if (admin) {
    return res.json({
      role: 'admin',
      user: { id: admin.id, email: admin.email, name: admin.name }
    });
  }
  const customer = getCustomerFromRequest(req);
  if (customer) {
    return res.json({
      role: 'customer',
      user: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address
      }
    });
  }
  res.status(401).json({ error: 'Not authenticated' });
});

app.post('/api/auth/logout', (req, res) => {
  const adminToken = extractToken(req);
  const custToken = extractCustomerToken(req);
  if (adminToken) deleteSession(adminToken);
  if (custToken) deleteCustomerSession(custToken);
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.clearCookie(CUSTOMER_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/customer/orders', requireCustomer, (req, res) => {
  const rows = db
    .prepare(
      `SELECT * FROM orders
       WHERE customer_id = ? OR REPLACE(REPLACE(customer_phone, '-', ''), ' ', '') = ?
       ORDER BY id DESC`
    )
    .all(req.customer.id, req.customer.phone);
  res.json({ orders: rows.map(hydrateOrder) });
});

app.put('/api/customer/profile', requireCustomer, (req, res) => {
  const name = String(req.body?.name || req.customer.name).trim();
  const address = String(req.body?.address ?? req.customer.address).trim();
  if (!name || name.length < 2) {
    return res.status(400).json({ error: 'Name is required.' });
  }
  db.prepare('UPDATE customers SET name = ?, address = ? WHERE id = ?').run(
    name,
    address,
    req.customer.id
  );
  res.json({
    user: {
      id: req.customer.id,
      name,
      phone: req.customer.phone,
      address
    }
  });
});

// ---------- ADMIN AUTH ----------

app.post('/api/admin/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const admin = db.prepare('SELECT * FROM admins WHERE LOWER(email) = ?').get(email);
  if (!admin || !verifyPassword(password, admin.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const { token, expiresAt } = createSession(admin.id);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    expires: new Date(expiresAt)
  });

  res.json({
    token,
    admin: { id: admin.id, email: admin.email, name: admin.name }
  });
});

app.post('/api/admin/logout', (req, res) => {
  const token = extractToken(req);
  deleteSession(token);
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/admin/me', (req, res) => {
  const admin = getAdminFromRequest(req);
  if (!admin) return res.status(401).json({ error: 'Not authenticated' });
  res.json({ admin: { id: admin.id, email: admin.email, name: admin.name } });
});

app.post('/api/admin/password', requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.admin.id);
  if (!admin || !verifyPassword(String(currentPassword || ''), admin.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(
    hashPassword(String(newPassword)),
    req.admin.id
  );
  res.json({ ok: true });
});

// ---------- ADMIN DASHBOARD & CRUD ----------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const orderStats = db
    .prepare(
      `SELECT
        COUNT(*) AS totalOrders,
        SUM(CASE WHEN status IN ('pending', 'preparing', 'ready') THEN 1 ELSE 0 END) AS activeOrders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS totalRevenue
       FROM orders`
    )
    .get();

  const productStats = db
    .prepare(
      `SELECT
        COUNT(*) AS totalProducts,
        SUM(CASE WHEN is_available = 1 THEN 1 ELSE 0 END) AS availableProducts,
        SUM(CASE WHEN is_available = 0 THEN 1 ELSE 0 END) AS outOfStockProducts
       FROM products`
    )
    .get();

  const recentOrders = db
    .prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 5')
    .all()
    .map(hydrateOrder);

  res.json({
    stats: {
      totalOrders: Number(orderStats.totalOrders || 0),
      activeOrders: Number(orderStats.activeOrders || 0),
      totalRevenue: Number(orderStats.totalRevenue || 0),
      totalProducts: Number(productStats.totalProducts || 0),
      availableProducts: Number(productStats.availableProducts || 0),
      outOfStockProducts: Number(productStats.outOfStockProducts || 0)
    },
    recentOrders
  });
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No image file received.' });
    }
    res.json({ imageUrl: `/uploads/${req.file.filename}` });
  });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.sort_order ASC, p.id DESC`
    )
    .all();
  res.json({ products: rows.map(hydrateProduct) });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const {
    name,
    categoryId,
    description = '',
    price,
    comparePrice = null,
    imageUrl = '/images/pizza-tender-beef.jpg',
    variants = [],
    addons = [],
    badges = [],
    isAvailable = true,
    isFeatured = false,
    sortOrder = 0
  } = req.body || {};

  if (!String(name || '').trim()) {
    return res.status(400).json({ error: 'Product name is required.' });
  }
  const numericPrice = Number(price);
  if (!Number.isFinite(numericPrice) || numericPrice < 0) {
    return res.status(400).json({ error: 'Valid price is required.' });
  }

  let baseSlug = slugify(name);
  const existing = db.prepare('SELECT id FROM products WHERE slug = ?').get(baseSlug);
  if (existing) baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

  const info = db
    .prepare(
      `INSERT INTO products (
        category_id, name, slug, description, price, compare_price,
        image_url, variants_json, addons_json, badges_json,
        is_available, is_featured, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      categoryId ? Number(categoryId) : null,
      String(name).trim(),
      baseSlug,
      String(description).trim(),
      Math.round(numericPrice),
      comparePrice ? Math.round(Number(comparePrice)) : null,
      String(imageUrl || '/images/pizza-tender-beef.jpg').trim(),
      JSON.stringify(Array.isArray(variants) ? variants : []),
      JSON.stringify(Array.isArray(addons) ? addons : []),
      JSON.stringify(Array.isArray(badges) ? badges : []),
      isAvailable ? 1 : 0,
      isFeatured ? 1 : 0,
      Number(sortOrder) || 0
    );

  const created = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .get(info.lastInsertRowid);

  res.status(201).json({ product: hydrateProduct(created) });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Product not found.' });

  const {
    name = current.name,
    categoryId = current.category_id,
    description = current.description,
    price = current.price,
    comparePrice = current.compare_price,
    imageUrl = current.image_url,
    variants = parseJsonSafe(current.variants_json, []),
    addons = parseJsonSafe(current.addons_json, []),
    badges = parseJsonSafe(current.badges_json, []),
    isAvailable = Boolean(current.is_available),
    isFeatured = Boolean(current.is_featured),
    sortOrder = current.sort_order
  } = req.body || {};

  if (!String(name || '').trim()) {
    return res.status(400).json({ error: 'Product name is required.' });
  }
  const numericPrice = Number(price);
  if (!Number.isFinite(numericPrice) || numericPrice < 0) {
    return res.status(400).json({ error: 'Valid price is required.' });
  }

  db.prepare(
    `UPDATE products SET
      category_id = ?, name = ?, description = ?, price = ?, compare_price = ?,
      image_url = ?, variants_json = ?, addons_json = ?, badges_json = ?,
      is_available = ?, is_featured = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(
    categoryId ? Number(categoryId) : null,
    String(name).trim(),
    String(description).trim(),
    Math.round(numericPrice),
    comparePrice ? Math.round(Number(comparePrice)) : null,
    String(imageUrl).trim(),
    JSON.stringify(Array.isArray(variants) ? variants : []),
    JSON.stringify(Array.isArray(addons) ? addons : []),
    JSON.stringify(Array.isArray(badges) ? badges : []),
    isAvailable ? 1 : 0,
    isFeatured ? 1 : 0,
    Number(sortOrder) || 0,
    id
  );

  const updated = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .get(id);

  res.json({ product: hydrateProduct(updated) });
});

app.patch('/api/admin/products/:id/toggle', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Product not found.' });

  const field = req.body?.field === 'isFeatured' ? 'is_featured' : 'is_available';
  const nextVal = current[field] ? 0 : 1;

  db.prepare(`UPDATE products SET ${field} = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(
    nextVal,
    id
  );

  const updated = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .get(id);

  res.json({ product: hydrateProduct(updated) });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Product not found.' });
  res.json({ ok: true });
});

// Categories CRUD
app.get('/api/admin/categories', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.sort_order AS sortOrder,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS productCount
       FROM categories c ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all();
  res.json({ categories: rows });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const { name, description = '', sortOrder = 0 } = req.body || {};
  if (!String(name || '').trim()) {
    return res.status(400).json({ error: 'Category name is required.' });
  }
  let slug = slugify(name);
  if (db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug)) {
    slug = `${slug}-${Date.now().toString().slice(-3)}`;
  }
  const info = db
    .prepare('INSERT INTO categories (name, slug, description, sort_order) VALUES (?, ?, ?, ?)')
    .run(String(name).trim(), slug, String(description).trim(), Number(sortOrder) || 0);

  const created = db
    .prepare('SELECT id, name, slug, description, sort_order AS sortOrder FROM categories WHERE id = ?')
    .get(info.lastInsertRowid);
  res.status(201).json({ category: { ...created, productCount: 0 } });
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Category not found.' });

  const {
    name = current.name,
    description = current.description,
    sortOrder = current.sort_order
  } = req.body || {};

  if (!String(name || '').trim()) {
    return res.status(400).json({ error: 'Category name is required.' });
  }

  db.prepare('UPDATE categories SET name = ?, description = ?, sort_order = ? WHERE id = ?').run(
    String(name).trim(),
    String(description).trim(),
    Number(sortOrder) || 0,
    id
  );
  const updated = db
    .prepare('SELECT id, name, slug, description, sort_order AS sortOrder FROM categories WHERE id = ?')
    .get(id);
  res.json({ category: updated });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Category not found.' });
  res.json({ ok: true });
});

// Orders Management
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  res.json({ orders: rows.map(hydrateOrder) });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || '').trim();
  if (!['pending', 'preparing', 'ready', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  const info = db
    .prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(status, id);
  if (info.changes === 0) return res.status(404).json({ error: 'Order not found.' });

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  res.json({ order: hydrateOrder(updated) });
});

// Promos CRUD
app.get('/api/admin/promos', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      'SELECT id, code, discount_type AS discountType, discount_value AS discountValue, min_order AS minOrder, is_active AS isActive, description FROM promos ORDER BY id DESC'
    )
    .all();
  res.json({ promos: rows.map((r) => ({ ...r, isActive: Boolean(r.isActive) })) });
});

app.post('/api/admin/promos', requireAdmin, (req, res) => {
  const {
    code,
    discountType = 'percent',
    discountValue,
    minOrder = 0,
    isActive = true,
    description = ''
  } = req.body || {};

  const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!cleanCode) return res.status(400).json({ error: 'Promo code is required.' });
  if (!['percent', 'fixed'].includes(discountType)) {
    return res.status(400).json({ error: 'Invalid discount type.' });
  }
  const val = Math.max(1, Math.round(Number(discountValue) || 0));

  try {
    const info = db
      .prepare(
        'INSERT INTO promos (code, discount_type, discount_value, min_order, is_active, description) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        cleanCode,
        discountType,
        val,
        Math.max(0, Math.round(Number(minOrder) || 0)),
        isActive ? 1 : 0,
        String(description).trim()
      );
    const created = db
      .prepare(
        'SELECT id, code, discount_type AS discountType, discount_value AS discountValue, min_order AS minOrder, is_active AS isActive, description FROM promos WHERE id = ?'
      )
      .get(info.lastInsertRowid);
    res.status(201).json({ promo: { ...created, isActive: Boolean(created.isActive) } });
  } catch {
    res.status(400).json({ error: 'Promo code already exists.' });
  }
});

app.put('/api/admin/promos/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM promos WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Promo not found.' });

  const {
    isActive = Boolean(current.is_active),
    discountValue = current.discount_value,
    minOrder = current.min_order,
    description = current.description
  } = req.body || {};

  db.prepare(
    'UPDATE promos SET is_active = ?, discount_value = ?, min_order = ?, description = ? WHERE id = ?'
  ).run(
    isActive ? 1 : 0,
    Math.max(1, Math.round(Number(discountValue))),
    Math.max(0, Math.round(Number(minOrder))),
    String(description).trim(),
    id
  );
  const updated = db
    .prepare(
      'SELECT id, code, discount_type AS discountType, discount_value AS discountValue, min_order AS minOrder, is_active AS isActive, description FROM promos WHERE id = ?'
    )
    .get(id);
  res.json({ promo: { ...updated, isActive: Boolean(updated.isActive) } });
});

app.delete('/api/admin/promos/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM promos WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Promo not found.' });
  res.json({ ok: true });
});

// Store Settings
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json({ settings: getSettingsMap() });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const allowedKeys = [
    'storeName',
    'branchName',
    'tagline',
    'announcement',
    'address',
    'phone',
    'secondaryPhone',
    'hoursSatThu',
    'hoursFri',
    'mapUrl',
    'deliveryFee',
    'freeDeliveryMin',
    'isOpenOverride'
  ];
  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  for (const key of allowedKeys) {
    if (req.body && key in req.body) {
      upsert.run(key, String(req.body[key] ?? ''));
    }
  }
  res.json({ settings: getSettingsMap() });
});

// Serve built frontend in production
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { dotfiles: 'allow' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      return next();
    }
    res.sendFile('index.html', { root: distDir, dotfiles: 'allow' });
  });
}

const PORT = Number(process.env.PORT || 3001);
app.listen(PORT, () => {
  console.log(`PizzaBurg server running at http://localhost:${PORT}`);
});
