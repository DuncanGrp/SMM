import React, { useMemo, useState } from 'react';
import { RefreshCw, RotateCcw, Search, XCircle } from 'lucide-react';
import type { CurrencyCode, OrderStatus, SmmOrder } from '../../types';
import { formatCurrency } from '../../utils/smmLogic';
import { PlatformIcon } from '../BrandIcons';

interface OrdersHistoryViewProps {
  orders: SmmOrder[];
  currency: CurrencyCode;
  onRefreshOrder: (order: SmmOrder) => Promise<void>;
  onRefillOrder: (order: SmmOrder) => Promise<void>;
  onCancelOrder: (order: SmmOrder) => Promise<void>;
  onGoToNewOrder: () => void;
}

const STATUS_FILTERS: Array<'All' | OrderStatus> = [
  'All',
  'Pending',
  'In Progress',
  'Completed',
  'Partial',
  'Canceled',
];

export function OrdersHistoryView({
  orders,
  currency,
  onRefreshOrder,
  onRefillOrder,
  onCancelOrder,
  onGoToNewOrder,
}: OrdersHistoryViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.serviceName.toLowerCase().includes(q) ||
        order.link.toLowerCase().includes(q) ||
        order.platform.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  async function runAction(id: string, fn: () => Promise<void>) {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="nexus-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter orders by status">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-gradient-to-r from-cyan-500/25 to-purple-500/25 text-white border border-cyan-400/50'
                  : 'text-slate-400 hover:text-white bg-[#0b1120] border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search orders"
            placeholder="Search ID, link, service..."
            className="w-full rounded-xl bg-[#0b1120] border border-slate-700/80 pl-9 pr-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>
      </div>

      <div className="nexus-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-base font-semibold text-white">No matching orders found</p>
            <p className="text-sm text-slate-400">
              {orders.length === 0
                ? 'Place your first order to track delivery progress and sync status live.'
                : 'Try adjusting your status filter or search term.'}
            </p>
            {orders.length === 0 && (
              <button
                type="button"
                onClick={onGoToNewOrder}
                className="nexus-cta-gradient rounded-xl px-5 py-2.5 text-xs font-semibold text-white"
              >
                Place First Order
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0b1120]/90 text-xs text-slate-400">
                  <th className="py-3 px-4 font-medium">Order ID</th>
                  <th className="py-3 px-4 font-medium">Service & Target</th>
                  <th className="py-3 px-4 font-medium text-right">Quantity</th>
                  <th className="py-3 px-4 font-medium text-right">Remains</th>
                  <th className="py-3 px-4 font-medium text-right">Charge</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs sm:text-sm">
                {filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-800/25 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                      #{order.orderNumber}
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="flex items-center gap-2 font-medium text-white">
                        <PlatformIcon platform={order.platform} className="w-4 h-4 shrink-0" />
                        <span className="truncate">{order.serviceName}</span>
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{order.link}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-right text-slate-200 whitespace-nowrap">
                      {order.quantity.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-right text-slate-400 whitespace-nowrap">
                      {order.remains.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-right text-cyan-300 whitespace-nowrap">
                      {formatCurrency(order.charge, currency)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          order.status === 'Completed'
                            ? 'text-emerald-400'
                            : order.status === 'Canceled'
                              ? 'text-rose-400'
                              : order.status === 'Partial'
                                ? 'text-amber-400'
                                : 'text-sky-400'
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {order.status !== 'Completed' && order.status !== 'Canceled' && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => runAction(order.id, () => onRefreshOrder(order))}
                            title="Sync status with NSBoostBD"
                            aria-label={`Sync order ${order.orderNumber}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0c1324] border border-slate-700 hover:border-cyan-400 text-xs text-slate-200 inline-flex items-center gap-1 transition-colors"
                          >
                            <RefreshCw className={`w-3 h-3 ${busyId === order.id ? 'animate-spin' : ''}`} />
                            Sync
                          </button>
                        )}
                        {order.refillAvailable && order.status === 'Completed' && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => runAction(order.id, () => onRefillOrder(order))}
                            aria-label={`Refill order ${order.orderNumber}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0c1324] border border-slate-700 hover:border-emerald-400 text-xs text-emerald-300 inline-flex items-center gap-1 transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Refill
                          </button>
                        )}
                        {order.status !== 'Completed' && order.status !== 'Canceled' && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => runAction(order.id, () => onCancelOrder(order))}
                            aria-label={`Cancel order ${order.orderNumber}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0c1324] border border-slate-700 hover:border-rose-400 text-xs text-rose-300 inline-flex items-center gap-1 transition-colors"
                          >
                            <XCircle className="w-3 h-3" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
