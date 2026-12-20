import React, { useMemo, useState } from 'react';
import {
  Search,
  Flame,
  Sparkles,
  Plus,
  MapPin,
  Clock,
  Phone,
  ExternalLink,
  ShoppingBag,
  SlidersHorizontal
} from 'lucide-react';
import Navbar from './Navbar';
import HeroSection from './HeroSection';
import ProductModal from './ProductModal';
import CartDrawer from './CartDrawer';
import OrderTrackerModal from './OrderTrackerModal';
import AuthModal from './AuthModal';
import CustomerAccountModal from './CustomerAccountModal';
import { formatPrice } from '../utils/format';

export default function Storefront({
  storeData,
  loading,
  cart,
  customer,
  admin,
  onAddToCart,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onAuthSuccess,
  onCustomerUpdated,
  onCustomerLogout,
  onGoAdmin
}) {
  const { settings = {}, categories = [], products = [], promos = [] } = storeData || {};

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState('all'); // all | spicy | featured | budget
  const [sortBy, setSortBy] = useState('default'); // default | price_asc | price_desc
  const [activeProduct, setActiveProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [trackedCode, setTrackedCode] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  function showToast(msg) {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 2400);
  }

  function handleQuickAdd(e, product) {
    e.stopPropagation();
    if (!product.isAvailable) return;
    const defaultVariant = product.variants?.[0] || null;
    const unitPrice = defaultVariant ? Number(defaultVariant.price) : Number(product.price);
    onAddToCart({
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      variant: defaultVariant?.name || null,
      addons: [],
      unitPrice,
      quantity: 1
    });
    showToast(`Added ${product.name} to cart`);
  }

  function handleModalAdd(item) {
    onAddToCart(item);
    showToast(`Added ${item.name} to cart`);
  }

  const featuredProducts = useMemo(
    () => products.filter((p) => p.isFeatured && p.isAvailable).slice(0, 4),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (selectedCategory !== 'all' && String(p.categoryId) !== String(selectedCategory)) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.description} ${p.categoryName} ${(p.badges || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (quickFilter === 'spicy') {
        const isSpicy =
          (p.badges || []).some((b) => b.toLowerCase().includes('spicy')) ||
          /naga|slayer|chili|spicy|masala/i.test(`${p.name} ${p.description}`);
        if (!isSpicy) return false;
      } else if (quickFilter === 'featured') {
        if (!p.isFeatured && !(p.badges || []).some((b) => /bestseller|favorite/i.test(b))) {
          return false;
        }
      } else if (quickFilter === 'budget') {
        if (Number(p.price) > 300) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    }
    return list;
  }, [products, selectedCategory, searchQuery, quickFilter, sortBy]);

  return (
    <div className="min-h-screen bg-[#FFFBF5] text-[#171211]">
      <Navbar
        settings={settings}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        customer={customer}
        onOpenCart={() => setCartOpen(true)}
        onOpenTracker={() => {
          setTrackedCode('');
          setTrackerOpen(true);
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenAccount={() => setAccountModalOpen(true)}
      />

      <HeroSection
        settings={settings}
        onTrackClick={() => {
          setTrackedCode('');
          setTrackerOpen(true);
        }}
      />

      {/* Signature Hits */}
      {featuredProducts.length > 0 && (
        <section id="featured" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#D92323]">
                <Sparkles className="h-3.5 w-3.5" />
                Most Ordered in Mirpur
              </span>
              <h2 className="mt-1 font-display text-2xl font-black tracking-tight sm:text-3xl">
                Signature House Hits
              </h2>
            </div>
            <a
              href="#menu"
              className="text-sm font-bold text-[#D92323] hover:underline"
            >
              See Full Menu →
            </a>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <div
                key={product.id}
                onClick={() => setActiveProduct(product)}
                className="group cursor-pointer overflow-hidden rounded-3xl border border-[#EAE0D5] bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-stone-900">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {(product.badges || []).slice(0, 2).map((badge) => (
                      <span
                        key={badge}
                        className="rounded-full bg-[#171211]/85 px-2.5 py-1 text-[11px] font-bold text-amber-300 backdrop-blur-sm"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-display text-lg font-extrabold text-[#171211] group-hover:text-[#D92323]">
                    {product.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6B5B53]">
                    {product.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <span className="font-display text-lg font-black text-[#D92323]">
                        {formatPrice(product.price)}
                      </span>
                      {product.comparePrice && product.comparePrice > product.price && (
                        <span className="ml-1.5 text-xs text-stone-400 line-through">
                          {formatPrice(product.comparePrice)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleQuickAdd(e, product)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#171211] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#D92323]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Full Interactive Menu */}
      <section id="menu" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display text-3xl font-black tracking-tight text-[#171211]">
              Explore Our Menu
            </h2>
            <p className="mt-1 text-sm text-[#6B5B53]">
              Tap any dish to choose size, cheese shots, or dips.
            </p>
          </div>

          {/* Search & Sort */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pizza, volcano, naga..."
                className="w-full rounded-2xl border border-[#E2D5C7] bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#D92323]"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E2D5C7] bg-white px-3 py-2">
              <SlidersHorizontal className="h-4 w-4 text-[#6B5B53]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent text-xs font-bold text-[#3C2F2A] outline-none sm:text-sm"
                aria-label="Sort menu items"
              >
                <option value="default">Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
              selectedCategory === 'all'
                ? 'bg-[#D92323] text-white shadow-md shadow-red-600/20'
                : 'border border-[#E5D8CA] bg-white text-[#433630] hover:border-[#D92323]'
            }`}
          >
            All Items ({products.length})
          </button>
          {categories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            const active = String(selectedCategory) === String(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(String(cat.id))}
                className={`shrink-0 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-[#D92323] text-white shadow-md shadow-red-600/20'
                    : 'border border-[#E5D8CA] bg-white text-[#433630] hover:border-[#D92323]'
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Quick Mood Filters */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'Everything' },
            { id: 'featured', label: '★ Bestsellers' },
            { id: 'spicy', label: '🔥 Spicy & Naga' },
            { id: 'budget', label: '৳300 & Under' }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setQuickFilter(f.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                quickFilter === f.id
                  ? 'bg-[#171211] text-amber-300'
                  : 'bg-[#F3EAE0] text-[#5C4E47] hover:bg-[#E7DBCE]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-3xl border border-[#EAE0D5] bg-white/70"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#DFD2C4] bg-white py-16 text-center">
            <p className="font-display text-lg font-bold text-[#171211]">
              No matching menu items found
            </p>
            <p className="mt-1 text-sm text-[#6B5B53]">
              Try clearing your search or switching category filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setQuickFilter('all');
              }}
              className="mt-4 rounded-xl bg-[#D92323] px-4 py-2 text-xs font-bold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                onClick={() => setActiveProduct(product)}
                className={`group flex cursor-pointer flex-col overflow-hidden rounded-3xl border bg-white transition-all hover:shadow-xl ${
                  product.isAvailable
                    ? 'border-[#EAE0D5] hover:-translate-y-0.5'
                    : 'border-stone-200 opacity-75'
                }`}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-stone-900">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                      !product.isAvailable ? 'grayscale' : ''
                    }`}
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {(product.badges || []).map((badge) => (
                      <span
                        key={badge}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm ${
                          badge.toLowerCase().includes('spicy')
                            ? 'bg-[#D92323] text-white'
                            : 'bg-white/95 text-[#171211]'
                        }`}
                      >
                        {badge.toLowerCase().includes('spicy') && <Flame className="h-3 w-3" />}
                        {badge}
                      </span>
                    ))}
                  </div>
                  {!product.isAvailable && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <span className="rounded-xl bg-black/85 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
                        Out of Stock
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-extrabold text-[#171211] group-hover:text-[#D92323]">
                        {product.name}
                      </h3>
                      <span className="shrink-0 rounded-lg bg-[#FFF5EA] px-2 py-0.5 text-[11px] font-bold text-[#8A5A2B]">
                        {product.categoryName || 'Special'}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#6B5B53]">
                      {product.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#F2E9DF] pt-3.5">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-xl font-black text-[#D92323]">
                          {formatPrice(product.price)}
                        </span>
                        {product.comparePrice && product.comparePrice > product.price && (
                          <span className="text-xs text-stone-400 line-through">
                            {formatPrice(product.comparePrice)}
                          </span>
                        )}
                      </div>
                      {product.variants?.length > 1 && (
                        <p className="text-[11px] font-medium text-[#7A6960]">
                          {product.variants.length} sizes/options
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!product.isAvailable}
                      onClick={(e) => handleQuickAdd(e, product)}
                      className="inline-flex items-center gap-1.5 rounded-2xl bg-[#171211] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#D92323] disabled:cursor-not-allowed disabled:bg-stone-300"
                    >
                      <Plus className="h-4 w-4" />
                      {product.isAvailable ? 'Add' : 'Sold Out'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Location, Hours & Visit Section */}
      <section id="location" className="border-t border-[#E8DDD1] bg-[#171211] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <span className="inline-block rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-300">
              Dine-In • Takeaway • Home Delivery
            </span>
            <h2 className="font-display text-3xl font-black">
              Visit {settings.storeName || 'PizzaBurg'} — {settings.branchName || 'Mirpur-2'}
            </h2>
            <p className="text-sm leading-relaxed text-stone-300">
              Craving cheesy crust or a late-evening Naga burger in Mirpur? Drop by our Avenue 1
              restaurant or place an order directly here with zero middleman markup.
            </p>

            <div className="space-y-3 pt-2 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#F87171]" />
                <div>
                  <p className="font-bold text-white">Branch Address</p>
                  <p className="text-stone-300">{settings.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <p className="font-bold text-white">Opening Hours</p>
                  <p className="text-stone-300">
                    Saturday – Thursday: {settings.hoursSatThu || '11:00 AM – 11:00 PM'}
                  </p>
                  <p className="text-stone-300">
                    Friday: {settings.hoursFri || '2:00 PM – 11:00 PM'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-bold text-white">Order Hotline</p>
                  <p className="text-stone-300">
                    <a href={`tel:${settings.phone}`} className="hover:text-amber-300">
                      {settings.phone}
                    </a>
                    {settings.secondaryPhone && (
                      <>
                        {' / '}
                        <a href={`tel:${settings.secondaryPhone}`} className="hover:text-amber-300">
                          {settings.secondaryPhone}
                        </a>
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Embedded Map + Google Maps Launch */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#241B19]">
              <iframe
                title="PizzaBurg Mirpur-2 Map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=90.3490%2C23.7995%2C90.3605%2C23.8075&layer=mapnik&marker=23.8034453%2C90.3548157"
                className="h-72 w-full border-0"
                loading="lazy"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1E1614] px-5 py-3.5 text-xs">
                <span className="text-stone-300">
                  GPS: 23.8034° N, 90.3548° E • Section 2, Mirpur, Dhaka
                </span>
                <a
                  href={settings.mapUrl || 'https://maps.app.goo.gl/K9o8LVm4Egn6fqmF8'}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D92323] px-3.5 py-2 font-bold text-white hover:bg-[#B81C1C]"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-5 text-center text-xs text-stone-400">
          © {new Date().getFullYear()} {settings.storeName || 'PizzaBurg'} ({settings.branchName || 'Mirpur-2'}). All rights reserved.
        </div>
      </section>

      {/* Mobile Floating Cart Pill */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed bottom-4 left-4 right-4 z-30 md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#D92323] px-5 py-3.5 text-sm font-extrabold text-white shadow-2xl shadow-red-900/40"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              {cartCount} {cartCount === 1 ? 'Item' : 'Items'} in Cart
            </span>
            <span>View Cart • {formatPrice(cartSubtotal)}</span>
          </button>
        </div>
      )}

      {/* Toast feedback */}
      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#171211] px-4 py-2 text-xs font-bold text-amber-300 shadow-xl md:bottom-6">
          {toastMsg}
        </div>
      )}

      <ProductModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleModalAdd}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        settings={settings}
        promos={promos}
        customer={customer}
        onOpenAuth={() => setAuthModalOpen(true)}
        onUpdateQty={onUpdateCartQty}
        onRemoveItem={onRemoveCartItem}
        onClearCart={onClearCart}
        onOrderPlaced={(code) => {
          setTrackedCode(code);
          setTrackerOpen(true);
        }}
      />

      <OrderTrackerModal
        isOpen={trackerOpen}
        initialCode={trackedCode}
        onClose={() => setTrackerOpen(false)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(res) => {
          onAuthSuccess(res);
          if (res.role === 'customer') {
            showToast(`Welcome, ${res.user.name}!`);
          }
        }}
      />

      <CustomerAccountModal
        isOpen={accountModalOpen}
        customer={customer}
        onClose={() => setAccountModalOpen(false)}
        onProfileUpdated={(updatedUser) => {
          onCustomerUpdated(updatedUser);
          showToast('Profile updated');
        }}
        onLogout={() => {
          setAccountModalOpen(false);
          onCustomerLogout();
          showToast('Logged out');
        }}
        onTrackOrder={(code) => {
          setTrackedCode(code);
          setTrackerOpen(true);
        }}
      />
    </div>
  );
}
