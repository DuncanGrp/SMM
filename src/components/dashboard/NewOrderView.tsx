import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Headphones,
  Megaphone,
  RefreshCw,
  ShoppingCart,
  Wallet,
  Zap,
} from 'lucide-react';
import type {
  CurrencyCode,
  DashboardTab,
  PlatformId,
  SmmOrder,
  SmmService,
  SupportTicket,
  UserProfile,
} from '../../types';
import {
  calculateOrderPricing,
  formatCurrency,
  validateOrderInput,
} from '../../utils/smmLogic';
import { PlatformIcon } from '../BrandIcons';

interface NewOrderViewProps {
  profile: UserProfile;
  services: SmmService[];
  servicesLoading?: boolean;
  onRefreshServices?: () => Promise<void>;
  orders: SmmOrder[];
  tickets: SupportTicket[];
  currency: CurrencyCode;
  prefill?: {
    platform?: PlatformId;
    serviceId?: string;
    link?: string;
    quantity?: number;
  } | null;
  onClearPrefill: () => void;
  onPlaceOrder: (input: {
    service: SmmService;
    link: string;
    quantity: number;
  }) => Promise<boolean>;
  onRefreshOrder: (order: SmmOrder) => Promise<void>;
  onNavigateTab: (tab: DashboardTab) => void;
}

const ORDER_PLATFORMS: PlatformId[] = [
  'Instagram',
  'TikTok',
  'YouTube',
  'Telegram',
  'Twitter/X',
  'Facebook',
];

const ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    accent: 'text-amber-300',
    tag: 'PRICE DROP',
    text: 'TikTok Views price dropped to $0.02/1k!',
  },
  {
    id: 'ann-2',
    accent: 'text-cyan-300',
    tag: 'BONUS',
    text: 'USDT & Crypto deposits get +10% BONUS this week',
  },
  {
    id: 'ann-3',
    accent: 'text-fuchsia-300',
    tag: 'UPDATE',
    text: 'System update: Super-fast Instagram Likes restored',
  },
];

