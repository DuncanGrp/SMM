import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Code2,
  CreditCard,
  ShieldCheck,
  Star,
  Zap,
} from 'lucide-react';
import type { CurrencyCode, PlatformId, SmmService } from '../types';
import { calculateOrderPricing, formatCurrency } from '../utils/smmLogic';
import { NexusLogoMark, PlatformIcon } from './BrandIcons';

interface LandingPageProps {
  services: SmmService[];
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onQuickOrderIntent: (payload: {
    platform: PlatformId;
    serviceId: string;
    link: string;
    quantity: number;
  }) => void;
  onEnterPreview: () => void;
}

const PLATFORMS_STRIP: PlatformId[] = [
  'Instagram',
  'TikTok',
  'YouTube',
  'Telegram',
  'Twitter/X',
  'Facebook',
  'Twitch',
  'Spotify',
];

const FAQ_ITEMS = [
  {
    q: 'How fast do orders start after submission?',
    a: 'Automated fulfillment via our NSBoostBD API starts within 0–10 minutes on most Instagram, TikTok, and Telegram services.',
  },
  {
    q: 'Does my account stay signed in and synced across devices?',
    a: 'Yes. Your email/password account uses persistent browser sessions and real-time cloud sync, keeping your balance, orders, and tickets updated everywhere.',
  },
  {
    q: 'Can agencies connect their own reseller store via API?',
    a: 'Every account includes a dedicated reseller API key and full cURL, Node.js, and Python documentation for services, mass orders, refills, and status checks.',
  },
];

