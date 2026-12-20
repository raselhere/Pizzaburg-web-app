import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Tag,
  CheckCircle2,
  ShoppingBag,
  Truck,
  Store,
  Utensils,
  LogIn
} from 'lucide-react';
import { api } from '../api';
import { formatPrice } from '../utils/format';

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  settings,
  promos,
  customer,
  onOpenAuth,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderPlaced
}) {
  const [orderType, setOrderType] = useState('delivery');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (customer) {
      setCustomerName((prev) => prev || customer.name || '');
      setCustomerPhone((prev) => prev || customer.phone || '');
      setCustomerAddress((prev) => prev || customer.address || '');
    }
  }, [customer, isOpen]);

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const baseDeliveryFee = Number(settings.deliveryFee || 50);
  const freeDeliveryMin = Number(settings.freeDeliveryMin || 800);

  const discount = appliedPromo ? appliedPromo.discount : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const deliveryFee =
    orderType === 'delivery' && subtotal > 0 && afterDiscount < freeDeliveryMin
      ? baseDeliveryFee
      : 0;
  const total = afterDiscount + deliveryFee;
  const amountLeftForFree = Math.max(0, freeDeliveryMin - afterDiscount);

  async function handleApplyPromo(codeToTry) {
    const code = (codeToTry ?? promoInput).trim().toUpperCase();
    setPromoError('');
    if (!code) {
      setAppliedPromo(null);
      return;
    }
    try {
      const res = await api.validatePromo(code, subtotal);
      setAppliedPromo(res);
      setPromoInput(res.code);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.message);
    }
  }

  async function handleSubmitOrder(e) {
    e.preventDefault();
    setCheckoutError('');
    if (cart.length === 0) return;

    setSubmitting(true);
    try {
      const res = await api.placeOrder({
        customerName,
        customerPhone,
        customerAddress:
          orderType === 'delivery'
            ? customerAddress
            : orderType === 'dine-in'
              ? customerAddress || 'Dine-In Counter'
              : 'Self Pickup (Mirpur-2)',
        orderType,
        paymentMethod,
        notes,
        promoCode: appliedPromo?.code || '',
        items: cart.map((item) => ({
          productId: item.productId,
          name: item.name,
          variant: item.variant,
          addons: item.addons.map((a) => a.name),
          quantity: item.quantity
        }))
      });
      setPlacedOrder(res.order);
      onClearCart();
      setAppliedPromo(null);
      setPromoInput('');
    } catch (err) {
      setCheckoutError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleCloseAndReset() {
    setPlacedOrder(null);
    setCheckoutError('');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm" onClick={handleCloseAndReset}>
      <aside
        className="flex h-full w-full max-w-md flex-col bg-[#FFFBF5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8DDD1] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#D92323]" />
            <h2 className="font-display text-lg font-extrabold text-[#171211]">
              {placedOrder ? 'Order Confirmed!' : 'Your PizzaBurg Cart'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseAndReset}
            className="rounded-full p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {placedOrder ? (
            <div className="space-y-5 rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Sent to Mirpur-2 Kitchen
                </p>
                <h3 className="mt-1 font-display text-2xl font-black text-[#171211]">
                  {placedOrder.orderCode}
                </h3>
                <p className="mt-1 text-sm text-[#5C4E47]">
                  Thank you, <span className="font-semibold">{placedOrder.customerName}</span>! Save
                  this order code to track your food live.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFBF5] p-4 text-left text-sm">
                <div className="flex justify-between py-1">
                  <span className="text-[#6B5B53]">Order Type</span>
                  <span className="font-semibold capitalize">{placedOrder.orderType}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#6B5B53]">Payment</span>
                  <span className="font-semibold">{placedOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between border-t border-[#E8DDD1] pt-2 mt-1 text-base font-extrabold">
                  <span>Total Payable</span>
                  <span className="text-[#D92323]">{formatPrice(placedOrder.total)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const code = placedOrder.orderCode;
                    setPlacedOrder(null);
                    onClose();
                    onOrderPlaced(code);
                  }}
                  className="w-full rounded-2xl bg-[#171211] py-3 text-sm font-bold text-white transition hover:bg-stone-800"
                >
                  Track Live Status ({placedOrder.orderCode})
                </button>
                <button
                  type="button"
                  onClick={handleCloseAndReset}
                  className="w-full rounded-2xl border border-[#E5D8CA] bg-white py-3 text-sm font-semibold text-[#3C2F2A] hover:bg-stone-50"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[#171211]">
                Your cart is empty
              </h3>
              <p className="mt-1 max-w-xs text-sm text-[#6B5B53]">
                Add a molten Cheese Volcano Burger or Tender Beef Pizza to start your order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-2xl bg-[#D92323] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B81C1C]"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Free delivery banner */}
              {orderType === 'delivery' && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950">
                  {amountLeftForFree > 0 ? (
                    <span>
                      Add <strong>{formatPrice(amountLeftForFree)}</strong> more for{' '}
                      <strong>FREE Mirpur delivery</strong>!
                    </span>
                  ) : (
                    <span>🎉 You unlocked FREE delivery across Mirpur!</span>
                  )}
                </div>
              )}

              {/* Items List */}
              <div className="space-y-3">
                {cart.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.variant}-${idx}`}
                    className="flex gap-3 rounded-2xl border border-[#EAE0D5] bg-white p-3"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="truncate text-sm font-bold text-[#171211]">{item.name}</h4>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(idx)}
                          className="text-stone-400 hover:text-[#D92323]"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {item.variant && (
                        <p className="text-xs text-[#6B5B53]">{item.variant}</p>
                      )}
                      {item.addons?.length > 0 && (
                        <p className="text-[11px] text-amber-800">
                          + {item.addons.map((a) => a.name).join(', ')}
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center rounded-xl border border-[#E6DAD0] bg-[#FFFBF5]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(idx, item.quantity - 1)}
                            className="p-1.5 text-stone-600 hover:text-black"
                            aria-label="Decrease"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(idx, item.quantity + 1)}
                            className="p-1.5 text-stone-600 hover:text-black"
                            aria-label="Increase"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-extrabold text-[#D92323]">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="rounded-2xl border border-[#EAE0D5] bg-white p-4">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B5B53]">
                  <Tag className="h-3.5 w-3.5 text-[#D92323]" />
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="e.g. BURGLOVE10"
                    className="flex-1 rounded-xl border border-[#DFD2C4] px-3 py-2 text-sm uppercase outline-none focus:border-[#D92323]"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyPromo()}
                    className="rounded-xl bg-[#171211] px-4 py-2 text-xs font-bold text-white hover:bg-stone-800"
                  >
                    Apply
                  </button>
                </div>
                {promos?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {promos.map((p) => (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => handleApplyPromo(p.code)}
                        className="rounded-lg border border-dashed border-amber-400 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                        title={p.description}
                      >
                        Tap: {p.code}
                      </button>
                    ))}
                  </div>
                )}
                {promoError && <p className="mt-1.5 text-xs font-medium text-red-600">{promoError}</p>}
                {appliedPromo && (
                  <p className="mt-1.5 text-xs font-semibold text-emerald-700">
                    ✓ {appliedPromo.code} applied (-{formatPrice(appliedPromo.discount)})
                  </p>
                )}
              </div>

              {/* Checkout Form */}
              <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4 rounded-2xl border border-[#EAE0D5] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#171211]">
                    Delivery &amp; Checkout
                  </h3>
                  {!customer && onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth();
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D92323] hover:underline"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Log in
                    </button>
                  )}
                </div>

                {/* Order Type */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'delivery', label: 'Delivery', icon: Truck },
                    { id: 'pickup', label: 'Pickup', icon: Store },
                    { id: 'dine-in', label: 'Dine-In', icon: Utensils }
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = orderType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOrderType(opt.id)}
                        className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                          active
                            ? 'border-[#D92323] bg-red-50 text-[#D92323]'
                            : 'border-[#E6DAD0] text-[#5C4E47] hover:bg-stone-50'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-3">
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Full Name *"
                    className="w-full rounded-xl border border-[#DFD2C4] px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
                  />
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Mobile Number (e.g. 017XXXXXXXX) *"
                    className="w-full rounded-xl border border-[#DFD2C4] px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
                  />
                  {orderType === 'delivery' && (
                    <textarea
                      required
                      rows={2}
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="Full Delivery Address in Mirpur (House, Road, Block, Section) *"
                      className="w-full rounded-xl border border-[#DFD2C4] px-3.5 py-2 text-sm outline-none focus:border-[#D92323]"
                    />
                  )}
                  {orderType === 'dine-in' && (
                    <input
                      type="text"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="Table Number (optional)"
                      className="w-full rounded-xl border border-[#DFD2C4] px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
                    />
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#6B5B53]">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD2C4] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#D92323]"
                    >
                      <option value="Cash on Delivery">Cash on Delivery / Counter</option>
                      <option value="bKash">bKash Merchant</option>
                      <option value="Nagad">Nagad</option>
                      <option value="Card">Debit / Credit Card</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Kitchen notes (e.g. extra spicy, ring bell)"
                    className="w-full rounded-xl border border-[#DFD2C4] px-3.5 py-2 text-sm outline-none focus:border-[#D92323]"
                  />
                </div>

                {checkoutError && (
                  <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {checkoutError}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {!placedOrder && cart.length > 0 && (
          <div className="border-t border-[#E8DDD1] bg-white p-5 space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-[#5C4E47]">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Promo Discount</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C4E47]">
                <span>Delivery Fee</span>
                <span>{deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee)}</span>
              </div>
              <div className="flex justify-between border-t border-[#EAE0D5] pt-2 text-base font-black text-[#171211]">
                <span>Total</span>
                <span className="text-[#D92323]">{formatPrice(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full rounded-2xl bg-[#D92323] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-red-600/25 transition hover:bg-[#B81C1C] disabled:opacity-60"
            >
              {submitting ? 'Placing Order...' : `Confirm Order • ${formatPrice(total)}`}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
