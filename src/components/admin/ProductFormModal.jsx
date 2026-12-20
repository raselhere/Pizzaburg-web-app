import React, { useState, useEffect } from 'react';
import { X, Upload, Plus, Trash2, Image as ImageIcon } from 'lucide-react';
import { api } from '../../api';
import { STOCK_IMAGE_GALLERY } from '../../utils/format';

const BADGE_OPTIONS = [
  'Bestseller',
  'Spicy',
  'New',
  'Chef Special',
  'Fan Favorite',
  'Value Pick',
  'Halal',
  'Best Value'
];

export default function ProductFormModal({ isOpen, product, categories, onClose, onSaved }) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [comparePrice, setComparePrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/pizza-tender-beef.jpg');
  const [variants, setVariants] = useState([]);
  const [addons, setAddons] = useState([]);
  const [badges, setBadges] = useState([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setShowGallery(false);
    if (product) {
      setName(product.name || '');
      setCategoryId(product.categoryId ? String(product.categoryId) : '');
      setPrice(String(product.price ?? ''));
      setComparePrice(product.comparePrice ? String(product.comparePrice) : '');
      setDescription(product.description || '');
      setImageUrl(product.imageUrl || '/images/pizza-tender-beef.jpg');
      setVariants(product.variants ? [...product.variants] : []);
      setAddons(product.addons ? [...product.addons] : []);
      setBadges(product.badges ? [...product.badges] : []);
      setIsAvailable(Boolean(product.isAvailable));
      setIsFeatured(Boolean(product.isFeatured));
    } else {
      setName('');
      setCategoryId(categories[0]?.id ? String(categories[0].id) : '');
      setPrice('');
      setComparePrice('');
      setDescription('');
      setImageUrl('/images/pizza-tender-beef.jpg');
      setVariants([]);
      setAddons([]);
      setBadges(['Halal']);
      setIsAvailable(true);
      setIsFeatured(false);
    }
  }, [isOpen, product, categories]);

  if (!isOpen) return null;

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await api.uploadProductImage(file);
      setImageUrl(res.imageUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  function toggleBadge(badge) {
    setBadges((prev) =>
      prev.includes(badge) ? prev.filter((b) => b !== badge) : [...prev, badge]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const cleanVariants = variants
        .filter((v) => v.name.trim() && Number.isFinite(Number(v.price)))
        .map((v) => ({ name: v.name.trim(), price: Math.round(Number(v.price)) }));
      const cleanAddons = addons
        .filter((a) => a.name.trim() && Number.isFinite(Number(a.price)))
        .map((a) => ({ name: a.name.trim(), price: Math.round(Number(a.price)) }));

      const payload = {
        name: name.trim(),
        categoryId: categoryId ? Number(categoryId) : null,
        price: Math.round(Number(price)),
        comparePrice: comparePrice ? Math.round(Number(comparePrice)) : null,
        description: description.trim(),
        imageUrl: imageUrl.trim() || '/images/pizza-tender-beef.jpg',
        variants: cleanVariants,
        addons: cleanAddons,
        badges,
        isAvailable,
        isFeatured
      };

      const res = product
        ? await api.updateProduct(product.id, payload)
        : await api.createProduct(payload);

      onSaved(res.product, Boolean(product));
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <h2 className="font-display text-xl font-black text-[#171211]">
            {product ? `Edit "${product.name}"` : 'Add New Menu Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Basic Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Product Name *
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Smokey BBQ Cheese Volcano"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Base Price (৳) *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="345"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Old Price (৳)
                </label>
                <input
                  type="number"
                  min="0"
                  value={comparePrice}
                  onChange={(e) => setComparePrice(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe toppings, sauce, spice level, and serving size..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-[#D92323]"
              />
            </div>
          </div>

          {/* Image Upload / URL / Gallery */}
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-600">
              Product Photo
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={imageUrl}
                alt="Preview"
                className="h-20 w-24 rounded-xl border border-stone-200 bg-white object-cover"
              />
              <div className="flex-1 space-y-2 min-w-[200px]">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/images/... or https://..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#D92323]"
                />
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#171211] px-3 py-1.5 text-xs font-bold text-white hover:bg-stone-800">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload File'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowGallery((s) => !s)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    {showGallery ? 'Hide Gallery' : 'Pick From Gallery'}
                  </button>
                </div>
              </div>
            </div>

            {showGallery && (
              <div className="grid grid-cols-3 gap-2 pt-2 sm:grid-cols-5">
                {STOCK_IMAGE_GALLERY.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => {
                      setImageUrl(img.url);
                      setShowGallery(false);
                    }}
                    className={`overflow-hidden rounded-xl border text-left transition ${
                      imageUrl === img.url
                        ? 'border-[#D92323] ring-2 ring-[#D92323]'
                        : 'border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <img src={img.url} alt={img.label} className="h-14 w-full object-cover" />
                    <p className="truncate bg-white px-1.5 py-1 text-[10px] font-semibold text-stone-700">
                      {img.label}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Variants */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Sizes / Variants (Optional)
                </h3>
                <p className="text-[11px] text-stone-500">
                  e.g. 8&quot; Regular (৳345), 10&quot; Medium (৳545)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVariants((prev) => [...prev, { name: '', price: price || 0 }])}
                className="inline-flex items-center gap-1 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Size
              </button>
            </div>
            {variants.map((v, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={v.name}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                    )
                  }
                  placeholder='Size label (e.g. 10" Medium)'
                  className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#D92323]"
                />
                <input
                  type="number"
                  min="0"
                  value={v.price}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, price: e.target.value } : row))
                    )
                  }
                  placeholder="Price ৳"
                  className="w-28 rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#D92323]"
                />
                <button
                  type="button"
                  onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Add-ons */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Optional Add-ons (Extras / Dips)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddons((prev) => [...prev, { name: '', price: 30 }])}
                className="inline-flex items-center gap-1 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Extra
              </button>
            </div>
            {addons.map((a, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={a.name}
                  onChange={(e) =>
                    setAddons((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                    )
                  }
                  placeholder="Extra name (e.g. Extra Mozzarella)"
                  className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#D92323]"
                />
                <input
                  type="number"
                  min="0"
                  value={a.price}
                  onChange={(e) =>
                    setAddons((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, price: e.target.value } : row))
                    )
                  }
                  placeholder="Price ৳"
                  className="w-28 rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#D92323]"
                />
                <button
                  type="button"
                  onClick={() => setAddons((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Badges & Toggles */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-600">
              Menu Badges
            </label>
            <div className="flex flex-wrap gap-2">
              {BADGE_OPTIONS.map((b) => {
                const active = badges.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBadge(b)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      active
                        ? 'bg-[#D92323] text-white'
                        : 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-stone-800">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="h-4 w-4 accent-[#D92323]"
                />
                In Stock (Visible to Order)
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-stone-800">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#D92323]"
                />
                Featured on Homepage
              </label>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-stone-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#D92323] px-6 py-2.5 text-sm font-extrabold text-white shadow-md hover:bg-[#B81C1C] disabled:opacity-60"
            >
              {saving ? 'Saving...' : product ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
