import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  CreditCard,
  KeyRound,
  LogOut,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type {
  CurrencyCode,
  DepositMethod,
  DepositRecord,
  ProviderStatusInfo,
  SupportTicket,
  TicketCategory,
  UserProfile,
} from '../../types';
import { formatCurrency } from '../../utils/smmLogic';

/* ===================== ADD FUNDS VIEW ===================== */
export function AddFundsView({
  profile,
  deposits,
  currency,
  onAddFunds,
}: {
  profile: UserProfile;
  deposits: DepositRecord[];
  currency: CurrencyCode;
  onAddFunds: (input: { amount: number; method: DepositMethod }) => Promise<boolean>;
}) {
  const [method, setMethod] = useState<DepositMethod>('USDT (TRC-20)');
  const [amountStr, setAmountStr] = useState('100');
  const [submitting, setSubmitting] = useState(false);

  const numericAmount = Math.max(0, Number(amountStr) || 0);
  const bonus = method === 'USDT (TRC-20)' ? Math.round(numericAmount * 0.1 * 100) / 100 : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onAddFunds({ amount: numericAmount, method });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <section className="xl:col-span-7 nexus-card p-5 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-cyan-300" />
            <h2 className="font-display text-base font-bold text-white uppercase">
              Add Wallet Funds
            </h2>
          </div>
          <span className="text-xs font-medium text-emerald-400">USDT +10% Promo Active</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <p className="text-xs font-medium text-slate-400 mb-2">Select Payment Method</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { id: 'USDT (TRC-20)', note: '+10% Instant Bonus · Zero Fees' },
                  { id: 'Credit / Debit Card', note: 'Visa, Mastercard, Apple Pay' },
                  { id: 'PayPal', note: 'Instant Verified Checkout' },
                  { id: 'Bank Transfer', note: 'SWIFT / SEPA Agency Wire' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMethod(item.id)}
                  className={`rounded-xl p-3.5 text-left border transition-all ${
                    method === item.id
                      ? 'bg-[#162139] border-cyan-400/70 text-white'
                      : 'bg-[#0b1120] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <p className="text-sm font-semibold text-white">{item.id}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{item.note}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="deposit-amount" className="block text-xs font-medium text-slate-400 mb-1.5">
              Amount (USD)
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {[25, 50, 100, 250, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountStr(String(preset))}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                    Number(amountStr) === preset
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-[#0b1120] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>
            <input
              id="deposit-amount"
              type="number"
              min={5}
              max={100000}
              step="0.01"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-4 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="rounded-xl bg-[#0c1324] border border-slate-800 p-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Deposit Amount</span>
              <span className="font-mono tabular-nums text-white">
                {formatCurrency(numericAmount, currency)}
              </span>
            </div>
            <div className="flex justify-between text-emerald-400">
              <span>Promo Bonus</span>
              <span className="font-mono tabular-nums">+{formatCurrency(bonus, currency)}</span>
            </div>
            <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-white">
              <span>Total Wallet Credit</span>
              <span className="font-mono tabular-nums text-cyan-300">
                {formatCurrency(numericAmount + bonus, currency)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || numericAmount < 5}
            className="w-full nexus-cta-gradient rounded-xl py-3.5 px-5 text-sm font-bold uppercase text-white disabled:opacity-50"
          >
            {submitting ? 'Crediting Wallet...' : `Add ${formatCurrency(numericAmount + bonus, currency)} Now`}
          </button>
        </form>
      </section>

      <section className="xl:col-span-5 nexus-card p-5 sm:p-6">
        <h3 className="font-display text-sm font-bold text-white uppercase mb-4">
          Synced Deposit History
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Current Wallet Balance:{' '}
          <strong className="font-mono text-cyan-300">
            {formatCurrency(profile.balance, currency)}
          </strong>
        </p>

        {deposits.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">No deposits recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {deposits.map((dep) => (
              <div
                key={dep.id}
                className="rounded-xl bg-[#0b1120] border border-slate-800/80 p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{dep.method}</p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {dep.reference} · {new Date(dep.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                    +{formatCurrency(dep.amount + dep.bonusAmount, currency)}
                  </p>
                  {dep.bonusAmount > 0 && (
                    <p className="text-[11px] text-cyan-300 font-mono">
                      Incl. {formatCurrency(dep.bonusAmount, currency)} bonus
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ===================== API DOCUMENTATION VIEW ===================== */
export function ApiDocsView({
  profile,
  providerStatus,
  onRotateKey,
}: {
  profile: UserProfile;
  providerStatus: ProviderStatusInfo;
  onRotateKey: () => Promise<void>;
}) {
  const [lang, setLang] = useState<'curl' | 'js' | 'python'>('curl');
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-nexus-panel.app';

  const snippets: Record<'curl' | 'js' | 'python', string> = {
    curl: `curl -X POST "${origin}/api/smm/order" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <FIREBASE_ID_TOKEN>" \\
  -d '{"service":"482","link":"https://instagram.com/alex_creatives","quantity":1000}'`,
    js: `const res = await fetch('${origin}/api/smm/order', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + idToken,
  },
  body: JSON.stringify({
    service: '482',
    link: 'https://instagram.com/alex_creatives',
    quantity: 1000,
  }),
});
const data = await res.json();`,
    python: `import requests

