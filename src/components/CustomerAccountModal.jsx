import React, { useState, useEffect } from 'react';
import { X, User, Phone, MapPin, LogOut, ClipboardList, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import { formatPrice, formatDateTime } from '../utils/format';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-900',
  preparing: 'bg-blue-100 text-blue-800',
  ready: 'bg-purple-100 text-purple-800',
  completed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-700'
};

export default function CustomerAccountModal({
  isOpen,
  customer,
  onClose,
  onProfileUpdated,
  onLogout,
  onTrackOrder
}) {
  const [name, setName] = useState(customer?.name || '');
  const [address, setAddress] = useState(customer?.address || '');
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!isOpen || !customer) return;
    setName(customer.name || '');
    setAddress(customer.address || '');
    setSavedMsg('');
    setLoadingOrders(true);
    api
      .getCustomerOrders()
      .then((res) => setOrders(res.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [isOpen, customer]);

  if (!isOpen || !customer) return null;

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await api.updateCustomerProfile({ name, address });
      onProfileUpdated(res.user);
      setSavedMsg('Saved!');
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
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#FFFBF5] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8DDD1] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D92323] text-white">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-[#171211]">{customer.name}</h2>
              <p className="flex items-center gap-1 text-xs text-[#6B5B53]">
                <Phone className="h-3 w-3" />
                {customer.phone} • Customer Account
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2C4] bg-white px-3 py-1.5 text-xs font-bold text-[#3C2F2A] hover:border-red-500 hover:text-[#D92323]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-stone-500 hover:bg-stone-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="mt-5 space-y-3 rounded-2xl border border-[#EAE0D5] bg-white p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6B5B53]">
              Saved Checkout Details
            </h3>
            {savedMsg && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {savedMsg}
              </span>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="rounded-xl border border-[#DFD2C4] px-3 py-2 text-sm outline-none focus:border-[#D92323]"
            />
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Default Mirpur Address"
                className="w-full rounded-xl border border-[#DFD2C4] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#D92323]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#171211] px-4 py-2 text-xs font-bold text-white hover:bg-stone-800"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Order History */}
        <div className="mt-5 space-y-3">
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#6B5B53]">
            <ClipboardList className="h-4 w-4 text-[#D92323]" />
            Your Order History ({orders.length})
          </h3>

          {loadingOrders ? (
            <div className="rounded-2xl bg-white p-6 text-center text-sm text-stone-500">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DFD2C4] bg-white p-6 text-center text-sm text-[#6B5B53]">
              No orders yet. Add something delicious from the menu!
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl border border-[#EAE0D5] bg-white p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-black text-[#171211]">
                        {o.orderCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                          STATUS_BADGE[o.status] || 'bg-stone-100'
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                    <span className="font-display font-black text-[#D92323]">
                      {formatPrice(o.total)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B5B53]">
                    {formatDateTime(o.createdAt)} • {o.orderType} • {o.paymentMethod}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <p className="truncate text-xs text-[#3C2F2A]">
                      {(o.items || []).map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTrackOrder(o.orderCode);
                      }}
                      className="shrink-0 ml-2 rounded-lg bg-[#FFF5EA] px-2.5 py-1 text-[11px] font-bold text-[#D92323] hover:bg-amber-100"
                    >
                      Track Live
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
