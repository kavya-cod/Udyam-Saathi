import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  Package,
  ShieldAlert,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import type { AgentLog, DashboardData, NavTab } from '../types/app';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  onNavigate: (tab: NavTab) => void;
  agentLogs: AgentLog[];
  onLoadAgentLogs: () => Promise<void>;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  loading,
  onNavigate,
  agentLogs,
  onLoadAgentLogs,
}) => {
  const [activityModalOpen, setActivityModalOpen] = useState(false);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const urgentAlert = data.openAlerts.find((a) => a.severity === 'High');

  return (
    <div className="space-y-6">
      {/* Important alert banner only when needed */}
      {urgentAlert && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-amber-950">{urgentAlert.title}</div>
              <div className="text-xs sm:text-sm text-amber-800">{urgentAlert.suggestedAction}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('risk-alerts')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Check Alerts
          </button>
        </div>
      )}

      {/* 4 Essential KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm text-slate-600 font-medium">Today&apos;s Sales</div>
            <div className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {formatInr(data.kpis.todaysSales)}
            </div>
            <div className="text-xs text-emerald-700 font-medium mt-1">Recorded today</div>
          </div>
          <div className="w-11 h-11 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('quotations')}
          className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-3 text-left hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <div>
            <div className="text-sm text-slate-600 font-medium">Pending Quotations</div>
            <div className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {data.kpis.pendingQuotations}
            </div>
            <div className="text-xs text-emerald-700 font-medium mt-1 inline-flex items-center gap-1">
              <span>View Quotations</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
          <div className="w-11 h-11 rounded-full bg-sky-50 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-sky-600" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('customers')}
          className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-3 text-left hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <div>
            <div className="text-sm text-slate-600 font-medium">Outstanding Payments</div>
            <div className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {formatInr(data.kpis.outstandingPayments)}
            </div>
            <div className="text-xs text-slate-500 font-medium mt-1 inline-flex items-center gap-1">
              <span>View Customers</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
          <div className="w-11 h-11 rounded-full bg-violet-50 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-violet-600" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-3 text-left hover:border-amber-300 transition-colors cursor-pointer"
        >
          <div>
            <div className="text-sm text-slate-600 font-medium">Low Stock Items</div>
            <div className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {data.kpis.lowStockCount} Items
            </div>
            <div className="text-xs text-amber-700 font-semibold mt-1 inline-flex items-center gap-1">
              <span>Check Now</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
          <div className="w-11 h-11 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
        </button>
      </div>

      {/* 3 Large Feature Cards */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Card 1: Photo to Quote */}
        <div className="bg-[#EAF9F0] border border-emerald-200 rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="flex flex-col justify-between h-full">
            <div>
              <div className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center mb-4">
                <Camera className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">Photo to Quote</h2>
              <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                Upload a handwritten order and create a quotation.
              </p>
            </div>
            <div className="mt-5">
              <button
                type="button"
                onClick={() => onNavigate('photo-to-quote')}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Upload Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="hidden sm:block shrink-0 bg-white border border-emerald-200 rounded-xl p-3 w-32 rotate-2 shadow-sm">
            <div className="text-[11px] font-medium text-slate-700 space-y-1.5 border-b border-slate-100 pb-1.5">
              <div>1 kg sugar</div>
              <div>2 litre oil</div>
              <div>5 Parle-G</div>
            </div>
            <div className="text-[10px] text-emerald-700 font-semibold pt-1.5">Ready to quote</div>
          </div>
        </div>

        {/* Card 2: Festival Intelligence */}
        <div className="bg-[#ECF4FF] border border-blue-200 rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="flex flex-col justify-between h-full">
            <div>
              <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center mb-4">
                <Calendar className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Festival Intelligence
              </h2>
              <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                {data.nextFestival
                  ? `${data.nextFestival.name} in ${data.nextFestival.daysRemaining} days. Know what products to stock.`
                  : 'Know what products to stock before festivals.'}
              </p>
            </div>
            <div className="mt-5">
              <button
                type="button"
                onClick={() => onNavigate('festivals')}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>View Forecast</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <svg
            aria-hidden="true"
            viewBox="0 0 80 80"
            className="hidden sm:block w-20 h-20 shrink-0"
          >
            <path d="M40 12 C45 22 46 28 40 34 C34 28 35 22 40 12 Z" fill="#F59E0B" />
            <path d="M40 18 C43 24 43 28 40 32 C37 28 37 24 40 18 Z" fill="#FEF08A" />
            <path d="M16 44 C16 58 27 66 40 66 C53 66 64 58 64 44 Z" fill="#C2410C" />
            <ellipse cx="40" cy="44" rx="24" ry="6" fill="#EA580C" />
          </svg>
        </div>

        {/* Card 3: Opportunity Hunter */}
        <div className="bg-[#F3EEFF] border border-purple-200 rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="flex flex-col justify-between h-full">
            <div>
              <div className="w-11 h-11 rounded-full bg-purple-600 text-white flex items-center justify-center mb-4">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">Opportunity Hunter</h2>
              <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                Find simple ways to increase your sales.
              </p>
            </div>
            <div className="mt-5">
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>See Suggestions</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <svg
            aria-hidden="true"
            viewBox="0 0 80 80"
            className="hidden sm:block w-20 h-20 shrink-0"
          >
            <rect x="14" y="48" width="11" height="20" rx="3" fill="#10B981" />
            <rect x="31" y="38" width="11" height="30" rx="3" fill="#059669" />
            <rect x="48" y="26" width="11" height="42" rx="3" fill="#047857" />
            <path
              d="M14 38 L34 25 L56 14"
              fill="none"
              stroke="#7C3AED"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path d="M48 12 L59 13 L56 23" fill="none" stroke="#7C3AED" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {/* Quick Actions + Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-display text-lg font-bold text-slate-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 flex flex-col items-center text-center gap-2.5 transition-colors cursor-pointer"
            >
              <Package className="w-6 h-6 text-emerald-600" />
              <span className="text-sm font-semibold text-slate-800">Manage Inventory</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 flex flex-col items-center text-center gap-2.5 transition-colors cursor-pointer"
            >
              <Users className="w-6 h-6 text-emerald-600" />
              <span className="text-sm font-semibold text-slate-800">Manage Customers</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('quotations')}
              className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 flex flex-col items-center text-center gap-2.5 transition-colors cursor-pointer"
            >
              <FileText className="w-6 h-6 text-emerald-600" />
              <span className="text-sm font-semibold text-slate-800">View Quotations</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('risk-alerts')}
              className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 flex flex-col items-center text-center gap-2.5 transition-colors cursor-pointer"
            >
              <ShieldAlert className="w-6 h-6 text-emerald-600" />
              <span className="text-sm font-semibold text-slate-800">Check Alerts</span>
            </button>
          </div>

          {/* Simple optional 7-day sales trend */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-700">7-Day Sales Trend</span>
              <span className="text-xs text-slate-500">Daily invoice totals</span>
            </div>
            <div className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.salesTrend}>
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value: unknown) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Sales']}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#059669"
                    strokeWidth={2}
                    fill="#D1FAE5"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg font-bold text-slate-900">Recent Activity</h3>
            <button
              type="button"
              onClick={() => {
                setActivityModalOpen(true);
                void onLoadAgentLogs();
              }}
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {data.recentActivity.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <Clock className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-sm text-slate-600">
                Your recent quotes, stock updates, and agent checks will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">{item.task}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{item.resultSummary}</div>
                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                      <span>{item.agentName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{timeAgo(item.createdAt)}</span>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      item.status === 'Success'
                        ? 'text-emerald-700'
                        : item.status === 'Demo Mode'
                        ? 'text-amber-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Agent Activity Log Modal */}
      {activityModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Assistant Activity Log
                </h3>
                <p className="text-xs text-slate-500">
                  History of order extraction, stock checks, festival planning, and risk scans
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivityModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {(agentLogs.length > 0 ? agentLogs : data.recentActivity).map((log) => (
                <div
                  key={log.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{log.agentName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{log.task}</div>
                    <div className="text-sm text-slate-600">{log.resultSummary}</div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