export function LandingPage({
  services,
  currency,
  onChangeCurrency,
  onOpenAuth,
  onQuickOrderIntent,
  onEnterPreview,
}: LandingPageProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>('Instagram');
  const [link, setLink] = useState('');
  const [quantity, setQuantity] = useState(5000);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const platformServices = useMemo(() => {
    const filtered = services.filter(
      (s) => s.platform === selectedPlatform && s.type === 'Default'
    );
    if (filtered.length > 0) return filtered;
    const anyPlat = services.filter((s) => s.platform === selectedPlatform);
    return anyPlat.length > 0 ? anyPlat : services.slice(0, 8);
  }, [services, selectedPlatform]);

  const [selectedServiceId, setSelectedServiceId] = useState<string>('');

  const activeService = useMemo(
    () =>
      platformServices.find((s) => s.service === selectedServiceId) ||
      platformServices[0] ||
      services[0],
    [platformServices, selectedServiceId, services]
  );

  const pricing = useMemo(
    () => calculateOrderPricing(activeService?.rate || 0, quantity, 0),
    [activeService, quantity]
  );

  function handlePlatformSelect(platform: PlatformId) {
    setSelectedPlatform(platform);
    const nextList = services.filter((s) => s.platform === platform && s.type === 'Default');
    const fallbackList = nextList.length > 0 ? nextList : services.filter((s) => s.platform === platform);
    if (fallbackList[0]) {
      setSelectedServiceId(fallbackList[0].service);
      setQuantity((prev) => Math.max(fallbackList[0].min, Math.min(fallbackList[0].max, prev)));
    }
  }

  function handleQuickOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeService) return;
    onQuickOrderIntent({
      platform: selectedPlatform,
      serviceId: activeService.service,
      link: link.trim() || 'https://instagram.com/username',
      quantity,
    });
  }

  return (
    <div className="min-h-screen nexus-mesh-bg text-slate-100 relative overflow-x-hidden">
      {/* Subtle geometric constellation mesh backdrop matching Photo 1 */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 w-full h-[680px] opacity-25"
        viewBox="0 0 1440 680"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <g stroke="#38bdf8" strokeOpacity="0.28" strokeWidth="1">
          <path d="M60 120L190 210L110 340L260 410L140 540" />
          <path d="M190 210L340 160L260 410" />
          <path d="M1140 90L1280 180L1190 310L1360 390L1220 530" />
          <path d="M1280 180L1410 130L1360 390" />
          <path d="M1040 240L1190 310L1090 460" />
        </g>
        {[
          [60, 120],
          [190, 210],
          [110, 340],
          [260, 410],
          [340, 160],
          [1140, 90],
          [1280, 180],
          [1190, 310],
          [1360, 390],
          [1220, 530],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="3" fill={idx < 5 ? '#22d3ee' : '#c084fc'} opacity="0.65" />
        ))}
      </svg>

      {/* Top Navigation Bar */}
      <header className="relative z-20 border-b border-slate-800/70 bg-[#080c16]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <a href="#top" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <NexusLogoMark className="w-8 h-8" />
            <span className="font-display font-extrabold text-lg tracking-tight bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-400 bg-clip-text text-transparent">
              NEXUS SMM
            </span>
          </a>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#platforms" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Services
            </a>
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              API Docs
            </a>
            <a href="#quick-order" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Order Now
            </a>
            <button
              type="button"
              onClick={onEnterPreview}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Mass Order
            </button>
            <a href="#faq" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="landing-currency" className="sr-only">
              Currency
            </label>
            <select
              id="landing-currency"
              value={currency}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              className="hidden sm:block rounded-lg bg-[#10182a] border border-slate-700/80 px-2.5 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-cyan-400"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="BDT">BDT (৳)</option>
            </select>
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="rounded-lg border border-slate-700/90 bg-[#101728] hover:border-slate-500 px-4 py-2 text-xs sm:text-sm font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="nexus-cta-gradient rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <main id="top" className="relative z-10">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Hero Left */}
            <div className="lg:col-span-6 space-y-6">
              <h1 className="font-display font-extrabold tracking-tight leading-[1.08] text-[clamp(2rem,3.45vw,3.2rem)] uppercase">
                <span className="nexus-gradient-text sm:whitespace-nowrap">SUPERCHARGE YOUR</span>
                <br />
                <span className="nexus-gradient-text sm:whitespace-nowrap">SOCIAL PRESENCE</span>
              </h1>
              <p className="font-display text-xl sm:text-2xl font-semibold text-slate-100 leading-snug max-w-xl">
                The Ultimate SMM Panel for Instant Global Growth
              </p>
              <p className="text-base text-slate-300/90 leading-relaxed max-w-lg">
                Instant followers, likes, views, and engagement across 100+ platforms powered by
                the live NSBoostBD fulfillment network. Starting at just $0.02 per 1,000 with
                real-time synced accounts.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="nexus-cta-gradient rounded-xl px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Create Free Account
                </button>
                <button
                  type="button"
                  onClick={onEnterPreview}
                  className="rounded-xl border border-slate-700/90 bg-[#101829]/90 hover:border-cyan-400/60 hover:text-white px-6 py-3.5 text-sm font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  Browse Services
                </button>
              </div>

              <div className="pt-2 flex items-center gap-4">
                <div className="flex -space-x-2.5" aria-hidden="true">
                  {['AM', 'SK', 'DR'].map((initials, idx) => (
                    <div
                      key={initials}
                      className={`w-9 h-9 rounded-full border-2 border-[#080c16] flex items-center justify-center text-xs font-bold text-white ${
                        idx === 0
                          ? 'bg-gradient-to-br from-cyan-500 to-blue-600'
                          : idx === 1
                            ? 'bg-gradient-to-br from-indigo-500 to-purple-600'
                            : 'bg-gradient-to-br from-fuchsia-500 to-pink-600'
                      }`}
                    >
                      {initials}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400" aria-label="4.9 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Rated 4.9/5 by 50,000+ Creators & Agencies
                  </p>
                </div>
              </div>
            </div>

            {/* Hero Right: Interactive Quick Order Card (matches Photo 1) */}
            <div id="quick-order" className="lg:col-span-6 relative flex justify-center lg:justify-end">
              {/* Ambient glow behind card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-cyan-500/20 via-indigo-500/15 to-fuchsia-500/20 blur-2xl"
              />

              <div className="relative w-full max-w-[440px] lg:mr-8">
                {/* Floating Order Progress Card (top-right, clear of header text) */}
                <div className="hidden xl:block absolute -top-10 -right-8 z-20 rounded-xl bg-[#131d33]/95 border border-slate-700/80 px-4 py-2.5 shadow-xl shadow-black/50 w-52">
                  <div className="flex items-center justify-between text-xs font-semibold text-white">
                    <span className="font-mono">Order #842,910</span>
                    <span className="font-mono text-cyan-300">94%</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">Processing via NSBoostBD...</p>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-500" />
                  </div>
                </div>

                {/* Floating +248% Engagement Card (clear to the left of card border) */}
                <div className="hidden xl:block absolute bottom-20 -left-28 z-20 rounded-xl bg-[#121c31]/95 border border-cyan-500/30 px-3.5 py-2.5 shadow-xl shadow-black/50">
                  <p className="font-display font-bold text-base text-cyan-300 tabular-nums">+248%</p>
                  <p className="text-[11px] text-slate-400">Engagement</p>
                </div>

                {/* Floating Social Icons outside card edge */}
                <div className="hidden xl:flex absolute top-14 -left-12 z-20 w-10 h-10 rounded-xl bg-[#11192c] border border-slate-700/80 items-center justify-center shadow-lg -rotate-12">
                  <PlatformIcon platform="TikTok" className="w-5 h-5" />
                </div>
                <div className="hidden xl:flex absolute top-24 -right-12 z-20 w-10 h-10 rounded-xl bg-[#11192c] border border-slate-700/80 items-center justify-center shadow-lg rotate-12">
                  <PlatformIcon platform="YouTube" className="w-5 h-5" />
                </div>
                <div className="hidden xl:flex absolute bottom-28 -right-11 z-20 w-10 h-10 rounded-xl bg-[#11192c] border border-slate-700/80 items-center justify-center shadow-lg rotate-6">
                  <PlatformIcon platform="Instagram" className="w-5 h-5" />
                </div>
                <div className="hidden xl:flex absolute bottom-8 -right-9 z-20 w-9 h-9 rounded-xl bg-[#11192c] border border-slate-700/80 items-center justify-center shadow-lg -rotate-6">
                  <PlatformIcon platform="Telegram" className="w-5 h-5" />
                </div>

                {/* Main Quick Order Form Card */}
                <form
                  onSubmit={handleQuickOrderSubmit}
                  className="nexus-gradient-border relative z-10 p-6 sm:p-7 space-y-4 shadow-2xl shadow-black/60"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold tracking-wide text-white uppercase">
                      Quick Order
                    </h2>
                  </div>

                  <div>
                    <label
                      htmlFor="quick-platform"
                      className="block text-xs font-medium text-slate-400 mb-1.5"
                    >
                      Select Platform
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 pointer-events-none">
                        <PlatformIcon platform={selectedPlatform} className="w-4 h-4" />
                      </span>
                      <select
                        id="quick-platform"
                        value={selectedPlatform}
                        onChange={(e) => handlePlatformSelect(e.target.value as PlatformId)}
                        className="w-full rounded-xl bg-[#151f36] border border-slate-700/80 pl-9 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                      >
                        {PLATFORMS_STRIP.map((plat) => (
                          <option key={plat} value={plat}>
                            {plat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="quick-service"
                      className="block text-xs font-medium text-slate-400 mb-1.5"
                    >
                      Choose Service
                    </label>
                    <select
                      id="quick-service"
                      value={activeService?.service || ''}
                      onChange={(e) => setSelectedServiceId(e.target.value)}
                      className="w-full rounded-xl bg-[#151f36] border border-slate-700/80 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                    >
                      {platformServices.slice(0, 20).map((svc) => (
                        <option key={svc.service} value={svc.service}>
                          {svc.name} · {formatCurrency(svc.rate, currency)}/1k
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-7">
                      <label
                        htmlFor="quick-link"
                        className="block text-xs font-medium text-slate-400 mb-1.5"
                      >
                        Link / Username
                      </label>
                      <input
                        id="quick-link"
                        type="text"
                        value={link}
                        onChange={(e) => setLink(e.target.value)}
                        placeholder="instagram.com/username"
                        className="w-full rounded-xl bg-[#151f36] border border-slate-700/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div className="col-span-5">
                      <label
                        htmlFor="quick-qty"
                        className="block text-xs font-medium text-slate-400 mb-1.5"
                      >
                        Quantity
                      </label>
                      <input
                        id="quick-qty"
                        type="number"
                        min={activeService?.min || 50}
                        max={activeService?.max || 100000}
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 0))}
                        className="w-full rounded-xl bg-[#151f36] border border-slate-700/80 px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                    <span className="text-sm text-slate-300">Total Cost:</span>
                    <span className="font-display font-bold text-xl text-cyan-300 tabular-nums">
                      {formatCurrency(pricing.totalCharge, currency)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl py-3 px-4 text-sm font-bold text-[#04121d] bg-gradient-to-r from-cyan-300 via-cyan-400 to-sky-400 hover:brightness-110 transition shadow-lg shadow-cyan-500/25"
                  >
                    Place Order Now
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Platforms Bar */}
        <section
          id="platforms"
          className="border-y border-slate-800/70 bg-[#0b1120]/80 backdrop-blur-sm"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
            <span className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Supporting 100+ Major Platforms
            </span>
            <div className="h-4 w-px bg-slate-700 hidden md:block" aria-hidden="true" />
            {PLATFORMS_STRIP.map((platform) => (
              <button
                key={platform}
                type="button"
                onClick={() => handlePlatformSelect(platform)}
                className={`inline-flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  selectedPlatform === platform
                    ? 'text-cyan-300'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <PlatformIcon platform={platform} className="w-4 h-4" />
                <span>{platform === 'Twitter/X' ? 'X' : platform}</span>
              </button>
            ))}
          </div>
        </section>

        {/* 4-Column KPI Row (matches Photo 1) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {[
              { value: '14.2M+', label: 'Orders Completed' },
              { value: '85K+', label: 'Active Users' },
              { value: '0.04s', label: 'Average Start Time' },
              { value: '24/7/365', label: 'Live Support' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="nexus-gradient-border px-5 py-6 text-center"
              >
                <p className="font-display font-extrabold text-2xl sm:text-3xl nexus-gradient-text tabular-nums">
                  {stat.value}
                </p>
                <p className="text-xs sm:text-sm text-slate-400 mt-1.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Why Creators Choose Nexus SMM */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-center text-white mb-10">
            Why Creators Choose Nexus SMM
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Zap,
                title: 'Lightning-Fast Delivery',
                body: 'Automated fulfillment connects directly to NSBoostBD so your campaigns begin moving within minutes of checkout.',
              },
              {
                icon: Code2,
                title: 'Developer API',
                body: 'Clean REST integration for agencies and resellers with mass orders, status webhooks, and 99.9% uptime.',
              },
              {
                icon: CreditCard,
                title: 'Synced Cloud Wallet',
                body: 'Your email/password account stays signed in and syncs orders, balances, deposits, and tickets across every device.',
              },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="nexus-card p-6 flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-400/30 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-cyan-300" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-base text-white">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{feature.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="font-display text-2xl font-bold text-center text-white mb-6">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={item.q} className="nexus-card overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 text-sm font-semibold text-white hover:bg-slate-800/40 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-cyan-300' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-300 leading-relaxed border-t border-slate-800/70 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/70 bg-[#070b14] mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>© 2026 Nexus SMM. Synced Cloud Panel · NSBoostBD API Integration.</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="hover:text-white transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="hover:text-white transition-colors"
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={onEnterPreview}
              className="hover:text-white transition-colors"
            >
              Dashboard Preview
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
