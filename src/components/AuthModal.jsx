import React, { useState, useEffect } from 'react';
import { X, User, Phone, Lock, MapPin, Flame, LogIn, UserPlus } from 'lucide-react';
import { api } from '../api';

export default function AuthModal({ isOpen, initialTab = 'login', onClose, onAuthSuccess }) {
  const [tab, setTab] = useState(initialTab); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setError('');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.authLogin(identifier, password);
      onAuthSuccess(res);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.authRegister({ name, phone, address, password });
      onAuthSuccess(res);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[#FFFBF5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#171211] px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
            aria-label="Close login modal"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D92323]">
              <Flame className="h-5 w-5 fill-amber-300 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black">Welcome to PizzaBurg</h2>
              <p className="text-xs text-stone-300">
                Sign in or create an account with your name &amp; phone
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-white/10 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                tab === 'login' ? 'bg-[#D92323] text-white shadow' : 'text-stone-300 hover:text-white'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                tab === 'register'
                  ? 'bg-[#D92323] text-white shadow'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Account
            </button>
          </div>
        </div>

        <div className="p-6">
          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5C4E47]">
                  Phone Number or Admin Email *
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    required
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. 017XXXXXXXX or admin email"
                    className="w-full rounded-2xl border border-[#DFD2C4] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#D92323]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5C4E47]">
                  Password <span className="font-normal text-stone-400">(if set / for admin)</span>
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-2xl border border-[#DFD2C4] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#D92323]"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-[#D92323] py-3 text-sm font-extrabold text-white shadow-lg shadow-red-600/20 transition hover:bg-[#B81C1C] disabled:opacity-60"
              >
                {loading ? 'Signing In...' : 'Log In'}
              </button>

              <p className="text-center text-xs text-[#6B5B53]">
                New here?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setError('');
                  }}
                  className="font-bold text-[#D92323] hover:underline"
                >
                  Create an account with Name &amp; Phone
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5C4E47]">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full rounded-2xl border border-[#DFD2C4] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#D92323]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5C4E47]">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-2xl border border-[#DFD2C4] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#D92323]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5C4E47]">
                  Delivery Address <span className="font-normal text-stone-400">(optional)</span>
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House, Road, Block, Mirpur"
                    className="w-full rounded-2xl border border-[#DFD2C4] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#D92323]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5C4E47]">
                  Password <span className="font-normal text-stone-400">(optional, 4+ chars)</span>
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Leave blank for quick phone sign-in"
                    className="w-full rounded-2xl border border-[#DFD2C4] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#D92323]"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-[#D92323] py-3 text-sm font-extrabold text-white shadow-lg shadow-red-600/20 transition hover:bg-[#B81C1C] disabled:opacity-60"
              >
                {loading ? 'Creating Account...' : 'Create Customer Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
