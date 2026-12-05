import React, { useState } from 'react';
import { Calendar, IndianRupee, RefreshCw, TrendingUp } from 'lucide-react';
import type { FestivalPlan, Opportunity, Product } from '../types/app';

interface FestivalViewProps {
  festivals: FestivalPlan[];
  products: Product[];
  geminiConfigured: boolean;
  onRefreshForecast: () => Promise<void>;
  onGoToInventory: () => void;
}

export const FestivalIntelligenceView: React.FC<FestivalViewProps> = ({
  festivals,
  products,
  geminiConfigured,
  onRefreshForecast,
  onGoToInventory,
}) => {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshForecast();
    } finally {
      setRefreshing(false);
    }
  };

  const productStockMap = new Map(
    products.map((p) => [p.name.toLowerCase(), p])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Festival Intelligence
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Plan inventory ahead of Indian festivals like Diwali, Pongal, Onam, Ugadi, Eid, Navratri, and Christmas.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Updating Forecast...' : 'Refresh Demand Forecast'}</span>
        </button>
      </div>

      <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-900">
        {geminiConfigured
          ? 'Recommendations combine your store inventory and recent sales with seasonal retail multipliers. Estimates for upcoming festivals with limited store history are labeled clearly.'
          : 'Demo Mode – Sample seasonal estimates are shown using Indian retail demand patterns.'}
      </div>

      {festivals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-600">
            No upcoming festivals loaded yet. Load sample store data in Settings or refresh the forecast.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {festivals.map((fest) => (
            <div
              key={fest.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {fest.name}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {fest.festivalDate} ·{' '}
                      {fest.isDemo
                        ? 'Estimated using seasonal baseline'
                        : 'Based on store history & AI'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display text-lg font-bold text-blue-700 tabular-nums">
                      {fest.daysRemaining} days
                    </div>
                    <div className="text-xs text-slate-500">remaining</div>
                  </div>
                </div>

                <p className="text-sm text-slate-700 mt-3 leading-relaxed">
                  {fest.description}
                </p>

                <div className="mt-4 space-y-2">
                  <div className="text-xs font-semibold text-slate-500">
                    Suggested Products to Restock
                  </div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50">
                    {fest.suggestedItems.map((item, idx) => {
                      const inv = productStockMap.get(item.productName.toLowerCase());
                      return (
                        <div
                          key={idx}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                        >
                          <div>
                            <div className="font-semibold text-slate-900">{item.productName}</div>
                            <div className="text-xs text-slate-500">
                              Demand: <strong className="text-emerald-700">{item.expectedDemandIncrease}</strong>
                              {inv ? ` · Current stock: ${inv.availableQuantity} ${inv.unit}` : ''}
                            </div>
                          </div>
                          <div className="text-right font-semibold text-slate-900 tabular-nums shrink-0">
                            +{item.suggestedRestockQty} {item.unit}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={onGoToInventory}
                  className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  Check Inventory Stock →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface OpportunityViewProps {
  opportunities: Opportunity[];
  mode: string;
  onScan: () => Promise<void>;
  onCreateOfferQuote: () => void;
}

export const OpportunityHunterView: React.FC<OpportunityViewProps> = ({
  opportunities,
  mode,
  onScan,
  onCreateOfferQuote,
}) => {
  const [scanning, setScanning] = useState(false);

  const handleScan = async () => {
    setScanning(true);
    try {
      await onScan();
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Opportunity Hunter
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Practical cross-sell, upsell, and repeat-order suggestions grounded in your store&apos;s orders and inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={handleScan}
          disabled={scanning}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
          <span>{scanning ? 'Finding Opportunities...' : 'Scan Store Opportunities'}</span>
        </button>
      </div>

      {mode === 'demo' && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          Demo Mode – Suggestions below are based on sample store data until your own sales history grows.
        </div>
      )}

      {opportunities.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <TrendingUp className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            No opportunities detected yet
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            As you record quotations and sales, Opportunity Hunter will highlight bundle and reorder ideas automatically.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {opportunities.map((opp) => (
            <div
              key={opp.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                  <span className="font-semibold text-purple-700">{opp.type}</span>
                  <span>{opp.basedOn}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">{opp.title}</h3>
                <p className="text-sm text-slate-600 mt-2">{opp.reason}</p>
                <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800">
                  <span className="font-semibold block text-slate-900 mb-0.5">
                    Recommended Action
                  </span>
                  {opp.recommendedAction}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                {opp.estimatedExtraRevenue ? (
                  <div className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 tabular-nums">
                    <IndianRupee className="w-4 h-4" />
                    <span>Est. +₹{opp.estimatedExtraRevenue.toLocaleString('en-IN')} revenue</span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500">Catalog insight</span>
                )}
                <button
                  type="button"
                  onClick={onCreateOfferQuote}
                  className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  Create Quotation →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
