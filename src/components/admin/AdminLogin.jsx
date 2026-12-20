import React, { useState } from 'react';
import { Flame, Lock, ArrowLeft, KeyRound } from 'lucide-react';
import { api } from '../../api';

export default function AdminLogin({ onSuccess, onBackToStore }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.adminLogin(email, password);
      onSuccess(res.admin);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo() {
    setEmail('admin@pizzaburg.bd');
    setPassword('pizzaburg123');
    setError('');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#171211] px-4 py-12 text-white">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-[#221A18] p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-300 hover:text-amber-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Storefront
          </button>
          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300">
            <Lock className="h-3 w-3" />
            Admin Portal
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D92323] text-white shadow-lg shadow-red-600/30">
            <Flame className="h-6 w-6 fill-amber-300 text-amber-300" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-black">PizzaBurg Admin</h1>
            <p className="text-xs text-stone-400">Manage menu, prices, orders &amp; promos</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-300">
              Admin Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@pizzaburg.bd"
              className="w-full rounded-2xl border border-white/15 bg-[#171211] px-4 py-3 text-sm text-white outline-none focus:border-[#D92323]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-300">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-white/15 bg-[#171211] px-4 py-3 text-sm text-white outline-none focus:border-[#D92323]"
            />
          </div>

          {error && (
            <div className="rounded-2xl bg-red-500/20 px-4 py-2.5 text-xs font-semibold text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#D92323] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-red-600/25 transition hover:bg-[#B81C1C] disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="rounded-2xl border border-white/10 bg-[#171211]/80 p-4 text-xs text-stone-300">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-amber-300 flex items-center gap-1">
                <KeyRound className="h-3.5 w-3.5" />
                Default Manager Login
              </p>
              <p className="mt-1 font-mono text-[11px] text-stone-400">
                admin@pizzaburg.bd / pizzaburg123
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="shrink-0 rounded-xl bg-white/10 px-3 py-1.5 font-bold text-white hover:bg-white/20"
            >
              Auto-Fill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
