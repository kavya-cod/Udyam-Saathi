import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Store } from 'lucide-react';

interface SignInScreenProps {
  onGoogleSignIn: () => Promise<void>;
  onStartDemoMode: () => void;
  authLoading: boolean;
  authError: string | null;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({
  onGoogleSignIn,
  onStartDemoMode,
  authLoading,
  authError,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid md:grid-cols-5">
        <div className="md:col-span-2 bg-[#0B3B2E] text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-3 mb-8">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                <Store className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <div className="font-display text-lg font-bold tracking-tight">UDYAM SAATHI</div>
                <div className="text-xs text-emerald-200">Grow Smarter. Sell Better.</div>
              </div>
            </div>

            <h1 className="font-display text-2xl font-bold leading-snug mb-3">
              Simple daily assistant for your shop
            </h1>
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              Turn handwritten customer lists into quotations, track stock, and plan ahead for festivals.
            </p>
          </div>

          <div className="space-y-3 pt-8 text-sm text-emerald-100">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>Photo to Quote in seconds</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>Automatic stock & price check</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>Festival restock & payment alerts</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-3 p-8 sm:p-10 flex flex-col justify-center">
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">
            Sign in to your business
          </h2>
          <p className="text-slate-600 text-base mb-6">
            Save your shop inventory, quotations, and customer records securely in your private workspace.
          </p>

          {authError && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {authError}
            </div>
          )}

          <div className="space-y-4">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={authLoading}
              className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-base flex items-center justify-center gap-3 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{authLoading ? 'Signing in...' : 'Continue with Google'}</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-500">or try first without signing in</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartDemoMode}
              disabled={authLoading}
              className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-base transition-colors cursor-pointer"
            >
              Explore Demo Mode (Sample Data)
            </button>
          </div>

          <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Each shop owner has separate private business data.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OnboardingScreenProps {
  initialBusinessName?: string;
  initialOwnerName?: string;
  isDemoMode: boolean;
  onComplete: (data: {
    businessName: string;
    ownerName: string | null;
    loadDemoData: boolean;
  }) => Promise<void>;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  initialBusinessName = '',
  initialOwnerName = '',
  isDemoMode,
  onComplete,
}) => {
  const [businessName, setBusinessName] = useState(initialBusinessName);
  const [ownerName, setOwnerName] = useState(initialOwnerName);
  const [loadDemoData, setLoadDemoData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (skipOwner: boolean) => {
    const trimmedBiz = businessName.trim();
    if (!trimmedBiz) {
      setError('Please enter your Business or Shop Name to continue.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onComplete({
        businessName: trimmedBiz,
        ownerName: skipOwner ? null : ownerName.trim() || null,
        loadDemoData: isDemoMode ? true : loadDemoData,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save setup.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
            <Store className="w-6 h-6 text-emerald-700" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Welcome to Udyam Saathi!
            </h1>
            <p className="text-slate-600 text-base">Let&apos;s get your business started.</p>
          </div>
        </div>

        {isDemoMode && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 font-medium">
            Demo Mode – Sample Data will be loaded for your shop preview.
          </div>
        )}

        {error && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit(false);
          }}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="businessName"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Business / Shop Name <span className="text-red-600">*</span>
            </label>
            <input
              id="businessName"
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Enter your shop or store name"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          <div>
            <label
              htmlFor="ownerName"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Owner Name <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              id="ownerName"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Your name for dashboard greeting"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {!isDemoMode && (
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={loadDemoData}
                onChange={(e) => setLoadDemoData(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span className="text-sm text-slate-700">
                <span className="font-semibold block text-slate-900">
                  Start with sample Indian grocery products &amp; customers
                </span>
                Helpful for trying Photo to Quote immediately. You can edit or delete items anytime.
              </span>
            </label>
          )}

          <div className="pt-2 space-y-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-base flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Saving...' : 'Continue'}</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit(true)}
              className="w-full py-2.5 px-4 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-sm font-medium transition-colors cursor-pointer"
            >
              Skip owner name &amp; continue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
