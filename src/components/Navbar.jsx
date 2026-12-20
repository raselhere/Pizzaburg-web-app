import React from 'react';
import { ShoppingBag, MapPin, PackageSearch, Flame, User, LogIn } from 'lucide-react';
import { formatPrice, isStoreCurrentlyOpen } from '../utils/format';

export default function Navbar({
  settings,
  cartCount,
  cartSubtotal,
  customer,
  onOpenCart,
  onOpenTracker,
  onOpenAuth,
  onOpenAccount
}) {
  const openStatus = isStoreCurrentlyOpen(settings);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DDD1] bg-[#FFFBF5]/95 backdrop-blur-md">
      {settings.announcement && (
        <div className="bg-[#171211] px-4 py-2 text-center text-xs font-medium text-amber-100 sm:text-sm">
          <span>{settings.announcement}</span>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <a href="#top" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D92323] text-white shadow-md shadow-red-600/20 transition-transform group-hover:scale-105">
            <Flame className="h-5 w-5 fill-amber-300 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-black tracking-tight text-[#171211]">
                {settings.storeName || 'PizzaBurg'}
              </span>
              <span
                className={`hidden items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline-flex ${
                  openStatus.open
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    openStatus.open ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {openStatus.label}
              </span>
            </div>
            <p className="flex items-center gap-1 text-xs text-[#6B5B53]">
              <MapPin className="h-3 w-3 text-[#D92323]" />
              {settings.branchName || 'Mirpur-2 Branch'}
            </p>
          </div>
        </a>

        {/* Navigation Links */}
        <nav className="hidden items-center gap-6 text-sm font-semibold text-[#433630] md:flex">
          <a href="#featured" className="transition-colors hover:text-[#D92323]">
            Signature Hits
          </a>
          <a href="#menu" className="transition-colors hover:text-[#D92323]">
            Full Menu
          </a>
          <a href="#location" className="transition-colors hover:text-[#D92323]">
            Visit &amp; Hours
          </a>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTracker}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D8CA] bg-white px-3 py-2 text-xs font-semibold text-[#3C2F2A] transition hover:border-[#D92323] hover:text-[#D92323] sm:text-sm"
          >
            <PackageSearch className="h-4 w-4" />
            <span className="hidden sm:inline">Track Order</span>
          </button>

          {customer ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D8CA] bg-white px-3 py-2 text-xs font-bold text-[#171211] transition hover:border-[#D92323] hover:text-[#D92323] sm:text-sm"
              title="My Account & Order History"
            >
              <User className="h-4 w-4 text-[#D92323]" />
              <span className="max-w-[90px] truncate">{customer.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D8CA] bg-white px-3 py-2 text-xs font-bold text-[#3C2F2A] transition hover:border-[#171211] hover:bg-[#171211] hover:text-white sm:text-sm"
            >
              <LogIn className="h-4 w-4" />
              <span>Log In</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex items-center gap-2 rounded-xl bg-[#D92323] px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-red-600/20 transition hover:bg-[#B81C1C] sm:px-4 sm:text-sm"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            {cartCount > 0 && (
              <span className="rounded-lg bg-amber-300 px-1.5 py-0.5 text-[11px] font-extrabold text-[#171211]">
                {cartCount} • {formatPrice(cartSubtotal)}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
