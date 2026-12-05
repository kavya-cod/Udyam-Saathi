import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type { BusinessProfile, FollowUp, RiskAlert } from '../types/app';

interface RiskAlertsViewProps {
  alerts: RiskAlert[];
  onScan: () => Promise<void>;
  onResolve: (id: number) => Promise<void>;
}

export const RiskAlertsView: React.FC<RiskAlertsViewProps> = ({
  alerts,
  onScan,
  onResolve,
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
          <h2 className="font-display text-2xl font-bold text-slate-900">Risk Alerts</h2>
          <p className="text-sm text-slate-600 mt-1">
            Monitors overdue payments, credit limits, and low-stock risks before they hurt sales.
          </p>
        </div>

        <button
          type="button"
          onClick={handleScan}
          disabled={scanning}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
          <span>{scanning ? 'Scanning Business...' : 'Run Risk Check'}</span>
        </button>
      </div>

      {alerts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900">No active alerts</h3>
          <p className="text-sm text-slate-600 mt-1">
            All stock thresholds and customer balances look healthy right now.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`bg-white rounded-2xl border p-6 ${
                alert.isResolved ? 'border-slate-200 opacity-65' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-bold ${
                        alert.severity === 'High'
                          ? 'text-red-700'
                          : alert.severity === 'Medium'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {alert.severity} Priority
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">
                      {alert.isDemo ? 'Demo Data' : 'Live Store Check'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">
                      {alert.isResolved ? 'Resolved' : 'Open'}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <AlertTriangle
                      className={`w-5 h-5 shrink-0 ${
                        alert.severity === 'High' ? 'text-red-600' : 'text-amber-600'
                      }`}
                    />
                    <span>{alert.title}</span>
                  </h3>
                </div>

                {!alert.isResolved && (
                  <button
                    type="button"
                    onClick={() => void onResolve(alert.id)}
                    className="px-4 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-sm font-semibold cursor-pointer"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>

              <div className="grid md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-slate-100 text-sm">
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">What happened</div>
                  <div className="text-slate-800">{alert.whatHappened}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">Why it matters</div>
                  <div className="text-slate-800">{alert.whyItMatters}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-emerald-700 mb-1">Suggested action</div>
                  <div className="text-slate-900 font-medium">{alert.suggestedAction}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface LostSalesViewProps {
  followUps: FollowUp[];
  onScan: () => Promise<void>;
  onUpdateFollowUp: (
    id: number,
    patch: { draftMessage?: string; status?: 'Pending' | 'Completed' | 'Dismissed' }
  ) => Promise<void>;
}

export const LostSalesRecoveryView: React.FC<LostSalesViewProps> = ({
  followUps,
  onScan,
  onUpdateFollowUp,
}) => {
  const [scanning, setScanning] = useState(false);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleScan = async () => {
    setScanning(true);
    try {
      await onScan();
    } finally {
      setScanning(false);
    }
  };

  const handleCopy = async (f: FollowUp) => {
    const text = drafts[f.id] ?? f.draftMessage;
    await navigator.clipboard.writeText(text);
    setCopiedId(f.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Lost Sales Recovery
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Follow up politely on pending quotations and customers due for a reorder. Messages are never sent automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={handleScan}
          disabled={scanning}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
          <span>{scanning ? 'Scanning Pending Orders...' : 'Find Pending Follow-Ups'}</span>
        </button>
      </div>

      {followUps.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            No missed sales pending
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            All quotations and customer reorders are up to date.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {followUps.map((f) => {
            const messageVal = drafts[f.id] ?? f.draftMessage;
            return (
              <div
                key={f.id}
                className={`bg-white rounded-2xl border border-slate-200 p-6 space-y-4 ${
                  f.status === 'Completed' ? 'opacity-65' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">
                      {f.reason} · Status: <strong>{f.status}</strong>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                      {f.customerName}
                      {f.customerPhone ? ` (${f.customerPhone})` : ''}
                    </h3>
                  </div>
                  {f.estimatedValue > 0 && (
                    <div className="font-display text-lg font-bold text-emerald-700 tabular-nums">
                      Est. ₹{f.estimatedValue.toLocaleString('en-IN')}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Message Draft (Edit before copying)
                  </label>
                  <textarea
                    rows={3}
                    value={messageVal}
                    onChange={(e) => setDrafts({ ...drafts, [f.id]: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  {drafts[f.id] !== undefined && drafts[f.id] !== f.draftMessage && (
                    <button
                      type="button"
                      onClick={() => void onUpdateFollowUp(f.id, { draftMessage: messageVal })}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      Save Draft
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCopy(f)}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === f.id ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>{copiedId === f.id ? 'Copied Message' : 'Copy Message'}</span>
                  </button>

                  {f.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateFollowUp(f.id, {
                          draftMessage: messageVal,
                          status: 'Completed',
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface SettingsViewProps {
  business: BusinessProfile;
  userEmail?: string | null;
  geminiConfigured: boolean;
  isDemoSession: boolean;
  onUpdateSettings: (patch: {
    name: string;
    ownerName: string | null;
    phone: string | null;
    address: string | null;
    gstin: string | null;
  }) => Promise<void>;
  onLoadSampleData?: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  business,
  userEmail,
  geminiConfigured,
  isDemoSession,
  onUpdateSettings,
  onLoadSampleData,
}) => {
  const [name, setName] = useState(business.name);
  const [ownerName, setOwnerName] = useState(business.ownerName || '');
  const [phone, setPhone] = useState(business.phone || '');
  const [address, setAddress] = useState(business.address || '');
  const [gstin, setGstin] = useState(business.gstin || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await onUpdateSettings({
        name: name.trim(),
        ownerName: ownerName.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
        gstin: gstin.trim() || null,
      });
      setSavedMsg('Business profile updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-600 mt-1">
          Update your shop name, optional owner greeting, contact details, and view system mode.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <Store className="w-5 h-5 text-emerald-700" />
          <h3 className="font-display text-lg font-bold text-slate-900">Business Details</h3>
        </div>

        {savedMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
            {savedMsg}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Business / Shop Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Owner Name (Optional)
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Leave blank for general dashboard greeting"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shop Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 ..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shop Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              GSTIN (Optional)
            </label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Account Email
            </label>
            <input
              type="text"
              disabled
              value={userEmail || 'Demo Preview Mode'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Business Details'}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Application Mode &amp; AI Services
          </h3>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Workspace Mode</div>
            <div className="font-semibold text-slate-900 mt-1">
              {isDemoSession
                ? 'Demo Mode (Browser Preview)'
                : business.isDemoMode
                ? 'Live Database with Sample Store Data'
                : 'Live Business Workspace'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Gemini Vision &amp; AI Agents</div>
            <div className="font-semibold text-slate-900 mt-1">
              {geminiConfigured
                ? 'Configured via server-side environment'
                : 'Not configured (Demo sample order active)'}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          AI API credentials are handled exclusively on the server via environment variables (`GEMINI_API_KEY` in Settings &gt; Secrets) and are never exposed in the browser.
        </p>

        {!isDemoSession && onLoadSampleData && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => void onLoadSampleData()}
              className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-800 cursor-pointer"
            >
              Load Sample Store Products &amp; Customers
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
