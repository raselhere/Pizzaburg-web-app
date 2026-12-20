import React from 'react';
import { ArrowRight, Clock, MapPin, PhoneCall, Sparkles, Star } from 'lucide-react';

export default function HeroSection({ settings, onTrackClick }) {
  return (
    <section id="top" className="relative overflow-hidden bg-[#171211] text-white">
      {/* Subtle warm radial glow */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#D92323]/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-amber-500/15 blur-3xl" />

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mirpur-2&apos;s Favorite Pizza &amp; Burger Fusion Kitchen</span>
          </div>

          <h1 className="font-display text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Molten Cheese.{' '}
            <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-[#F87171] bg-clip-text text-transparent">
              Fiery Naga.
            </span>{' '}
            Loaded Crusts.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-stone-300 sm:text-lg">
            {settings.tagline ||
              'From overflowing Cheese Volcano Burgers and Tongue Slayer Naga heat to Mostakimer Chaap & Tender Beef Pizzas — freshly baked and delivered hot across Mirpur.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#menu"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#D92323] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/30 transition hover:bg-[#B81C1C]"
            >
              Order From Menu
              <ArrowRight className="h-4 w-4" />
            </a>

            <a
              href={settings.mapUrl || 'https://maps.app.goo.gl/K9o8LVm4Egn6fqmF8'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              <MapPin className="h-4 w-4 text-amber-300" />
              Directions (Mirpur-2)
            </a>

            <button
              type="button"
              onClick={onTrackClick}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 px-4 py-3.5 text-sm font-medium text-stone-200 transition hover:border-amber-300/60 hover:text-amber-300"
            >
              Track Existing Order
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:max-w-lg">
            <div>
              <div className="flex items-center gap-1 text-lg font-extrabold text-amber-300">
                <Star className="h-4 w-4 fill-amber-300" />
                <span>4.5</span>
              </div>
              <p className="text-xs text-stone-400">2,400+ Local Ratings</p>
            </div>
            <div>
              <div className="flex items-center gap-1 text-lg font-extrabold text-white">
                <Clock className="h-4 w-4 text-[#F87171]" />
                <span>30–40m</span>
              </div>
              <p className="text-xs text-stone-400">Hot Mirpur Delivery</p>
            </div>
            <div>
              <div className="flex items-center gap-1 text-lg font-extrabold text-emerald-300">
                <PhoneCall className="h-4 w-4" />
                <span className="truncate text-sm sm:text-base">{settings.phone || '01404-461200'}</span>
              </div>
              <p className="text-xs text-stone-400">Direct Hotline</p>
            </div>
          </div>
        </div>

        {/* Hero Photo Card */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#241B19] shadow-2xl">
            <img
              src="/images/hero-feast.jpg"
              alt="PizzaBurg signature loaded pizza and double cheese burger feast"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171211]/90 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
              <div className="rounded-2xl bg-[#171211]/85 px-4 py-2.5 backdrop-blur-md border border-white/10">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  House Favorite Combo
                </p>
                <p className="font-display text-base font-bold text-white">
                  Tender Beef Pizza + Cheese Volcano Burger
                </p>
              </div>
              <span className="rounded-xl bg-[#D92323] px-3.5 py-2 text-xs font-extrabold text-white shadow-lg">
                100% Halal Kitchen
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
