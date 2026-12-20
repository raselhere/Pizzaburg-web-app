import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Pizza,
  FolderKanban,
  ClipboardList,
  TicketPercent,
  Settings,
  ExternalLink,
  LogOut,
  Plus,
  Search,
  Star,
  Pencil,
  Trash2,
  Flame,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { api } from '../../api';
import { formatPrice, formatDateTime } from '../../utils/format';
import ProductFormModal from './ProductFormModal';

const ORDER_STATUSES = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-900',
  preparing: 'bg-blue-100 text-blue-800',
  ready: 'bg-purple-100 text-purple-800',
  completed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-700'
};

export default function AdminPanel({ admin, onLogout, onBackToStore, onStoreMutated }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [promos, setPromos] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Filters & Modals
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('all');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Category Form
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingCatName, setEditingCatName] = useState('');

  // Promo Form
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState('percent');
  const [promoValue, setPromoValue] = useState('10');
  const [promoMin, setPromoMin] = useState('400');
  const [promoDesc, setPromoDesc] = useState('');

  // Password Change
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? '' : p)), 2600);
  }

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, pr, ca, or, pm, st] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminProducts(),
        api.getAdminCategories(),
        api.getAdminOrders(),
        api.getAdminPromos(),
        api.getAdminSettings()
      ]);
      setOverview(ov);
      setProducts(pr.products || []);
      setCategories(ca.categories || []);
      setOrders(or.orders || []);
      setPromos(pm.promos || []);
      setSettings(st.settings || {});
    } catch (err) {
      if (err.status === 401) {
        onLogout();
      } else {
        notify(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleToggleProduct(prod, field) {
    try {
      const res = await api.toggleProduct(prod.id, field);
      setProducts((prev) => prev.map((p) => (p.id === prod.id ? res.product : p)));
      onStoreMutated();
      notify(
        field === 'isAvailable'
          ? `${prod.name} marked ${res.product.isAvailable ? 'In Stock' : 'Out of Stock'}`
          : `${prod.name} ${res.product.isFeatured ? 'featured' : 'unfeatured'}`
      );
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleDeleteProduct(prod) {
    if (!window.confirm(`Delete "${prod.name}" from the menu?`)) return;
    try {
      await api.deleteProduct(prod.id);
      setProducts((prev) => prev.filter((p) => p.id !== prod.id));
      onStoreMutated();
      notify(`Deleted ${prod.name}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleOrderStatus(orderId, status) {
    try {
      const res = await api.updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      const ov = await api.getAdminOverview();
      setOverview(ov);
      notify(`Order ${res.order.orderCode} → ${status}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const res = await api.createCategory({
        name: newCatName.trim(),
        description: newCatDesc.trim(),
        sortOrder: categories.length + 1
      });
      setCategories((prev) => [...prev, res.category]);
      setNewCatName('');
      setNewCatDesc('');
      onStoreMutated();
      notify(`Added category "${res.category.name}"`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleSaveCategoryRename(id) {
    if (!editingCatName.trim()) return;
    try {
      const res = await api.updateCategory(id, { name: editingCatName.trim() });
      setCategories((prev) =>
        prev.map((c) => (c.id === id ? { ...c, name: res.category.name } : c))
      );
      setEditingCatId(null);
      onStoreMutated();
      notify('Category updated');
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleDeleteCategory(cat) {
    if (!window.confirm(`Delete category "${cat.name}"? Products will remain uncategorized.`)) return;
    try {
      await api.deleteCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      onStoreMutated();
      notify(`Deleted category "${cat.name}"`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleCreatePromo(e) {
    e.preventDefault();
    try {
      const res = await api.createPromo({
        code: promoCode,
        discountType: promoType,
        discountValue: Number(promoValue),
        minOrder: Number(promoMin),
        isActive: true,
        description: promoDesc
      });
      setPromos((prev) => [res.promo, ...prev]);
      setPromoCode('');
      setPromoDesc('');
      onStoreMutated();
      notify(`Created promo ${res.promo.code}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleTogglePromo(promo) {
    try {
      const res = await api.updatePromo(promo.id, { isActive: !promo.isActive });
      setPromos((prev) => prev.map((p) => (p.id === promo.id ? res.promo : p)));
      onStoreMutated();
      notify(`${promo.code} ${res.promo.isActive ? 'activated' : 'paused'}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleDeletePromo(promo) {
    try {
      await api.deletePromo(promo.id);
      setPromos((prev) => prev.filter((p) => p.id !== promo.id));
      onStoreMutated();
      notify(`Deleted promo ${promo.code}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    try {
      const res = await api.updateAdminSettings(settings);
      setSettings(res.settings);
      onStoreMutated();
      notify('Store settings saved!');
    } catch (err) {
      notify(err.message);
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    try {
      await api.changeAdminPassword(currPass, newPass);
      setCurrPass('');
      setNewPass('');
      notify('Admin password updated');
    } catch (err) {
      notify(err.message);
    }
  }

  const filteredProducts = products.filter((p) => {
    if (prodCatFilter !== 'all' && String(p.categoryId) !== String(prodCatFilter)) return false;
    if (prodSearch.trim()) {
      const q = prodSearch.toLowerCase();
      if (!`${p.name} ${p.description} ${p.categoryName}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const filteredOrders = orders.filter((o) =>
    orderStatusFilter === 'all' ? true : o.status === orderStatusFilter
  );

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: `Products (${products.length})`, icon: Pizza },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    {
      id: 'orders',
      label: `Orders (${orders.filter((o) => ['pending', 'preparing', 'ready'].includes(o.status)).length} active)`,
      icon: ClipboardList
    },
    { id: 'promos', label: 'Promo Codes', icon: TicketPercent },
    { id: 'settings', label: 'Store Settings', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-[#F5F2EE] text-[#171211] lg:flex">
      {/* Sidebar */}
      <aside className="flex flex-col justify-between bg-[#171211] text-white lg:w-64 lg:shrink-0 lg:min-h-screen">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D92323]">
                <Flame className="h-5 w-5 fill-amber-300 text-amber-300" />
              </div>
              <div>
                <p className="font-display text-base font-black">PizzaBurg Admin</p>
                <p className="text-[11px] text-stone-400">{admin?.email}</p>
              </div>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'bg-[#D92323] text-white shadow-md'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex gap-2 border-t border-white/10 p-3 lg:flex-col">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-amber-300 hover:bg-white/15"
          >
            <ExternalLink className="h-4 w-4" />
            View Live Store
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2.5 text-xs font-semibold text-stone-300 hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-black capitalize sm:text-3xl">
                {activeTab === 'overview' ? 'Dashboard Overview' : activeTab}
              </h1>
              <p className="text-xs text-[#6B5B53] sm:text-sm">
                Mirpur-2 Store Management • Changes publish live immediately
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setProductModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D92323] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#B81C1C]"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </button>
            </div>
          </div>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Total Revenue
                  </p>
                  <p className="mt-2 font-display text-3xl font-black text-[#171211]">
                    {formatPrice(overview.stats.totalRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">
                    Across {overview.stats.totalOrders} orders
                  </p>
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Active Kitchen Orders
                  </p>
                  <p className="mt-2 font-display text-3xl font-black text-[#D92323]">
                    {overview.stats.activeOrders}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">Pending, preparing, or ready</p>
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Menu Products
                  </p>
                  <p className="mt-2 font-display text-3xl font-black text-[#171211]">
                    {overview.stats.availableProducts} / {overview.stats.totalProducts}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">Available on storefront</p>
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Out of Stock
                  </p>
                  <p className="mt-2 font-display text-3xl font-black text-amber-600">
                    {overview.stats.outOfStockProducts}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">Toggle anytime in Products</p>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-[#D92323] hover:underline"
                  >
                    Manage All Orders →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
                      <tr>
                        <th className="py-2 pr-3">Code</th>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Total</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {overview.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-3 pr-3 font-bold">{o.orderCode}</td>
                          <td className="py-3 pr-3">
                            <p className="font-semibold">{o.customerName}</p>
                            <p className="text-xs text-stone-500">{o.customerPhone}</p>
                          </td>
                          <td className="py-3 pr-3 capitalize">{o.orderType}</td>
                          <td className="py-3 pr-3 font-bold text-[#D92323]">
                            {formatPrice(o.total)}
                          </td>
                          <td className="py-3">
                            <select
                              value={o.status}
                              onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                              className={`rounded-full px-3 py-1 text-xs font-bold capitalize outline-none ${STATUS_BADGE[o.status]}`}
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS TAB */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="search"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Search products..."
                    className="w-full rounded-xl border border-stone-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#D92323]"
                  />
                </div>
                <select
                  value={prodCatFilter}
                  onChange={(e) => setProdCatFilter(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#D92323]"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-4 py-3">Featured</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredProducts.map((prod) => (
                        <tr key={prod.id} className="hover:bg-stone-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={prod.imageUrl}
                                alt={prod.name}
                                className="h-12 w-14 shrink-0 rounded-xl object-cover"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-[#171211]">{prod.name}</p>
                                <p className="truncate max-w-xs text-xs text-stone-500">
                                  {prod.variants?.length > 0
                                    ? `${prod.variants.length} sizes`
                                    : 'Single price'}
                                  {prod.addons?.length > 0 ? ` • ${prod.addons.length} add-ons` : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold text-stone-600">
                            {prod.categoryName || 'Uncategorized'}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-[#D92323]">
                            {formatPrice(prod.price)}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleToggleProduct(prod, 'isAvailable')}
                              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                                prod.isAvailable
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-stone-200 text-stone-600 hover:bg-stone-300'
                              }`}
                            >
                              {prod.isAvailable ? 'In Stock' : 'Out of Stock'}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleToggleProduct(prod, 'isFeatured')}
                              className={`rounded-lg p-1.5 transition ${
                                prod.isFeatured
                                  ? 'bg-amber-100 text-amber-600'
                                  : 'text-stone-300 hover:text-stone-500'
                              }`}
                              title="Toggle Featured on Homepage"
                            >
                              <Star className={`h-4 w-4 ${prod.isFeatured ? 'fill-amber-500' : ''}`} />
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(prod);
                                  setProductModalOpen(true);
                                }}
                                className="rounded-lg p-2 text-stone-600 hover:bg-stone-100 hover:text-[#171211]"
                                title="Edit product"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(prod)}
                                className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-[#D92323]"
                                title="Delete product"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {activeTab === 'categories' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleCreateCategory}
                className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-4 h-fit"
              >
                <h2 className="font-display text-lg font-extrabold">Add Category</h2>
                <input
                  required
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category Name (e.g. Desserts)"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
                />
                <input
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#D92323] py-2.5 text-sm font-extrabold text-white hover:bg-[#B81C1C]"
                >
                  Create Category
                </button>
              </form>

              <div className="space-y-3 lg:col-span-8">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4"
                  >
                    {editingCatId === cat.id ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={editingCatName}
                          onChange={(e) => setEditingCatName(e.target.value)}
                          className="flex-1 rounded-xl border border-stone-300 px-3 py-1.5 text-sm outline-none focus:border-[#D92323]"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveCategoryRename(cat.id)}
                          className="rounded-xl bg-[#171211] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCatId(null)}
                          className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <div>
                          <h3 className="font-bold text-[#171211]">{cat.name}</h3>
                          <p className="text-xs text-stone-500">
                            {cat.productCount ?? 0} products • {cat.description || 'Menu section'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setEditingCatName(cat.name);
                            }}
                            className="rounded-lg p-2 text-stone-600 hover:bg-stone-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-[#D92323]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['all', ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold capitalize transition ${
                      orderStatusFilter === st
                        ? 'bg-[#171211] text-amber-300'
                        : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {filteredOrders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-stone-300 bg-white py-12 text-center text-sm text-stone-500">
                    No orders in this status.
                  </div>
                ) : (
                  filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display text-lg font-black">{order.orderCode}</span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${STATUS_BADGE[order.status]}`}
                            >
                              {order.status}
                            </span>
                            <span className="rounded-lg bg-stone-100 px-2 py-0.5 text-xs font-semibold capitalize text-stone-700">
                              {order.orderType}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-stone-800">
                            {order.customerName} • {order.customerPhone}
                          </p>
                          {order.customerAddress && (
                            <p className="text-xs text-stone-500">{order.customerAddress}</p>
                          )}
                          <p className="text-[11px] text-stone-400">
                            {formatDateTime(order.createdAt)} • {order.paymentMethod}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-display text-xl font-black text-[#D92323]">
                            {formatPrice(order.total)}
                          </p>
                          <select
                            value={order.status}
                            onChange={(e) => handleOrderStatus(order.id, e.target.value)}
                            className="mt-2 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold capitalize outline-none focus:border-[#D92323]"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                Status: {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1 text-sm">
                        {(order.items || []).map((it, idx) => (
                          <div key={idx} className="flex justify-between text-stone-700">
                            <span>
                              <strong>{it.quantity}×</strong> {it.name}
                              {it.variant ? ` (${it.variant})` : ''}
                              {it.addons?.length > 0 &&
                                ` + ${it.addons.map((a) => a.name).join(', ')}`}
                            </span>
                            <span className="font-semibold">{formatPrice(it.lineTotal)}</span>
                          </div>
                        ))}
                        {order.notes && (
                          <p className="pt-1 text-xs italic text-amber-800">
                            Note: &ldquo;{order.notes}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* PROMOS TAB */}
          {activeTab === 'promos' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleCreatePromo}
                className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-4 h-fit"
              >
                <h2 className="font-display text-lg font-extrabold">Create Promo Code</h2>
                <input
                  required
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. FRIDAY20)"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#D92323]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={promoType}
                    onChange={(e) => setPromoType(e.target.value)}
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none"
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="fixed">Fixed (৳)</option>
                  </select>
                  <input
                    required
                    type="number"
                    min="1"
                    value={promoValue}
                    onChange={(e) => setPromoValue(e.target.value)}
                    placeholder="Amount"
                    className="rounded-xl border border-stone-300 px-3 py-2.5 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Minimum Order (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={promoMin}
                    onChange={(e) => setPromoMin(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  placeholder="Short description"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#D92323] py-2.5 text-sm font-extrabold text-white hover:bg-[#B81C1C]"
                >
                  Save Promo Code
                </button>
              </form>

              <div className="space-y-3 lg:col-span-8">
                {promos.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-sm font-black text-amber-950">
                          {p.code}
                        </span>
                        <span className="text-sm font-bold text-[#D92323]">
                          {p.discountType === 'percent'
                            ? `${p.discountValue}% OFF`
                            : `${formatPrice(p.discountValue)} OFF`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-500">
                        Min order {formatPrice(p.minOrder)} • {p.description || 'Active store promo'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePromo(p)}
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          p.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {p.isActive ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePromo(p)}
                        className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-[#D92323]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSaveSettings}
                className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 lg:col-span-8"
              >
                <h2 className="font-display text-lg font-extrabold">
                  Storefront &amp; Delivery Settings
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Business Name
                    </label>
                    <input
                      type="text"
                      value={settings.storeName || ''}
                      onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Branch Name
                    </label>
                    <input
                      type="text"
                      value={settings.branchName || ''}
                      onChange={(e) => setSettings({ ...settings, branchName: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Top Announcement Banner
                    </label>
                    <input
                      type="text"
                      value={settings.announcement || ''}
                      onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Hero Tagline
                    </label>
                    <input
                      type="text"
                      value={settings.tagline || ''}
                      onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-stone-600">Address</label>
                    <input
                      type="text"
                      value={settings.address || ''}
                      onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Primary Phone
                    </label>
                    <input
                      type="text"
                      value={settings.phone || ''}
                      onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Secondary Phone
                    </label>
                    <input
                      type="text"
                      value={settings.secondaryPhone || ''}
                      onChange={(e) =>
                        setSettings({ ...settings, secondaryPhone: e.target.value })
                      }
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Delivery Fee (৳)
                    </label>
                    <input
                      type="number"
                      value={settings.deliveryFee || ''}
                      onChange={(e) => setSettings({ ...settings, deliveryFee: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Free Delivery Minimum (৳)
                    </label>
                    <input
                      type="number"
                      value={settings.freeDeliveryMin || ''}
                      onChange={(e) =>
                        setSettings({ ...settings, freeDeliveryMin: e.target.value })
                      }
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Sat–Thu Hours
                    </label>
                    <input
                      type="text"
                      value={settings.hoursSatThu || ''}
                      onChange={(e) => setSettings({ ...settings, hoursSatThu: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Friday Hours
                    </label>
                    <input
                      type="text"
                      value={settings.hoursFri || ''}
                      onChange={(e) => setSettings({ ...settings, hoursFri: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Store Open Status Override
                    </label>
                    <select
                      value={settings.isOpenOverride || 'auto'}
                      onChange={(e) =>
                        setSettings({ ...settings, isOpenOverride: e.target.value })
                      }
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm"
                    >
                      <option value="auto">Automatic (Based on Dhaka Hours)</option>
                      <option value="open">Force Open</option>
                      <option value="closed">Temporarily Closed</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#D92323] px-6 py-2.5 text-sm font-extrabold text-white hover:bg-[#B81C1C]"
                >
                  Save Store Settings
                </button>
              </form>

              <form
                onSubmit={handlePasswordChange}
                className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 lg:col-span-4 h-fit"
              >
                <h2 className="font-display text-lg font-extrabold">Admin Security</h2>
                <p className="text-xs text-stone-500">
                  Update the manager password for <strong>{admin?.email}</strong>.
                </p>
                <input
                  required
                  type="password"
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                  placeholder="Current Password"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
                <input
                  required
                  type="password"
                  minLength={6}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="New Password (min 6 chars)"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#171211] py-2.5 text-sm font-bold text-white hover:bg-stone-800"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      <ProductFormModal
        isOpen={productModalOpen}
        product={editingProduct}
        categories={categories}
        onClose={() => setProductModalOpen(false)}
        onSaved={(saved, isEdit) => {
          setProducts((prev) =>
            isEdit ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
          );
          onStoreMutated();
          notify(isEdit ? `Updated ${saved.name}` : `Added ${saved.name} to menu`);
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#171211] px-4 py-3 text-xs font-bold text-amber-300 shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
