import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, AlertCircle } from 'lucide-react';
import type { CurrencyCode, SmmService, UserProfile } from '../../types';
import {
  ParsedMassOrderRow,
  formatCurrency,
  parseMassOrderLines,
} from '../../utils/smmLogic';

interface MassOrderViewProps {
  profile: UserProfile;
  services: SmmService[];
  currency: CurrencyCode;
  onPlaceMassOrders: (rows: ParsedMassOrderRow[]) => Promise<number>;
}

export function MassOrderView({
  profile,
  services,
  currency,
  onPlaceMassOrders,
}: MassOrderViewProps) {
  const [rawInput, setRawInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const parsed = useMemo(
    () => parseMassOrderLines(rawInput, services, profile.vipDiscountPct),
    [rawInput, services, profile.vipDiscountPct]
  );

  const igSample =
    services.find((s) => s.platform === 'Instagram' && s.type === 'Default') || services[0];
  const ttSample =
    services.find((s) => s.platform === 'TikTok' && s.type === 'Default') ||
    services[1] ||
    services[0];

  function fillSample() {
    if (!igSample) return;
    const lines = [
      `${igSample.service} | https://instagram.com/brand_launch_2026 | ${Math.max(igSample.min, Math.min(igSample.max, 1000))}`,
    ];
    if (ttSample && ttSample.service !== igSample.service) {
      lines.push(
        `${ttSample.service} | https://tiktok.com/@creator/video/981234 | ${Math.max(ttSample.min, Math.min(ttSample.max, 5000))}`
      );
    }
    setRawInput(lines.join('\n'));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (parsed.validCount === 0) return;
    setSubmitting(true);
    try {
      const count = await onPlaceMassOrders(parsed.rows);
      if (count > 0) {
        setRawInput('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const placeholderText = igSample
    ? `${igSample.service} | https://instagram.com/alex_creatives | ${Math.max(igSample.min, Math.min(igSample.max, 1000))}\n${(ttSample || igSample).service} | https://tiktok.com/@alex_creatives/video/123 | ${Math.max((ttSample || igSample).min, Math.min((ttSample || igSample).max, 5000))}`
    : 'Loading live NSBoostBD service IDs...';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <section className="xl:col-span-7 nexus-card p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-300" />
            <h2 className="font-display text-base font-bold text-white uppercase">
              Mass Order Batch
            </h2>
          </div>
          <button
            type="button"
            onClick={fillSample}
            disabled={!igSample}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors disabled:opacity-40"
          >
            Load example batch
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-400 mb-4">
          Enter one order per line using live service IDs from Services List:{' '}
          <code className="font-mono text-cyan-300 bg-[#0b1120] px-1.5 py-0.5 rounded">
            service_id | link | quantity
          </code>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="mass-order-lines" className="sr-only">
              Mass order lines
            </label>
            <textarea
              id="mass-order-lines"
              rows={9}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={placeholderText}
              className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 p-4 text-xs sm:text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="rounded-xl bg-[#0c1324] border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300 space-y-0.5">
              <p>
                Valid orders: <strong className="text-emerald-400 font-mono">{parsed.validCount}</strong>{' '}
                · Invalid: <strong className="text-rose-400 font-mono">{parsed.invalidCount}</strong>
              </p>
              <p className="text-slate-500">
                Available Balance: {formatCurrency(profile.balance, currency)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Batch Total</p>
              <p className="font-display font-bold text-xl text-cyan-300 tabular-nums">
                {formatCurrency(parsed.totalCharge, currency)}
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || parsed.validCount === 0}
            className="w-full nexus-cta-gradient rounded-xl py-3.5 px-5 text-sm font-bold uppercase text-white disabled:opacity-45"
          >
            {submitting
              ? 'Submitting Mass Orders...'
              : `Submit ${parsed.validCount} Valid Order${parsed.validCount === 1 ? '' : 's'}`}
          </button>
        </form>
      </section>

      <section className="xl:col-span-5 nexus-card p-5 sm:p-6">
        <h3 className="font-display text-sm font-bold text-white uppercase mb-4">
          Live Batch Validation
        </h3>
        {parsed.rows.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">
            Start typing or load an example batch to preview parsed services and pricing.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {parsed.rows.map((row) => (
              <div
                key={row.lineNumber}
                className={`rounded-xl border p-3 text-xs ${
                  row.valid
                    ? 'bg-[#0b1120] border-emerald-500/30'
                    : 'bg-rose-950/30 border-rose-500/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    {row.valid ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                    )}
                    Line {row.lineNumber} · ID #{row.serviceId || '?'}
                  </span>
                  {row.valid && (
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {formatCurrency(row.charge, currency)}
                    </span>
                  )}
                </div>
                {row.valid ? (
                  <p className="text-slate-400 mt-1 truncate">
                    {row.service?.name} · {row.quantity.toLocaleString()} units
                  </p>
                ) : (
                  <p className="text-rose-300 mt-1">{row.error}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
