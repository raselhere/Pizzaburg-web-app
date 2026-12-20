import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'pizzaburg.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,
    compare_price INTEGER,
    image_url TEXT NOT NULL DEFAULT '/images/pizza-tender-beef.jpg',
    variants_json TEXT NOT NULL DEFAULT '[]',
    addons_json TEXT NOT NULL DEFAULT '[]',
    badges_json TEXT NOT NULL DEFAULT '[]',
    is_available INTEGER NOT NULL DEFAULT 1,
    is_featured INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS promos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    discount_type TEXT NOT NULL CHECK(discount_type IN ('percent', 'fixed')),
    discount_value INTEGER NOT NULL,
    min_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    description TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_address TEXT DEFAULT '',
    order_type TEXT NOT NULL CHECK(order_type IN ('delivery', 'pickup', 'dine-in')),
    payment_method TEXT NOT NULL,
    notes TEXT DEFAULT '',
    items_json TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL DEFAULT 0,
    delivery_fee INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    promo_code TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'preparing', 'ready', 'completed', 'cancelled')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    address TEXT DEFAULT '',
    password_hash TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customer_sessions (
    token TEXT PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
`);

// Safely add customer_id column to orders if upgrading existing DB
const orderCols = db.prepare('PRAGMA table_info(orders)').all();
if (!orderCols.some((c) => c.name === 'customer_id')) {
  db.exec('ALTER TABLE orders ADD COLUMN customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL');
}

function hashDefaultPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function seedIfEmpty() {
  const defaultSettings = {
    storeName: 'PizzaBurg',
    branchName: 'Mirpur-2 Branch',
    tagline: 'Molten Cheese Burgers, Loaded Fusion Pizzas & Signature Platters',
    announcement: '🔥 Free Delivery on orders over ৳800 in Mirpur! Use code BURGLOVE10 for 10% OFF.',
    address: 'House 12/1, Block A, Avenue 1, Section 2, Mirpur, Dhaka 1216',
    phone: '01404-461200',
    secondaryPhone: '01908-327868',
    hoursSatThu: '11:00 AM – 11:00 PM',
    hoursFri: '2:00 PM – 11:00 PM',
    mapUrl: 'https://maps.app.goo.gl/K9o8LVm4Egn6fqmF8',
    coordinates: '23.8034453, 90.3548157',
    deliveryFee: '50',
    freeDeliveryMin: '800',
    isOpenOverride: 'auto',
    currency: '৳'
  };

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  const adminCount = db.prepare('SELECT COUNT(*) AS count FROM admins').get().count;
  if (adminCount === 0) {
    db.prepare('INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)').run(
      'admin@pizzaburg.bd',
      'PizzaBurg Manager',
      hashDefaultPassword('pizzaburg123')
    );
  }

  const catCount = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  if (catCount > 0) return;

  const categoriesData = [
    { name: 'Pizzas', slug: 'pizzas', description: 'Loaded fusion crusts with signature Dhaka & classic toppings', sort_order: 1 },
    { name: 'Burgers', slug: 'burgers', description: 'Molten cheese volcano & spicy Naga patties', sort_order: 2 },
    { name: 'Set Menus & Platters', slug: 'platters', description: 'Complete rice, chaap & kebab meals', sort_order: 3 },
    { name: 'Combos', slug: 'combos', description: 'Value sharing feasts for duos and squads', sort_order: 4 },
    { name: 'Sides & Wings', slug: 'sides', description: 'Crispy wings, lollipops & loaded fries', sort_order: 5 },
    { name: 'Drinks & Shakes', slug: 'drinks', description: 'Thick shakes, cold coffee & refreshing coolers', sort_order: 6 }
  ];

  const insertCat = db.prepare(
    'INSERT INTO categories (name, slug, description, sort_order) VALUES (?, ?, ?, ?)'
  );
  const catIdBySlug = {};
  for (const c of categoriesData) {
    const info = insertCat.run(c.name, c.slug, c.description, c.sort_order);
    catIdBySlug[c.slug] = Number(info.lastInsertRowid);
  }

  const pizzaAddons = [
    { name: 'Extra Mozzarella Burst', price: 80 },
    { name: 'Smoky Beef Sausage Topping', price: 70 },
    { name: 'Signature Garlic Mayo Dip', price: 30 },
    { name: 'Fiery Naga Chili Dip', price: 30 }
  ];

  const burgerAddons = [
    { name: 'Extra Molten Cheddar Shot', price: 50 },
    { name: 'Crispy Beef Bacon Strips', price: 70 },
    { name: '25% Naga Blaze Sauce', price: 25 },
    { name: 'Regular French Fries', price: 90 }
  ];

  const productsData = [
    {
      category: 'pizzas',
      name: 'Tender Beef Pizza',
      slug: 'tender-beef-pizza',
      description: 'PizzaBurg classic loaded with spiced mashed tender beef, savory beef pepperoni, caramelized onions, and stretchy golden mozzarella.',
      price: 345,
      compare_price: 390,
      image_url: '/images/pizza-tender-beef.jpg',
      variants: [
        { name: '8" Regular (4 Slices)', price: 345 },
        { name: '10" Medium (6 Slices)', price: 545 },
        { name: '12" Large (8 Slices)', price: 745 }
      ],
      addons: pizzaAddons,
      badges: ['Bestseller', 'Halal'],
      is_featured: 1,
      sort_order: 1
    },
    {
      category: 'pizzas',
      name: 'Sausage Carnival Pizza',
      slug: 'sausage-carnival-pizza',
      description: 'Packed edge-to-edge with smoky sliced chicken sausages, earthy sautéed mushrooms, sweet bell peppers, and rich cheddar-mozzarella blend.',
      price: 355,
      compare_price: null,
      image_url: '/images/pizza-sausage-carnival.jpg',
      variants: [
        { name: '8" Regular (4 Slices)', price: 355 },
        { name: '10" Medium (6 Slices)', price: 555 },
        { name: '12" Large (8 Slices)', price: 765 }
      ],
      addons: pizzaAddons,
      badges: ['Fan Favorite', 'Halal'],
      is_featured: 1,
      sort_order: 2
    },
    {
      category: 'pizzas',
      name: 'Meaty Onion Pizza',
      slug: 'meaty-onion-pizza',
      description: 'A Mirpur crowd-pleaser loaded with seasoned meat chunks, diced red onions, oregano, and our signature tangy tomato-herb base.',
      price: 325,
      compare_price: null,
      image_url: '/images/pizza-tender-beef.jpg',
      variants: [
        { name: '8" Regular (4 Slices)', price: 325 },
        { name: '10" Medium (6 Slices)', price: 515 },
        { name: '12" Large (8 Slices)', price: 715 }
      ],
      addons: pizzaAddons,
      badges: ['Value Pick'],
      is_featured: 0,
      sort_order: 3
    },
    {
      category: 'pizzas',
      name: 'Mostakimer Chaap Pizza',
      slug: 'mostakimer-chaap-pizza',
      description: 'Dhaka street-legend fusion! Charcoal-spiced beef chaap strips layered over bubbling cheese, green chili crunch, and secret masala drizzle.',
      price: 459,
      compare_price: 499,
      image_url: '/images/pizza-sausage-carnival.jpg',
      variants: [
        { name: '8" Regular (4 Slices)', price: 459 },
        { name: '10" Medium (6 Slices)', price: 679 },
        { name: '12" Large (8 Slices)', price: 899 }
      ],
      addons: pizzaAddons,
      badges: ['New', 'Spicy'],
      is_featured: 1,
      sort_order: 4
    },
    {
      category: 'pizzas',
      name: 'Kebab Cocktail Pizza',
      slug: 'kebab-cocktail-pizza',
      description: 'Five styles of spiced chicken & kebab cubes fused with smoky BBQ glaze, fresh jalapeños, and melted mozzarella.',
      price: 365,
      compare_price: null,
      image_url: '/images/pizza-tender-beef.jpg',
      variants: [
        { name: '8" Regular (4 Slices)', price: 365 },
        { name: '10" Medium (6 Slices)', price: 575 },
        { name: '12" Large (8 Slices)', price: 785 }
      ],
      addons: pizzaAddons,
      badges: ['Chef Special'],
      is_featured: 0,
      sort_order: 5
    },
    {
      category: 'burgers',
      name: 'Beef Cheese Volcano',
      slug: 'beef-cheese-volcano',
      description: 'Our iconic thick seared beef patty crowned with an overflowing eruption of hot molten cheddar cheese sauce inside a toasted brioche bun.',
      price: 399,
      compare_price: 440,
      image_url: '/images/burger-cheese-volcano.jpg',
      variants: [
        { name: 'Single Volcano Patty', price: 399 },
        { name: 'Double Volcano Patty', price: 549 }
      ],
      addons: burgerAddons,
      badges: ['Bestseller', 'Cheese Pull'],
      is_featured: 1,
      sort_order: 6
    },
    {
      category: 'burgers',
      name: 'Chicken Cheese Volcano',
      slug: 'chicken-cheese-volcano',
      description: 'Crispy-juicy spiced chicken fillet drenched in warm golden cheddar volcano sauce, pickles, and signature burger mayo.',
      price: 359,
      compare_price: null,
      image_url: '/images/burger-cheese-volcano.jpg',
      variants: [
        { name: 'Single Volcano Fillet', price: 359 },
        { name: 'Double Volcano Fillet', price: 489 }
      ],
      addons: burgerAddons,
      badges: ['Bestseller'],
      is_featured: 0,
      sort_order: 7
    },
    {
      category: 'burgers',
      name: 'Chicken Tongue Slayer',
      slug: 'chicken-tongue-slayer',
      description: 'Built for spice lovers! Loaded crispy chicken patty glazed with our signature 25% fiery Naga chili sauce, melted cheese, and crisp lettuce.',
      price: 229,
      compare_price: null,
      image_url: '/images/burger-tongue-slayer.jpg',
      variants: [
        { name: 'Regular Heat (25% Naga)', price: 229 },
        { name: 'Beef Tongue Slayer', price: 269 }
      ],
      addons: burgerAddons,
      badges: ['Spicy', 'Fan Favorite'],
      is_featured: 1,
      sort_order: 8
    },
    {
      category: 'burgers',
      name: 'Juicy Bomb Burger',
      slug: 'juicy-bomb-burger',
      description: 'Cheese-stuffed juicy meat patty grilled to perfection, layered with smoky BBQ glaze, caramelized onions, and house sauce.',
      price: 209,
      compare_price: null,
      image_url: '/images/burger-tongue-slayer.jpg',
      variants: [
        { name: 'Chicken Juicy Bomb', price: 209 },
        { name: 'Beef Juicy Bomb', price: 249 }
      ],
      addons: burgerAddons,
      badges: ['Value Pick'],
      is_featured: 0,
      sort_order: 9
    },
    {
      category: 'platters',
      name: 'Set Menu 1 (1:1)',
      slug: 'set-menu-1',
      description: 'Mild spicy aromatic fried rice served with red chili chicken, smoky chicken sheek kebab, sausage vegetable curry, and fresh house salad.',
      price: 229,
      compare_price: null,
      image_url: '/images/platter-set-menu.jpg',
      variants: [
        { name: 'Standard 1:1 Meal', price: 229 },
        { name: 'With Soft Drink (250ml)', price: 265 }
      ],
      addons: [
        { name: 'Extra Chicken Sheek Kebab', price: 85 },
        { name: 'Extra Garlic Mayo', price: 30 }
      ],
      badges: ['Value Pick'],
      is_featured: 0,
      sort_order: 10
    },
    {
      category: 'platters',
      name: 'Premium Chaap Platter',
      slug: 'premium-chaap-platter',
      description: 'Generous platter featuring saucy tender chicken chaap, golden fried rice, sautéed Chinese vegetables, two grilled sausages, and chili sauce.',
      price: 419,
      compare_price: 460,
      image_url: '/images/platter-set-menu.jpg',
      variants: [
        { name: 'Chicken Chaap Platter', price: 419 },
        { name: 'Beef Chaap Upgrade', price: 489 }
      ],
      addons: [
        { name: 'Fried Egg Topper', price: 35 },
        { name: '2 pcs Chicken Wings', price: 110 }
      ],
      badges: ['Chef Special'],
      is_featured: 1,
      sort_order: 11
    },
    {
      category: 'combos',
      name: 'PizzaBurg Duo Combo (1:2)',
      slug: 'duo-combo-1-2',
      description: 'Perfect for two! Includes an 8" Pizza of choice, sautéed herb mushrooms, smoky BBQ sausages, and 4 pcs crispy chicken lollipops.',
      price: 655,
      compare_price: 740,
      image_url: '/images/combo-feast.jpg',
      variants: [
        { name: 'With Meaty Onion Pizza', price: 655 },
        { name: 'With Tender Beef Pizza', price: 695 }
      ],
      addons: [
        { name: '2x Mint Lime Coolers', price: 160 },
        { name: 'Extra Cheesy Fries', price: 140 }
      ],
      badges: ['Best Value'],
      is_featured: 1,
      sort_order: 12
    },
    {
      category: 'combos',
      name: 'Mirpur Squad Feast (1:4)',
      slug: 'squad-feast-1-4',
      description: 'Built for the whole table: a 10" Meaty Onion or Sausage Carnival Pizza, 2 portions of fried rice, chicken chili onion, and 8 pcs Cuban wings.',
      price: 1399,
      compare_price: 1580,
      image_url: '/images/combo-feast.jpg',
      variants: [
        { name: 'Classic Squad (1:4)', price: 1399 },
        { name: 'Upgrade to Tender Beef 10"', price: 1499 }
      ],
      addons: [
        { name: '1.25L Cold Drink', price: 110 }
      ],
      badges: ['Group Feast'],
      is_featured: 0,
      sort_order: 13
    },
    {
      category: 'sides',
      name: 'Cuban Glazed Chicken Wings',
      slug: 'cuban-glazed-wings',
      description: 'Crispy fried chicken wings tossed in our sweet-smoky Cuban BBQ or fiery Naga glaze, garnished with toasted sesame.',
      price: 210,
      compare_price: null,
      image_url: '/images/sides-wings.jpg',
      variants: [
        { name: '6 pcs (BBQ Glaze)', price: 210 },
        { name: '6 pcs (Fiery Naga)', price: 225 },
        { name: '12 pcs Party Pack', price: 399 }
      ],
      addons: [
        { name: 'Ranch / Garlic Dip', price: 30 }
      ],
      badges: ['Crispy'],
      is_featured: 0,
      sort_order: 14
    },
    {
      category: 'sides',
      name: 'Crispy Chicken Lollipops & Fries',
      slug: 'chicken-lollipops-fries',
      description: 'Golden drumette chicken lollipops marinated in house spices, served piping hot alongside salted crinkle fries.',
      price: 245,
      compare_price: null,
      image_url: '/images/combo-feast.jpg',
      variants: [
        { name: '4 pcs + Fries', price: 245 },
        { name: '6 pcs + Cheesy Fries', price: 335 }
      ],
      addons: [],
      badges: ['Halal'],
      is_featured: 0,
      sort_order: 15
    },
    {
      category: 'drinks',
      name: 'Chocolate Oreo Krusher',
      slug: 'chocolate-oreo-krusher',
      description: 'Thick, velvety Belgian chocolate & crushed Oreo cookie shake topped with whipped cream and chocolate drizzle.',
      price: 175,
      compare_price: null,
      image_url: '/images/drink-oreo.svg',
      variants: [
        { name: 'Regular (350ml)', price: 175 },
        { name: 'Large (500ml)', price: 235 }
      ],
      addons: [],
      badges: ['Sweet Treat'],
      is_featured: 0,
      sort_order: 16
    },
    {
      category: 'drinks',
      name: 'Mint Lime Cooler',
      slug: 'mint-lime-cooler',
      description: 'Zesty crushed garden mint, fresh Bangladeshi kagzi lime, chilled soda, and a hint of black salt to cut through rich cheese.',
      price: 120,
      compare_price: null,
      image_url: '/images/drink-mint.svg',
      variants: [
        { name: 'Regular Glass', price: 120 },
        { name: 'Pitcher (For 4)', price: 390 }
      ],
      addons: [],
      badges: ['Refreshing'],
      is_featured: 0,
      sort_order: 17
    }
  ];

  const insertProd = db.prepare(`
    INSERT INTO products (
      category_id, name, slug, description, price, compare_price,
      image_url, variants_json, addons_json, badges_json,
      is_available, is_featured, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  for (const p of productsData) {
    insertProd.run(
      catIdBySlug[p.category],
      p.name,
      p.slug,
      p.description,
      p.price,
      p.compare_price,
      p.image_url,
      JSON.stringify(p.variants),
      JSON.stringify(p.addons),
      JSON.stringify(p.badges),
      p.is_featured,
      p.sort_order
    );
  }

  const insertPromo = db.prepare(
    'INSERT INTO promos (code, discount_type, discount_value, min_order, is_active, description) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertPromo.run('BURGLOVE10', 'percent', 10, 500, 1, '10% off orders of ৳500 or more');
  insertPromo.run('MIRPUR50', 'fixed', 50, 400, 1, '৳50 flat off on orders of ৳400+');

  // Seed one sample order for admin demo visibility
  db.prepare(`
    INSERT INTO orders (
      order_code, customer_name, customer_phone, customer_address,
      order_type, payment_method, notes, items_json,
      subtotal, discount, delivery_fee, total, promo_code, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'PB-1001',
    'Tanvir Ahmed',
    '01711-000000',
    'Road 4, Block B, Section 2, Mirpur, Dhaka',
    'delivery',
    'Cash on Delivery',
    'Extra tissue & chili flakes please',
    JSON.stringify([
      {
        productId: 1,
        name: 'Tender Beef Pizza',
        variant: '10" Medium (6 Slices)',
        addons: [{ name: 'Extra Mozzarella Burst', price: 80 }],
        unitPrice: 625,
        quantity: 1,
        lineTotal: 625
      },
      {
        productId: 6,
        name: 'Beef Cheese Volcano',
        variant: 'Single Volcano Patty',
        addons: [],
        unitPrice: 399,
        quantity: 1,
        lineTotal: 399
      }
    ]),
    1024,
    102,
    0,
    922,
    'BURGLOVE10',
    'preparing'
  );
}

seedIfEmpty();

export default db;