export function NewOrderView({
  profile,
  services,
  servicesLoading = false,
  onRefreshServices,
  orders,
  tickets,
  currency,
  prefill,
  onClearPrefill,
  onPlaceOrder,
  onRefreshOrder,
  onNavigateTab,
}: NewOrderViewProps) {
  const [platform, setPlatform] = useState<PlatformId>(prefill?.platform || 'Instagram');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(prefill?.serviceId || '');
  const [link, setLink] = useState<string>(prefill?.link || '');
  const [quantityStr, setQuantityStr] = useState<string>(
    String(prefill?.quantity || 1000)
  );
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);

  useEffect(() => {
    if (!prefill || services.length === 0) return;
    if (prefill.serviceId) {
      const match = services.find((s) => s.service === prefill.serviceId);
      if (match) {
        setPlatform(
          ORDER_PLATFORMS.includes(match.platform) ? match.platform : 'Instagram'
        );
        setSelectedCategory(match.category);
        setSelectedServiceId(match.service);
      }
    } else if (prefill.platform) {
      setPlatform(prefill.platform);
    }
    if (prefill.link) setLink(prefill.link);
    if (prefill.quantity) setQuantityStr(String(prefill.quantity));
    onClearPrefill();
  }, [prefill, services, onClearPrefill]);

  // Clear stale service IDs whenever live catalog finishes loading
  useEffect(() => {
    if (services.length === 0) return;
    if (selectedServiceId && !services.some((s) => s.service === selectedServiceId)) {
      setSelectedServiceId('');
      setSelectedCategory('');
    }
  }, [services, selectedServiceId]);

  const platformServices = useMemo(() => {
    const standard = services.filter((s) => s.platform === platform && s.type === 'Default');
    if (standard.length > 0) return standard;
    const exact = services.filter((s) => s.platform === platform);
    return exact.length > 0 ? exact : services;
  }, [services, platform]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const svc of platformServices) {
      set.add(svc.category);
    }
    return Array.from(set);
  }, [platformServices]);

  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : categories[0] || '';

  const categoryServices = useMemo(
    () => platformServices.filter((s) => s.category === activeCategory),
    [platformServices, activeCategory]
  );

  const activeService = useMemo(
    () =>
      categoryServices.find((s) => s.service === selectedServiceId) ||
      categoryServices[0] ||
      platformServices[0],
    [categoryServices, selectedServiceId, platformServices]
  );

  const numericQty = Math.max(0, Math.floor(Number(quantityStr) || 0));
  const pricing = useMemo(
    () =>
      calculateOrderPricing(
        activeService?.rate || 0,
        numericQty,
        profile.vipDiscountPct
      ),
    [activeService, numericQty, profile.vipDiscountPct]
  );

  const processingCount = useMemo(
    () =>
      orders.filter((o) => o.status === 'In Progress' || o.status === 'Processing' || o.status === 'Pending')
        .length,
    [orders]
  );

  const openTicketsCount = useMemo(
    () => tickets.filter((t) => t.status !== 'Resolved').length,
    [tickets]
  );

  function handlePlatformChange(nextPlatform: PlatformId) {
    setPlatform(nextPlatform);
    setFormErrors([]);
    const list = services.filter((s) => s.platform === nextPlatform);
    if (list[0]) {
      setSelectedCategory(list[0].category);
      setSelectedServiceId(list[0].service);
      setQuantityStr(String(Math.max(list[0].min, Math.min(list[0].max, 1000))));
    }
  }

  function handleCategoryChange(cat: string) {
    setSelectedCategory(cat);
    const list = platformServices.filter((s) => s.category === cat);
    if (list[0]) {
      setSelectedServiceId(list[0].service);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validation = validateOrderInput(
      activeService,
      link,
      numericQty,
      profile.balance,
      profile.vipDiscountPct
    );
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }

    setFormErrors([]);
    setSubmitting(true);
    try {
      const ok = await onPlaceOrder({
        service: activeService,
        link: link.trim(),
        quantity: numericQty,
      });
      if (ok) {
        setLink('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickRefresh(order: SmmOrder) {
    setRefreshingId(order.id);
    try {
      await onRefreshOrder(order);
    } finally {
      setRefreshingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top 3 Gradient-Bordered KPI Cards (matches Photo 2) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="nexus-gradient-border p-4 text-left group hover:brightness-105 transition"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-300">
              <span className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
                <ShoppingCart className="w-4 h-4" />
              </span>
              <span>Total Orders</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 transition-colors" />
          </div>
          <p className="font-display text-2xl font-bold text-white tabular-nums">
            {profile.totalOrders.toLocaleString()} Orders
          </p>
          <p className="text-xs text-slate-400 mt-1">
            <span className="text-emerald-400 font-medium">+12%</span> this week,{' '}
            {processingCount} currently processing
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('add-funds')}
          className="nexus-gradient-border p-4 text-left group hover:brightness-105 transition"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-300">
              <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                <Wallet className="w-4 h-4" />
              </span>
              <span>Account Balance</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 transition-colors" />
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="font-display text-2xl font-bold text-white tabular-nums">
                {formatCurrency(profile.balance, currency)}{' '}
                <span className="text-sm font-semibold text-slate-300">{currency}</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">Synced real-time wallet</p>
            </div>
            <svg viewBox="0 0 96 34" className="w-24 h-8 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="bal-stroke" x1="0" y1="0" x2="96" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="100%" stopColor="#c084fc" />
                </linearGradient>
                <linearGradient id="bal-fill" x1="0" y1="0" x2="0" y2="34" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M2 27 C16 25, 24 28, 36 18 C48 9, 58 21, 70 11 C80 4, 88 7, 94 4 L94 34 L2 34 Z"
                fill="url(#bal-fill)"
              />
              <path
                d="M2 27 C16 25, 24 28, 36 18 C48 9, 58 21, 70 11 C80 4, 88 7, 94 4"
                stroke="url(#bal-stroke)"
                strokeWidth="2.2"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('tickets')}
          className="nexus-gradient-border p-4 text-left group hover:brightness-105 transition"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-300">
              <span className="w-7 h-7 rounded-lg bg-purple-500/15 border border-purple-400/30 flex items-center justify-center text-purple-300">
                <Headphones className="w-4 h-4" />
              </span>
              <span>Active Support Tickets</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 transition-colors" />
          </div>
          <p className="font-display text-2xl font-bold text-white tabular-nums">
            {openTicketsCount} Open
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {openTicketsCount === 0
              ? 'All resolved · 24/7 support ready'
              : 'Support team reviewing your request'}
          </p>
        </button>
      </div>

      {/* Main 2-Column Workspace Grid (matches Photo 2) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: NEW ORDER Form */}
        <section className="xl:col-span-7 nexus-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-cyan-300" />
              <h2 className="font-display text-sm sm:text-base font-bold tracking-wide text-white uppercase">
                New Order
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-slate-400">
                {servicesLoading
                  ? 'Syncing NSBoostBD...'
                  : `${services.length.toLocaleString()} Live Services`}
              </span>
              {onRefreshServices && (
                <button
                  type="button"
                  onClick={() => void onRefreshServices()}
                  disabled={servicesLoading}
                  aria-label="Refresh live NSBoostBD services"
                  title="Refresh live services"
                  className="p-1.5 rounded-lg bg-[#0b1120] border border-slate-800 text-slate-400 hover:text-cyan-300 hover:border-cyan-400/50 transition-colors disabled:opacity-40"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${servicesLoading ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
          </div>

          {/* Platform Selector Tabs — single crisp horizontal row on desktop */}
          <div className="flex flex-wrap gap-1.5 mb-4" role="tablist" aria-label="Select social platform">
            {ORDER_PLATFORMS.map((plat) => {
              const active = plat === platform;
              return (
                <button
                  key={plat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handlePlatformChange(plat)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#1a2238] text-white border border-cyan-400/70 shadow-sm shadow-cyan-500/20'
                      : 'bg-[#0c1222] text-slate-300 border border-slate-800 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  <PlatformIcon platform={plat} className="w-3.5 h-3.5" />
                  <span>{plat}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="order-category" className="block text-xs font-medium text-slate-400 mb-1.5">
                Category
              </label>
              <select
                id="order-category"
                value={activeCategory}
                disabled={servicesLoading || categories.length === 0}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 disabled:opacity-60"
              >
                {categories.length === 0 ? (
                  <option value="">Loading live NSBoostBD categories...</option>
                ) : (
                  categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label htmlFor="order-service" className="block text-xs font-medium text-slate-400 mb-1.5">
                Service
              </label>
              <select
                id="order-service"
                value={activeService?.service || ''}
                disabled={servicesLoading || categoryServices.length === 0}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 disabled:opacity-60"
              >
                {categoryServices.length === 0 ? (
                  <option value="">Loading live NSBoostBD services...</option>
                ) : (
                  categoryServices.map((svc) => (
                    <option key={svc.service} value={svc.service}>
                      [ID #{svc.service}] {svc.name} · {formatCurrency(svc.rate, currency)} / 1,000
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8">
                <label htmlFor="order-link" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Link / Username
                </label>
                <input
                  id="order-link"
                  type="text"
                  value={link}
                  onChange={(e) => {
                    setLink(e.target.value);
                    if (formErrors.length) setFormErrors([]);
                  }}
                  placeholder="https://instagram.com/alex_creatives"
                  className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="order-quantity" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Quantity
                </label>
                <input
                  id="order-quantity"
                  type="number"
                  min={activeService?.min || 10}
                  max={activeService?.max || 1000000}
                  value={quantityStr}
                  onChange={(e) => {
                    setQuantityStr(e.target.value);
                    if (formErrors.length) setFormErrors([]);
                  }}
                  className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {/* Service Specs Strip */}
            {activeService && (
              <div className="rounded-xl bg-[#0c1324] border border-slate-800/90 px-4 py-2.5 text-xs text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                  <Zap className="w-3.5 h-3.5" />
                  Estimated Start: {activeService.averageTime}
                </span>
                <span className="text-slate-600">|</span>
                <span>Speed: {activeService.speed}</span>
                <span className="text-slate-600">|</span>
                <span>Guarantee: {activeService.guarantee}</span>
                <span className="text-slate-600">|</span>
                <span className="font-mono tabular-nums">
                  Min: {activeService.min.toLocaleString()} / Max: {activeService.max.toLocaleString()}
                </span>
              </div>
            )}

            {/* Validation Errors */}
            {formErrors.length > 0 && (
              <div
                role="alert"
                className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 space-y-1"
              >
                {formErrors.map((err) => (
                  <p key={err}>{err}</p>
                ))}
              </div>
            )}

            {/* Price Breakdown */}
            <div className="rounded-xl bg-[#0c1324] border border-slate-800/90 p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between text-slate-300">
                <span>Regular Price:</span>
                <span className="font-mono tabular-nums text-white">
                  {formatCurrency(pricing.regularPrice, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between text-emerald-400">
                <span>
                  {profile.vipTier} Discount ({profile.vipDiscountPct}%):
                </span>
                <span className="font-mono tabular-nums">
                  -{formatCurrency(pricing.discountAmount, currency)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between font-semibold text-base text-white">
                <span>Total Charge:</span>
                <span className="font-mono tabular-nums text-cyan-300">
                  {formatCurrency(pricing.totalCharge, currency)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || servicesLoading || !activeService}
              className="w-full nexus-cta-gradient rounded-xl py-3.5 px-5 text-sm font-bold tracking-wide uppercase text-white disabled:opacity-50"
            >
              {servicesLoading
                ? 'Loading Live Services...'
                : submitting
                  ? 'Submitting Order...'
                  : 'Submit Order'}
            </button>

            <p className="text-center text-xs text-slate-500">
              Ensure target profile or post is public. Average delivery starts automatically.
            </p>
          </form>
        </section>

        {/* Right Column: Recent Orders + Panel Announcements */}
        <div className="xl:col-span-5 space-y-6">
          <section className="nexus-card p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-300" />
                <h2 className="font-display text-sm font-bold tracking-wide text-white uppercase">
                  Recent Orders & Status
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors"
              >
                View All
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm text-slate-300 font-medium">No orders placed yet</p>
                <p className="text-xs text-slate-500">
                  Submit your first campaign on the left to see real-time synced status updates here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/90 text-xs text-slate-400">
                      <th className="py-2.5 pr-2 font-medium">Order</th>
                      <th className="py-2.5 px-2 font-medium">Service</th>
                      <th className="py-2.5 px-2 font-medium text-right">Qty</th>
                      <th className="py-2.5 pl-2 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs sm:text-sm">
                    {orders.slice(0, 5).map((order) => {
                      const delivered = Math.max(0, order.quantity - order.remains);
                      return (
                        <tr key={order.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 pr-2 font-mono text-xs text-slate-300 whitespace-nowrap">
                            #{order.orderNumber}
                          </td>
                          <td className="py-3 px-2 text-slate-100 max-w-[155px] truncate" title={order.serviceName}>
                            {order.serviceName}
                          </td>
                          <td className="py-3 px-2 font-mono tabular-nums text-right text-slate-200 whitespace-nowrap">
                            {order.quantity.toLocaleString()}
                          </td>
                          <td className="py-3 pl-2 text-right whitespace-nowrap">
                            <div className="inline-flex flex-col items-end gap-0.5">
                              <div className="inline-flex items-center gap-1.5">
                                <span
                                  className={`text-xs font-semibold ${
                                    order.status === 'Completed'
                                      ? 'text-emerald-400'
                                      : order.status === 'Canceled'
                                        ? 'text-rose-400'
                                        : 'text-sky-400'
                                  }`}
                                >
                                  {order.status}
                                </span>
                                {order.status !== 'Completed' && order.status !== 'Canceled' && (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickRefresh(order)}
                                    disabled={refreshingId === order.id}
                                    aria-label={`Sync status for order ${order.orderNumber}`}
                                    className="p-1 rounded text-slate-400 hover:text-cyan-300 transition-colors"
                                  >
                                    <RefreshCw
                                      className={`w-3 h-3 ${
                                        refreshingId === order.id ? 'animate-spin text-cyan-300' : ''
                                      }`}
                                    />
                                  </button>
                                )}
                              </div>
                              {order.status === 'In Progress' && order.remains > 0 && (
                                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                                  {delivered.toLocaleString()}/{order.quantity.toLocaleString()}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="nexus-card p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Megaphone className="w-4 h-4 text-fuchsia-300" />
              <h2 className="font-display text-sm font-bold tracking-wide text-white uppercase">
                Panel Announcements
              </h2>
            </div>
            <div className="space-y-2.5">
              {ANNOUNCEMENTS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#0b1120] border border-slate-800/80 px-4 py-3 text-xs sm:text-sm text-slate-200 flex items-baseline gap-2.5"
                >
                  <span className={`font-mono text-[11px] font-semibold shrink-0 ${item.accent}`}>
                    {item.tag}
                  </span>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