resp = requests.post(
    "${origin}/api/smm/order",
    headers={"Authorization": f"Bearer {id_token}"},
    json={
        "service": "482",
        "link": "https://instagram.com/alex_creatives",
        "quantity": 1000,
    },
)
print(resp.json())`,
  };

  function copyKey() {
    void navigator.clipboard.writeText(profile.resellerApiKey);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="nexus-gradient-border p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-cyan-300" />
            <h2 className="font-display text-base font-bold text-white uppercase">
              Your Reseller API Key
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Use this personal reseller key for automated panel integrations. Synced to your Nexus
            account.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-xl bg-[#090e1a] border border-slate-800 px-3.5 py-2.5 text-xs font-mono text-cyan-200 truncate">
              {profile.resellerApiKey}
            </code>
            <button
              type="button"
              onClick={copyKey}
              aria-label="Copy reseller API key"
              className="px-3.5 py-2.5 rounded-xl bg-[#121c33] border border-slate-700 hover:border-cyan-400 text-xs font-medium text-white inline-flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={onRotateKey}
              aria-label="Generate new reseller API key"
              className="px-3.5 py-2.5 rounded-xl bg-[#121c33] border border-slate-700 hover:border-purple-400 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Rotate
            </button>
          </div>
        </section>

        <section className="nexus-card p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-white uppercase">
              NSBoostBD Upstream Gateway
            </h2>
          </div>
          <div className="space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between py-1.5 border-b border-slate-800/80">
              <span className="text-slate-400">Provider Endpoint</span>
              <span className="font-mono text-slate-200">{providerStatus.providerUrl}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800/80">
              <span className="text-slate-400">Server Secret Status</span>
              <span
                className={`font-semibold ${
                  providerStatus.liveConfigured ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {providerStatus.liveConfigured
                  ? 'Live Key Active on Server'
                  : 'Set SMM_API_KEY in Secrets'}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Provider Wallet Balance</span>
              <span className="font-mono text-cyan-300">
                {providerStatus.providerBalance
                  ? `${providerStatus.providerBalance} ${providerStatus.providerCurrency || 'USD'}`
                  : 'Synced once secret is configured'}
              </span>
            </div>
          </div>
        </section>
      </div>

      <section className="nexus-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-purple-300" />
            <h3 className="font-display text-base font-bold text-white uppercase">
              REST API Quickstart
            </h3>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0b1120] border border-slate-800">
            {(['curl', 'js', 'python'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setLang(item)}
                className={`px-3 py-1 rounded-md text-xs font-medium uppercase ${
                  lang === item
                    ? 'bg-cyan-500/25 text-cyan-200'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <pre className="rounded-xl bg-[#070b14] border border-slate-800 p-4 text-xs font-mono text-cyan-100 overflow-x-auto leading-relaxed">
          {snippets[lang]}
        </pre>

        <div className="grid sm:grid-cols-3 gap-3 pt-2 text-xs">
          {[
            { method: 'GET', route: '/api/smm/services', desc: 'Fetch normalized NSBoostBD service catalog' },
            { method: 'POST', route: '/api/smm/order', desc: 'Submit single or mass order via server proxy' },
            { method: 'POST', route: '/api/smm/order-status', desc: 'Sync live start count, remains, and status' },
          ].map((ep) => (
            <div key={ep.route} className="rounded-xl bg-[#0b1120] border border-slate-800 p-3.5">
              <p className="font-mono font-semibold text-cyan-300">
                {ep.method} {ep.route}
              </p>
              <p className="text-slate-400 mt-1">{ep.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ===================== SUPPORT TICKETS VIEW ===================== */
export function TicketsView({
  tickets,
  onCreateTicket,
  onReplyTicket,
  onResolveTicket,
}: {
  tickets: SupportTicket[];
  onCreateTicket: (input: {
    subject: string;
    category: TicketCategory;
    orderRef: string;
    message: string;
  }) => Promise<boolean>;
  onReplyTicket: (ticket: SupportTicket, replyText: string) => Promise<boolean>;
  onResolveTicket: (ticket: SupportTicket) => Promise<void>;
}) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Order Issue');
  const [orderRef, setOrderRef] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await onCreateTicket({ subject, category, orderRef, message });
      if (ok) {
        setSubject('');
        setOrderRef('');
        setMessage('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply(ticket: SupportTicket) {
    const draft = replyDrafts[ticket.id] || '';
    if (!draft.trim()) return;
    const ok = await onReplyTicket(ticket, draft);
    if (ok) {
      setReplyDrafts((prev) => ({ ...prev, [ticket.id]: '' }));
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <section className="xl:col-span-5 nexus-card p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare className="w-4 h-4 text-cyan-300" />
          <h2 className="font-display text-base font-bold text-white uppercase">
            Open Support Ticket
          </h2>
        </div>

        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="ticket-subject" className="block text-xs font-medium text-slate-400 mb-1.5">
              Subject
            </label>
            <input
              id="ticket-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Refill request or order question"
              className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ticket-category" className="block text-xs font-medium text-slate-400 mb-1.5">
                Category
              </label>
              <select
                id="ticket-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="Order Issue">Order Issue</option>
                <option value="Refill Request">Refill Request</option>
                <option value="Payment / Funds">Payment / Funds</option>
                <option value="API Support">API Support</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label htmlFor="ticket-order" className="block text-xs font-medium text-slate-400 mb-1.5">
                Order ID (Optional)
              </label>
              <input
                id="ticket-order"
                type="text"
                value={orderRef}
                onChange={(e) => setOrderRef(e.target.value)}
                placeholder="#842910"
                className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ticket-message" className="block text-xs font-medium text-slate-400 mb-1.5">
              Message
            </label>
            <textarea
              id="ticket-message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe how our team can help..."
              className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 p-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full nexus-cta-gradient rounded-xl py-3 px-4 text-sm font-bold uppercase text-white disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>
      </section>

      <section className="xl:col-span-7 nexus-card p-5 sm:p-6">
        <h3 className="font-display text-sm font-bold text-white uppercase mb-4">
          Your Support Tickets ({tickets.length})
        </h3>
        {tickets.length === 0 ? (
          <div className="py-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-200">No open tickets</p>
            <p className="text-xs text-slate-500">
              Need help with an order, refill, or API integration? Create a ticket on the left.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="rounded-xl bg-[#0b1120] border border-slate-800/90 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-white">{ticket.subject}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {ticket.category}
                      {ticket.orderRef ? ` · Order ${ticket.orderRef}` : ''} ·{' '}
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      ticket.status === 'Resolved' ? 'text-emerald-400' : 'text-cyan-300'
                    }`}
                  >
                    {ticket.status}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{ticket.message}</p>

                {ticket.lastReply && (
                  <div className="rounded-lg bg-[#11192d] border border-slate-800 px-3.5 py-2.5 text-xs text-slate-300">
                    <span className="text-cyan-300 font-medium">Latest follow-up: </span>
                    {ticket.lastReply}
                  </div>
                )}

                {ticket.status !== 'Resolved' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[ticket.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                      }
                      aria-label={`Add reply to ticket ${ticket.subject}`}
                      placeholder="Add follow-up message..."
                      className="flex-1 min-w-[180px] rounded-lg bg-[#090e1a] border border-slate-700 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() => handleReply(ticket)}
                      className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 border border-cyan-500/40 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/30"
                    >
                      <Send className="w-3 h-3" />
                      Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveTicket(ticket)}
                      className="rounded-lg bg-slate-800 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-500/40 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-emerald-200"
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ===================== AFFILIATES VIEW ===================== */
export function AffiliatesView({ profile }: { profile: UserProfile }) {
  const [copied, setCopied] = useState(false);
  const referralUrl = `${
    typeof window !== 'undefined' ? window.location.origin : 'https://nexussmm.app'
  }/?ref=${profile.referralCode}`;

  function handleCopy() {
    void navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="nexus-gradient-border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-cyan-300" />
          <h2 className="font-display text-lg font-bold text-white">
            Earn 10% Lifetime Commission
          </h2>
        </div>
        <p className="text-sm text-slate-300 max-w-2xl">
          Share your Nexus SMM invite link with agencies and creators. You receive 10% wallet
          credit on every deposit they complete, synced directly into your balance.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 max-w-xl">
          <code className="flex-1 min-w-[220px] rounded-xl bg-[#090e1a] border border-slate-800 px-4 py-2.5 text-xs sm:text-sm font-mono text-cyan-200 truncate">
            {referralUrl}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="nexus-cta-gradient rounded-xl px-4 py-2.5 text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Link Copied' : 'Copy Referral Link'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { label: 'Commission Rate', value: '10%', sub: 'Recurring on every referral deposit' },
          { label: 'Minimum Payout', value: '$25.00', sub: 'Instant transfer to wallet or USDT' },
          { label: 'Your Referral Code', value: profile.referralCode, sub: 'Active & tracked automatically' },
        ].map((card) => (
          <div key={card.label} className="nexus-card p-5">
            <p className="text-xs text-slate-400">{card.label}</p>
            <p className="font-display text-2xl font-bold text-white mt-1.5 font-mono tabular-nums">
              {card.value}
            </p>
            <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================== SETTINGS VIEW ===================== */
export function SettingsView({
  profile,
  isCloudSynced,
  onSaveSettings,
  onSendPasswordReset,
  onLogout,
}: {
  profile: UserProfile;
  isCloudSynced: boolean;
  onSaveSettings: (input: { displayName: string; currency: CurrencyCode }) => Promise<void>;
  onSendPasswordReset: (email: string) => Promise<void>;
  onLogout: () => Promise<void>;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [saving, setSaving] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({ displayName, currency });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetPassword() {
    if (!profile.email) return;
    try {
      await onSendPasswordReset(profile.email);
      setResetSent(true);
    } catch {
      // Ignore in preview mode
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-7 nexus-card p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-white uppercase mb-5">
          Account & Sync Preferences
        </h2>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="settings-name" className="block text-xs font-medium text-slate-400 mb-1.5">
              Display Name
            </label>
            <input
              id="settings-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label htmlFor="settings-email" className="block text-xs font-medium text-slate-400 mb-1.5">
              Account Email
            </label>
            <input
              id="settings-email"
              type="email"
              value={profile.email}
              disabled
              className="w-full rounded-xl bg-[#090e1a] border border-slate-800 px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="settings-currency" className="block text-xs font-medium text-slate-400 mb-1.5">
              Display Currency
            </label>
            <select
              id="settings-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
              <option value="BDT">BDT (৳) — Bangladeshi Taka</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="nexus-cta-gradient rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>
      </section>

      <section className="lg:col-span-5 nexus-card p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="font-display text-sm font-bold text-white uppercase">
            Session & Security
          </h3>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            {isCloudSynced
              ? 'Your account stays signed in automatically on this browser and syncs every order, deposit, and ticket to Firestore in real time.'
              : 'You are viewing an interactive preview session. Sign in with Email & Password or Google to enable persistent cross-device sync.'}
          </p>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-800">
          {isCloudSynced && (
            <button
              type="button"
              onClick={handleResetPassword}
              className="w-full rounded-xl bg-[#0b1120] hover:bg-[#131d36] border border-slate-700 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 transition-colors"
            >
              {resetSent ? 'Password Reset Email Sent' : 'Send Password Reset Email'}
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out of Nexus SMM
          </button>
        </div>
      </section>
    </div>
  );
}
