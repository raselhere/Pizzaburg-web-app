import React, { useState, useEffect } from 'react';
import { X, Search, CheckCircle2, ChefHat, Bike, Clock, XCircle } from 'lucide-react';
import { api } from '../api';
import { formatPrice, formatDateTime } from '../utils/format';

const STEPS = [
  { key: 'pending', label: 'Order Received', icon: Clock },
  { key: 'preparing', label: 'Baking & Grilling', icon: ChefHat },
  { key: 'ready', label: 'Ready / Out for Delivery', icon: Bike },
  { key: 'completed', label: 'Completed', icon: CheckCircle2 }
];

export default function OrderTrackerModal({ isOpen, initialCode, onClose }) {
  const [codeInput, setCodeInput] = useState(initialCode || 'PB-1001');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookupOrder(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.trackOrder(clean);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isOpen && initialCode) {
      setCodeInput(initialCode);
      lookupOrder(initialCode);
    }
  }, [isOpen, initialCode]);

  if (!isOpen) return null;

  const activeIdx = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-[#FFFBF5] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8DDD1] pb-4">
          <div>
            <h3 className="font-display text-xl font-extrabold text-[#171211]">
              Live Order Tracker
            </h3>
            <p className="text-xs text-[#6B5B53]">
              Enter your order code (e.g. PB-1001) to check kitchen progress
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupOrder(codeInput);
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="PB-1001"
            className="flex-1 rounded-2xl border border-[#DFD2C4] bg-white px-4 py-2.5 text-sm font-bold uppercase outline-none focus:border-[#D92323]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[#D92323] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B81C1C]"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Checking...' : 'Track'}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-2xl bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-5 space-y-5 rounded-2xl border border-[#E8DDD1] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#6B5B53]">
                  Order Code
                </span>
                <h4 className="font-display text-xl font-black text-[#171211]">
                  {order.orderCode}
                </h4>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#6B5B53]">{formatDateTime(order.createdAt)}</span>
                <p className="text-sm font-extrabold text-[#D92323]">{formatPrice(order.total)}</p>
              </div>
            </div>

            {order.status === 'cancelled' ? (
              <div className="flex items-center gap-2 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-700">
                <XCircle className="h-5 w-5" />
                This order was cancelled. Contact Mirpur-2 branch for details.
              </div>
            ) : (
              <div className="space-y-3">
                {STEPS.map((step, i) => {
                  const Icon = step.icon;
                  const done = i <= activeIdx;
                  return (
                    <div key={step.key} className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          done
                            ? 'bg-[#D92323] text-white shadow-sm'
                            : 'bg-stone-100 text-stone-400'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <p
                          className={`text-sm font-bold ${
                            done ? 'text-[#171211]' : 'text-stone-400'
                          }`}
                        >
                          {step.label}
                        </p>
                      </div>
                      {i === activeIdx && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          Current
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="border-t border-[#EAE0D5] pt-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6B5B53]">
                Items Ordered
              </p>
              <ul className="space-y-1 text-sm text-[#3C2F2A]">
                {(order.items || []).map((it, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>
                      {it.quantity}× {it.name}
                      {it.variant ? ` (${it.variant})` : ''}
                    </span>
                    <span className="font-semibold">{formatPrice(it.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
