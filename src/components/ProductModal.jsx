import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, Check, Flame } from 'lucide-react';
import { formatPrice } from '../utils/format';

export default function ProductModal({ product, onClose, onAddToCart }) {
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    setSelectedVariant(product.variants?.[0]?.name || null);
    setSelectedAddons([]);
    setQuantity(1);
  }, [product]);

  if (!product) return null;

  const variants = product.variants || [];
  const addons = product.addons || [];

  const activeVariantObj = variants.find((v) => v.name === selectedVariant);
  const basePrice = activeVariantObj ? Number(activeVariantObj.price) : Number(product.price);
  const addonsTotal = selectedAddons.reduce((sum, name) => {
    const found = addons.find((a) => a.name === name);
    return sum + (found ? Number(found.price) : 0);
  }, 0);
  const unitPrice = basePrice + addonsTotal;
  const totalPrice = unitPrice * quantity;

  function toggleAddon(name) {
    setSelectedAddons((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  }

  function handleConfirm() {
    onAddToCart({
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      variant: selectedVariant,
      addons: selectedAddons.map((name) => {
        const a = addons.find((item) => item.name === name);
        return { name, price: Number(a?.price || 0) };
      }),
      unitPrice,
      quantity
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#FFFBF5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="aspect-[16/10] w-full overflow-hidden bg-stone-900">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="space-y-5 p-6">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {product.categoryName && (
                <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-stone-700">
                  {product.categoryName}
                </span>
              )}
              {(product.badges || []).map((badge) => (
                <span
                  key={badge}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    badge.toLowerCase().includes('spicy')
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {badge.toLowerCase().includes('spicy') && <Flame className="h-3 w-3" />}
                  {badge}
                </span>
              ))}
            </div>

            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-2xl font-extrabold text-[#171211]">
                {product.name}
              </h3>
              <div className="text-right shrink-0">
                <span className="font-display text-xl font-black text-[#D92323]">
                  {formatPrice(basePrice)}
                </span>
                {product.comparePrice && product.comparePrice > basePrice && (
                  <span className="ml-1.5 text-xs text-stone-400 line-through">
                    {formatPrice(product.comparePrice)}
                  </span>
                )}
              </div>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4E47]">{product.description}</p>
          </div>

          {variants.length > 0 && (
            <div>
              <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-[#6B5B53]">
                Choose Size / Option
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {variants.map((v) => {
                  const active = selectedVariant === v.name;
                  return (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => setSelectedVariant(v.name)}
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition ${
                        active
                          ? 'border-[#D92323] bg-red-50/70 font-bold text-[#171211] ring-1 ring-[#D92323]'
                          : 'border-[#E6DAD0] bg-white font-medium text-[#3C2F2A] hover:border-stone-400'
                      }`}
                    >
                      <span>{v.name}</span>
                      <span className="text-[#D92323] font-bold">{formatPrice(v.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {addons.length > 0 && (
            <div>
              <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-[#6B5B53]">
                Optional Extras &amp; Dips
              </h4>
              <div className="space-y-2">
                {addons.map((addon) => {
                  const checked = selectedAddons.includes(addon.name);
                  return (
                    <button
                      key={addon.name}
                      type="button"
                      onClick={() => toggleAddon(addon.name)}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-2.5 text-sm transition ${
                        checked
                          ? 'border-[#D92323] bg-red-50/60 text-[#171211]'
                          : 'border-[#E6DAD0] bg-white text-[#3C2F2A] hover:border-stone-400'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                            checked
                              ? 'border-[#D92323] bg-[#D92323] text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span className="font-medium">{addon.name}</span>
                      </div>
                      <span className="font-semibold text-[#6B5B53]">
                        +{formatPrice(addon.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 border-t border-[#E8DDD1] pt-4">
            <div className="flex items-center rounded-2xl border border-[#DFD2C4] bg-white p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#3C2F2A] hover:bg-stone-100"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#3C2F2A] hover:bg-stone-100"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.isAvailable}
              onClick={handleConfirm}
              className="flex-1 rounded-2xl bg-[#D92323] px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-red-600/20 transition hover:bg-[#B81C1C] disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {product.isAvailable
                ? `Add to Cart • ${formatPrice(totalPrice)}`
                : 'Currently Out of Stock'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
