import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { CurrencyCode, PlatformId, SmmService } from '../../types';
import { formatCurrency } from '../../utils/smmLogic';
import { PlatformIcon } from '../BrandIcons';

interface ServicesListViewProps {
  services: SmmService[];
  currency: CurrencyCode;
  initialSearch?: string;
  onSelectServiceForOrder: (service: SmmService) => void;
}

const PLATFORM_FILTERS: Array<'All' | PlatformId> = [
  'All',
  'Instagram',
  'TikTok',
  'YouTube',
  'Telegram',
  'Twitter/X',
  'Facebook',
  'Spotify',
  'Twitch',
];

export function ServicesListView({
  services,
  currency,
  initialSearch = '',
  onSelectServiceForOrder,
}: ServicesListViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [platform, setPlatform] = useState<'All' | PlatformId>('All');

  React.useEffect(() => {
    if (initialSearch) setSearch(initialSearch);
  }, [initialSearch]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (platform !== 'All' && s.platform !== platform) return false;
      if (!q) return true;
      return (
        s.service.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [services, search, platform]);

  return (
    <div className="space-y-5">
      <div className="nexus-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Filter services catalog"
              placeholder="Search service ID, name, or category..."
              className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <p className="text-xs text-slate-400 font-mono tabular-nums">
            Showing {filtered.length.toLocaleString()} of {services.length.toLocaleString()} services
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PLATFORM_FILTERS.map((plat) => (
            <button
              key={plat}
              type="button"
              onClick={() => setPlatform(plat)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                platform === plat
                  ? 'bg-gradient-to-r from-cyan-500/25 to-purple-500/25 text-white border border-cyan-400/50'
                  : 'bg-[#0b1120] text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {plat !== 'All' && <PlatformIcon platform={plat} className="w-3.5 h-3.5" />}
              <span>{plat}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="nexus-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0b1120]/90 text-xs text-slate-400">
                <th className="py-3 px-4 font-medium">ID</th>
                <th className="py-3 px-4 font-medium">Service</th>
                <th className="py-3 px-4 font-medium text-right">Rate / 1,000</th>
                <th className="py-3 px-4 font-medium text-right">Min / Max</th>
                <th className="py-3 px-4 font-medium">Avg Start</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs sm:text-sm">
              {filtered.slice(0, 120).map((svc) => (
                <tr key={svc.service} className="hover:bg-slate-800/25 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-slate-400 whitespace-nowrap">
                    #{svc.service}
                  </td>
                  <td className="py-3.5 px-4 max-w-md">
                    <div className="flex items-center gap-2 font-medium text-white">
                      <PlatformIcon platform={svc.platform} className="w-4 h-4 shrink-0" />
                      <span>{svc.name}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{svc.category}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-right text-cyan-300 font-semibold whitespace-nowrap">
                    {formatCurrency(svc.rate, currency)}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-right text-slate-300 whitespace-nowrap">
                    {svc.min.toLocaleString()} / {svc.max.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                    {svc.averageTime}
                    {svc.refill ? ' · Refill' : ''}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectServiceForOrder(svc)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#111b33] hover:bg-cyan-500/20 border border-cyan-500/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition-colors"
                    >
                      Order
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
