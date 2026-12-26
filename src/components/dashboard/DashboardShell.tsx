import React, { useState } from 'react';
import {
  Bell,
  Code2,
  CreditCard,
  History,
  Layers,
  LayoutGrid,
  LogOut,
  MailCheck,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import type {
  CurrencyCode,
  DashboardTab,
  DepositMethod,
  DepositRecord,
  PlatformId,
  ProviderStatusInfo,
  SmmOrder,
  SmmService,
  SupportTicket,
  TicketCategory,
  UserProfile,
} from '../../types';
import type { ParsedMassOrderRow } from '../../utils/smmLogic';
import { formatCurrency } from '../../utils/smmLogic';
import { NexusLogoMark } from '../BrandIcons';
import { NewOrderView } from './NewOrderView';
import { OrdersHistoryView } from './OrdersHistoryView';
import { MassOrderView } from './MassOrderView';
import { ServicesListView } from './ServicesListView';
import {
  AddFundsView,
  AffiliatesView,
  ApiDocsView,
  SettingsView,
  TicketsView,
} from './SecondaryViews';

interface DashboardShellProps {
  profile: UserProfile;
  services: SmmService[];
  servicesLoading: boolean;
  onRefreshServices: () => Promise<void>;
  orders: SmmOrder[];
  deposits: DepositRecord[];
  tickets: SupportTicket[];
  providerStatus: ProviderStatusInfo;
  isPreviewMode: boolean;
  emailNeedsVerification: boolean;
  initialPrefill?: {
    platform?: PlatformId;
    serviceId?: string;
    link?: string;
    quantity?: number;
  } | null;
  onClearPrefill: () => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  onPlaceOrder: (input: {
    service: SmmService;
    link: string;
    quantity: number;
  }) => Promise<boolean>;
  onPlaceMassOrders: (rows: ParsedMassOrderRow[]) => Promise<number>;
  onRefreshOrder: (order: SmmOrder) => Promise<void>;
  onRefillOrder: (order: SmmOrder) => Promise<void>;
  onCancelOrder: (order: SmmOrder) => Promise<void>;
  onAddFunds: (input: { amount: number; method: DepositMethod }) => Promise<boolean>;
  onCreateTicket: (input: {
    subject: string;
    category: TicketCategory;
    orderRef: string;
    message: string;
  }) => Promise<boolean>;
  onReplyTicket: (ticket: SupportTicket, replyText: string) => Promise<boolean>;
  onResolveTicket: (ticket: SupportTicket) => Promise<void>;
  onSaveSettings: (input: { displayName: string; currency: CurrencyCode }) => Promise<void>;
  onRotateApiKey: () => Promise<void>;
  onSendPasswordReset: (email: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

const NAV_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  promo?: boolean;
}> = [
  { id: 'new-order', label: 'New Order', icon: ShoppingCart },
  { id: 'mass-order', label: 'Mass Order', icon: Layers },
  { id: 'orders', label: 'Orders History', icon: History },
  { id: 'services', label: 'Services List', icon: LayoutGrid },
  { id: 'add-funds', label: 'Add Funds', icon: CreditCard, promo: true },
  { id: 'api-docs', label: 'API Documentation', icon: Code2 },
  { id: 'tickets', label: 'Support Tickets', icon: MessageSquare },
  { id: 'affiliates', label: 'Affiliates & Referrals', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const TAB_TITLES: Record<DashboardTab, { title: string; crumb: string }> = {
  'new-order': { title: 'Dashboard & New Order', crumb: 'New Order' },
  'mass-order': { title: 'Mass Order', crumb: 'Mass Order' },
  orders: { title: 'Orders History', crumb: 'Orders History' },
  services: { title: 'Services Catalog', crumb: 'Services List' },
  'add-funds': { title: 'Add Wallet Funds', crumb: 'Add Funds' },
  'api-docs': { title: 'API Documentation', crumb: 'API Docs' },
  tickets: { title: 'Support Tickets', crumb: 'Support' },
  affiliates: { title: 'Affiliates & Referrals', crumb: 'Affiliates' },
  settings: { title: 'Account Settings', crumb: 'Settings' },
};

export function DashboardShell(props: DashboardShellProps) {
  const { profile, orders, services } = props;
  const [activeTab, setActiveTab] = useState<DashboardTab>('new-order');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [prefill, setPrefill] = useState(props.initialPrefill || null);

  const currency = profile.currency || 'USD';
  const currentMeta = TAB_TITLES[activeTab];
  const initials = (profile.displayName || 'NX')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  function handleGlobalSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (globalSearch.trim()) {
      setActiveTab('services');
    }
  }

  function handleSelectServiceFromCatalog(service: SmmService) {
    setPrefill({
      platform: service.platform,
      serviceId: service.service,
      quantity: Math.max(service.min, Math.min(service.max, 1000)),
    });
    setActiveTab('new-order');
  }

  function selectTab(tab: DashboardTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0a101d] border-r border-slate-800/80">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/70">
        <button
          type="button"
          onClick={() => selectTab('new-order')}
          className="flex items-center gap-2.5 whitespace-nowrap"
        >
          <NexusLogoMark className="w-8 h-8" />
          <span className="font-display font-extrabold text-lg tracking-tight bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-400 bg-clip-text text-transparent">
            NEXUS SMM
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                active
                  ? 'nexus-cta-gradient text-white shadow-md shadow-purple-950/40'
                  : 'text-slate-300 hover:text-white hover:bg-[#131d33]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </span>
              {item.promo && !active && (
                <span className="text-[10px] font-mono font-bold text-emerald-400 tracking-wide">
                  +10%
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile Summary (matches Photo 2) */}
      <div className="p-3.5 border-t border-slate-800/80">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0e1628] border border-slate-800/90 p-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {profile.displayName} · {profile.vipTier}
              </p>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                Balance: {formatCurrency(profile.balance, currency)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={props.onLogout}
            aria-label="Sign out"
            title="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-slate-800/70 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080c16] text-slate-100 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close sidebar overlay"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-black/65 backdrop-blur-xs"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar (matches Photo 2) */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-[#0a101d]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-white truncate">
                {currentMeta.title}
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Home / {currentMeta.crumb}
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleGlobalSearchSubmit}
            className="hidden md:block flex-1 max-w-xs lg:max-w-sm"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                aria-label="Search services or IDs"
                placeholder="Search services, IDs..."
                className="w-full rounded-xl bg-[#11192c] border border-slate-800 pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </form>

          {/* Right Wallet & Account Cluster */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-3 rounded-xl bg-[#11192c] border border-slate-800 px-3 py-1.5">
              <div>
                <p className="text-[10px] text-slate-400 leading-none">Balance:</p>
                <p className="text-xs sm:text-sm font-mono font-bold text-white tabular-nums mt-0.5">
                  {formatCurrency(profile.balance, currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => selectTab('add-funds')}
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-110 px-2.5 py-1.5 text-xs font-bold text-[#04121d] whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Funds
              </button>
            </div>

            <div className="hidden xl:block text-right">
              <p className="text-[10px] text-slate-400 leading-none">Spent:</p>
              <p className="text-xs font-mono font-semibold text-white tabular-nums mt-0.5">
                {formatCurrency(profile.totalSpent, currency)}
              </p>
            </div>

            <div className="hidden xl:block text-right border-l border-slate-800 pl-3">
              <p className="text-[10px] text-slate-400 leading-none">VIP Status:</p>
              <p className="text-xs font-semibold text-cyan-300 mt-0.5">
                {profile.vipDiscountPct > 0
                  ? `${profile.vipDiscountPct}% Discount Active`
                  : 'Standard Tier'}
              </p>
            </div>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle panel notifications"
                className="relative p-2 rounded-xl bg-[#11192c] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 transition-colors"
              >
                <Bell className="w-4 h-4" />
                <span className="sr-only">3 updates</span>
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#11192d] border border-slate-700/90 shadow-2xl p-3.5 z-40 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white uppercase">Recent Activity</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 text-xs text-slate-300">
                    <p className="rounded-lg bg-[#0a101d] p-2.5">
                      NSBoostBD catalog synced ({services.length} services ready).
                    </p>
                    <p className="rounded-lg bg-[#0a101d] p-2.5">
                      USDT (TRC-20) deposits qualify for +10% bonus credit.
                    </p>
                    {orders[0] && (
                      <p className="rounded-lg bg-[#0a101d] p-2.5">
                        Latest Order #{orders[0].orderNumber}: {orders[0].status}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Preview Mode or Email Verification Banner */}
        {props.isPreviewMode && (
          <div className="bg-gradient-to-r from-cyan-950/80 via-indigo-950/80 to-purple-950/80 border-b border-cyan-500/30 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-cyan-100">
              Preview session active. Sign in with Email & Password to sync your real orders and
              wallet across devices.
            </span>
            <button
              type="button"
              onClick={() => props.onOpenAuth('signin')}
              className="rounded-lg bg-cyan-400 text-[#04121d] font-bold px-3 py-1 hover:brightness-110 whitespace-nowrap"
            >
              Sign In / Sync Account
            </button>
          </div>
        )}

        {props.emailNeedsVerification && (
          <div className="bg-amber-950/70 border-b border-amber-500/40 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-amber-100">
              <MailCheck className="w-4 h-4 text-amber-300 shrink-0" />
              Verify your email address to activate permanent Firestore cloud sync across devices.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={props.onResendVerification}
                className="rounded-lg border border-amber-400/50 px-3 py-1 text-amber-100 hover:bg-amber-500/20"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={props.onRefreshVerification}
                className="rounded-lg bg-amber-400 text-slate-950 font-bold px-3 py-1 hover:brightness-110"
              >
                I Verified — Sync Now
              </button>
            </div>
          </div>
        )}

        {/* Active Dashboard Tab Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {activeTab === 'new-order' && (
            <NewOrderView
              profile={profile}
              services={services}
              servicesLoading={props.servicesLoading}
              onRefreshServices={props.onRefreshServices}
              orders={orders}
              tickets={props.tickets}
              currency={currency}
              prefill={prefill}
              onClearPrefill={() => {
                setPrefill(null);
                props.onClearPrefill();
              }}
              onPlaceOrder={props.onPlaceOrder}
              onRefreshOrder={props.onRefreshOrder}
              onNavigateTab={selectTab}
            />
          )}

          {activeTab === 'mass-order' && (
            <MassOrderView
              profile={profile}
              services={services}
              currency={currency}
              onPlaceMassOrders={props.onPlaceMassOrders}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersHistoryView
              orders={orders}
              currency={currency}
              onRefreshOrder={props.onRefreshOrder}
              onRefillOrder={props.onRefillOrder}
              onCancelOrder={props.onCancelOrder}
              onGoToNewOrder={() => selectTab('new-order')}
            />
          )}

          {activeTab === 'services' && (
            <ServicesListView
              services={services}
              currency={currency}
              initialSearch={globalSearch}
              onSelectServiceForOrder={handleSelectServiceFromCatalog}
            />
          )}

          {activeTab === 'add-funds' && (
            <AddFundsView
              profile={profile}
              deposits={props.deposits}
              currency={currency}
              onAddFunds={props.onAddFunds}
            />
          )}

          {activeTab === 'api-docs' && (
            <ApiDocsView
              profile={profile}
              providerStatus={props.providerStatus}
              onRotateKey={props.onRotateApiKey}
            />
          )}

          {activeTab === 'tickets' && (
            <TicketsView
              tickets={props.tickets}
              onCreateTicket={props.onCreateTicket}
              onReplyTicket={props.onReplyTicket}
              onResolveTicket={props.onResolveTicket}
            />
          )}

          {activeTab === 'affiliates' && <AffiliatesView profile={profile} />}

          {activeTab === 'settings' && (
            <SettingsView
              profile={profile}
              isCloudSynced={!props.isPreviewMode && !props.emailNeedsVerification}
              onSaveSettings={props.onSaveSettings}
              onSendPasswordReset={props.onSendPasswordReset}
              onLogout={props.onLogout}
            />
          )}
        </main>
      </div>
    </div>
  );
}
