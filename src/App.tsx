import React, { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from './lib/firebase';
import { OnboardingScreen, SignInScreen } from './components/AuthAndOnboarding';
import { SidebarLayout } from './components/SidebarLayout';
import { DashboardView } from './components/DashboardView';
import { PhotoToQuoteView } from './components/PhotoToQuoteView';
import { QuotationsView } from './components/QuotationsView';
import {
  FestivalIntelligenceView,
  OpportunityHunterView,
} from './components/IntelligenceViews';
import { CustomersView, InventoryView } from './components/OperationsViews';
import {
  LostSalesRecoveryView,
  RiskAlertsView,
  SettingsView,
} from './components/AlertsAndSettingsViews';
import {
  computeDemoDashboard,
  createInitialDemoStore,
  type DemoStore,
} from './data/demoWorkspace';
import type {
  AgentLog,
  BusinessProfile,
  Customer,
  DashboardData,
  FestivalPlan,
  FollowUp,
  NavTab,
  Opportunity,
  Product,
  Quotation,
  QuotationLine,
  RiskAlert,
} from './types/app';

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [demoModeRequested, setDemoModeRequested] = useState(false);
  const [demoStore, setDemoStore] = useState<DemoStore | null>(null);

  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [festivals, setFestivals] = useState<FestivalPlan[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [opportunityMode, setOpportunityMode] = useState<string>('data');
  const [riskAlerts, setRiskAlerts] = useState<RiskAlert[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [agentLogs, setAgentLogs] = useState<AgentLog[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}): Promise<T> => {
      if (!firebaseUser) {
        throw new Error('Please sign in first.');
      }
      const freshToken = await firebaseUser.getIdToken();
      setIdToken(freshToken);
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freshToken}`,
          ...(options.headers || {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((json as { error?: string }).error || 'Request failed.');
      }
      return json as T;
    },
    [firebaseUser]
  );

  const loadAllLiveData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [dashRes, invRes, custRes, quoteRes, festRes, oppRes, alertRes, fuRes] =
        await Promise.all([
          apiFetch<DashboardData>('/api/dashboard'),
          apiFetch<{ products: Product[] }>('/api/inventory'),
          apiFetch<{ customers: Customer[] }>('/api/customers'),
          apiFetch<{ quotations: Quotation[] }>('/api/quotations'),
          apiFetch<{ festivals: FestivalPlan[]; geminiConfigured: boolean }>('/api/festivals'),
          apiFetch<{ mode: string; opportunities: Opportunity[] }>('/api/opportunities'),
          apiFetch<{ alerts: RiskAlert[] }>('/api/risk-alerts'),
          apiFetch<{ followUps: FollowUp[] }>('/api/follow-ups'),
        ]);
      setDashboard(dashRes);
      setProducts(invRes.products);
      setCustomers(custRes.customers);
      setQuotations(quoteRes.quotations);
      setFestivals(festRes.festivals);
      setGeminiConfigured(festRes.geminiConfigured);
      setOpportunities(oppRes.opportunities);
      setOpportunityMode(oppRes.mode);
      setRiskAlerts(alertRes.alerts);
      setFollowUps(fuRes.followUps);
    } catch (err) {
      console.error('Error loading workspace data:', err);
    } finally {
      setDataLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setDemoModeRequested(false);
        setDemoStore(null);
        setSessionLoading(true);
        try {
          const token = await user.getIdToken();
          setIdToken(token);
          const res = await fetch('/api/session', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = (await res.json()) as {
              business: BusinessProfile | null;
              geminiConfigured: boolean;
            };
            setBusiness(data.business);
            setGeminiConfigured(data.geminiConfigured);
          }
        } catch (err) {
          console.error('Session load error:', err);
        } finally {
          setSessionLoading(false);
        }
      } else {
        setIdToken(null);
        setBusiness(null);
        fetch('/api/health')
          .then((r) => r.json())
          .then((d: { geminiConfigured?: boolean }) => {
            setGeminiConfigured(Boolean(d.geminiConfigured));
          })
          .catch(() => {});
      }
      setAuthInitialized(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (firebaseUser && idToken && business?.onboardingCompleted) {
      void loadAllLiveData();
    }
  }, [firebaseUser, idToken, business?.onboardingCompleted, loadAllLiveData]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (demoModeRequested) {
      setDemoModeRequested(false);
      setDemoStore(null);
      setActiveTab('dashboard');
      return;
    }
    await signOut(auth);
    setBusiness(null);
    setDashboard(null);
    setActiveTab('dashboard');
  };

  const handleOnboardingComplete = async (payload: {
    businessName: string;
    ownerName: string | null;
    loadDemoData: boolean;
  }) => {
    if (demoModeRequested) {
      const store = createInitialDemoStore(payload.businessName, payload.ownerName);
      setDemoStore(store);
      return;
    }
    const res = await apiFetch<{ business: BusinessProfile }>('/api/business/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setBusiness(res.business);
    await loadAllLiveData();
  };

  if (!authInitialized || sessionLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="font-display text-xl font-bold text-slate-900">UDYAM SAATHI</div>
          <div className="text-sm text-slate-500">Loading your workspace...</div>
        </div>
      </div>
    );
  }

  // Show Sign-In if neither Firebase user nor Demo Mode active
  if (!firebaseUser && !demoModeRequested) {
    return (
      <SignInScreen
        onGoogleSignIn={handleGoogleSignIn}
        onStartDemoMode={() => {
          setDemoModeRequested(true);
          setDemoStore(null);
        }}
        authLoading={authLoading}
        authError={authError}
      />
    );
  }

  // Show First-Time Business Setup if no business profile yet
  const activeBusiness = demoModeRequested ? demoStore?.business ?? null : business;
  if (!activeBusiness || !activeBusiness.onboardingCompleted) {
    return (
      <OnboardingScreen
        isDemoMode={demoModeRequested}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  // Unified Demo vs Live Handlers
  const isDemoSession = demoModeRequested && demoStore !== null;
  const effectiveDashboard = isDemoSession
    ? computeDemoDashboard(demoStore)
    : dashboard;
  const effectiveProducts = isDemoSession ? demoStore.products : products;
  const effectiveCustomers = isDemoSession ? demoStore.customers : customers;
  const effectiveQuotations = isDemoSession ? demoStore.quotations : quotations;
  const effectiveFestivals = isDemoSession ? demoStore.festivals : festivals;
  const effectiveOpportunities = isDemoSession ? demoStore.opportunities : opportunities;
  const effectiveRiskAlerts = isDemoSession ? demoStore.riskAlerts : riskAlerts;
  const effectiveFollowUps = isDemoSession ? demoStore.followUps : followUps;
  const effectiveNotifications = isDemoSession
    ? demoStore.notifications
    : dashboard?.unreadNotifications ?? [];

  const recalcLinesLocally = (
    lines: Array<{
      productId: number | null;
      productName: string;
      quantity: number;
      unit: string;
      confidence?: number;
      needsReview?: boolean;
    }>,
    catalog: Product[]
  ): { items: QuotationLine[]; totalAmount: number } => {
    const items: QuotationLine[] = lines.map((l) => {
      const prod = l.productId ? catalog.find((p) => p.id === l.productId) : undefined;
      if (!prod) {
        return {
          productId: null,
          productName: l.productName,
          quantity: l.quantity,
          unit: l.unit,
          unitPrice: 0,
          lineTotal: 0,
          availableStock: 0,
          availabilityStatus: 'Not in Inventory',
          confidence: l.confidence ?? 0.5,
          needsReview: true,
        };
      }
      const lineTotal = Math.round(l.quantity * prod.sellingPrice * 100) / 100;
      const availabilityStatus =
        prod.availableQuantity < l.quantity
          ? 'Insufficient Stock'
          : prod.availableQuantity <= prod.minStockLevel
          ? 'Low Stock'
          : 'Available';
      return {
        productId: prod.id,
        productName: prod.name,
        quantity: l.quantity,
        unit: prod.unit,
        unitPrice: prod.sellingPrice,
        lineTotal,
        availableStock: prod.availableQuantity,
        availabilityStatus,
        confidence: l.confidence ?? 1,
        needsReview: Boolean(l.needsReview) || availabilityStatus === 'Insufficient Stock',
      };
    });
    const totalAmount = Math.round(items.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
    return { items, totalAmount };
  };

  return (
    <SidebarLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      business={activeBusiness}
      userEmail={firebaseUser?.email}
      isDemoSession={isDemoSession}
      notifications={effectiveNotifications}
      onMarkNotificationsRead={async () => {
        if (isDemoSession) {
          setDemoStore({
            ...demoStore,
            notifications: demoStore.notifications.map((n) => ({ ...n, isRead: true })),
          });
          return;
        }
        await apiFetch('/api/notifications/mark-read', { method: 'POST' });
        void loadAllLiveData();
      }}
      onSignOut={() => void handleSignOut()}
      onSwitchToGoogleAuth={() => {
        setDemoModeRequested(false);
        setDemoStore(null);
      }}
    >
      {activeTab === 'dashboard' && (
        <DashboardView
          data={effectiveDashboard}
          loading={!isDemoSession && dataLoading && !dashboard}
          onNavigate={setActiveTab}
          agentLogs={isDemoSession ? demoStore.agentLogs : agentLogs}
          onLoadAgentLogs={async () => {
            if (isDemoSession) return;
            const res = await apiFetch<{ logs: AgentLog[] }>('/api/agents/logs');
            setAgentLogs(res.logs);
          }}
        />
      )}

      {activeTab === 'photo-to-quote' && (
        <PhotoToQuoteView
          business={activeBusiness}
          products={effectiveProducts}
          customers={effectiveCustomers}
          geminiConfigured={geminiConfigured}
          isDemoSession={isDemoSession}
          onExtractImage={async (imageDataUrl, mimeType) => {
            if (isDemoSession) {
              throw new Error(
                'Live Gemini Vision photo reading requires signing in with Google. Use "Try Sample Handwritten Order" to test the workflow in Demo Mode.'
              );
            }
            return await apiFetch('/api/photo-to-quote/extract', {
              method: 'POST',
              body: JSON.stringify({ imageDataUrl, mimeType }),
            });
          }}
          onLoadSampleOrder={async () => {
            if (isDemoSession) {
              const sampleRaw = [
                { name: 'Refined Sugar', qty: 1, unit: 'kg', conf: 0.96 },
                { name: 'Sunflower Oil', qty: 2, unit: 'litre', conf: 0.94 },
                { name: 'Parle-G Biscuits', qty: 5, unit: 'pack', conf: 0.98 },
                { name: 'Basmati Rice', qty: 3, unit: 'kg', conf: 0.91 },
              ];
              const mapped = sampleRaw.map((r) => {
                const found = demoStore.products.find((p) => p.name === r.name);
                return {
                  productId: found?.id ?? null,
                  productName: found?.name ?? r.name,
                  quantity: r.qty,
                  unit: found?.unit ?? r.unit,
                  confidence: r.conf,
                  needsReview: !found,
                };
              });
              const checked = recalcLinesLocally(mapped, demoStore.products);
              return {
                orderId: null,
                customerName: '',
                extractedText: '1 kg sugar\n2 litre sunflower oil\n5 Parle-G biscuits\n3 kg rice',
                items: checked.items,
                totalAmount: checked.totalAmount,
              };
            }
            return await apiFetch('/api/photo-to-quote/demo-sample', { method: 'POST' });
          }}
          onRecalculateLines={async (lines) => {
            if (isDemoSession) {
              return recalcLinesLocally(lines, demoStore.products);
            }
            return await apiFetch('/api/photo-to-quote/recalculate', {
              method: 'POST',
              body: JSON.stringify({ lines }),
            });
          }}
          onCreateQuotation={async (payload) => {
            if (isDemoSession) {
              const checked = recalcLinesLocally(payload.lines, demoStore.products);
              const nextId = demoStore.quotations.length + 1;
              const newQuote: Quotation = {
                id: Date.now(),
                quotationNumber: `QT-2026-${String(nextId + 14).padStart(3, '0')}`,
                customerId: payload.customerId,
                customerName: payload.customerName,
                customerPhone: payload.customerPhone,
                status: checked.items.some((i) => i.needsReview)
                  ? 'Needs Review'
                  : 'Pending Approval',
                totalAmount: checked.totalAmount,
                notes: payload.notes,
                approvedAt: null,
                createdAt: new Date().toISOString(),
                items: checked.items,
              };
              setDemoStore({
                ...demoStore,
                quotations: [newQuote, ...demoStore.quotations],
                agentLogs: [
                  {
                    id: Date.now(),
                    agentName: 'Quotation Generation Agent',
                    task: `Created quotation ${newQuote.quotationNumber}`,
                    resultSummary: `Draft saved for ${newQuote.customerName} (₹${newQuote.totalAmount}).`,
                    status: 'Demo Mode',
                    durationMs: 22,
                    createdAt: new Date().toISOString(),
                  },
                  ...demoStore.agentLogs,
                ],
              });
              return newQuote;
            }
            const res = await apiFetch<{ quotation: Quotation; items: QuotationLine[] }>(
              '/api/quotations',
              {
                method: 'POST',
                body: JSON.stringify(payload),
              }
            );
            const fullQuote = { ...res.quotation, items: res.items };
            await loadAllLiveData();
            return fullQuote;
          }}
          onApproveQuotation={async (quotationId) => {
            if (isDemoSession) {
              let updatedQuote: Quotation | null = null;
              const nextQuotes = demoStore.quotations.map((q) => {
                if (q.id === quotationId) {
                  updatedQuote = {
                    ...q,
                    status: 'Approved',
                    approvedAt: new Date().toISOString(),
                  };
                  return updatedQuote;
                }
                return q;
              });
              setDemoStore({ ...demoStore, quotations: nextQuotes });
              return updatedQuote!;
            }
            const res = await apiFetch<{ quotation: Quotation }>(
              `/api/quotations/${quotationId}/approve`,
              { method: 'POST' }
            );
            await loadAllLiveData();
            const found = quotations.find((q) => q.id === quotationId);
            return { ...res.quotation, items: found?.items ?? [] };
          }}
        />
      )}

      {activeTab === 'quotations' && (
        <QuotationsView
          business={activeBusiness}
          quotations={effectiveQuotations}
          products={effectiveProducts}
          onGoToPhotoToQuote={() => setActiveTab('photo-to-quote')}
          onApprove={async (id) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                quotations: demoStore.quotations.map((q) =>
                  q.id === id ? { ...q, status: 'Approved', approvedAt: new Date().toISOString() } : q
                ),
              });
              return;
            }
            await apiFetch(`/api/quotations/${id}/approve`, { method: 'POST' });
            await loadAllLiveData();
          }}
          onReject={async (id) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                quotations: demoStore.quotations.map((q) =>
                  q.id === id ? { ...q, status: 'Rejected' } : q
                ),
              });
              return;
            }
            await apiFetch(`/api/quotations/${id}/reject`, { method: 'POST' });
            await loadAllLiveData();
          }}
          onUpdate={async (id, payload) => {
            if (isDemoSession) {
              const checked = recalcLinesLocally(payload.lines, demoStore.products);
              setDemoStore({
                ...demoStore,
                quotations: demoStore.quotations.map((q) =>
                  q.id === id
                    ? {
                        ...q,
                        customerName: payload.customerName,
                        items: checked.items,
                        totalAmount: checked.totalAmount,
                        status: checked.items.some((i) => i.needsReview)
                          ? 'Needs Review'
                          : 'Pending Approval',
                      }
                    : q
                ),
              });
              return;
            }
            await apiFetch(`/api/quotations/${id}`, {
              method: 'PATCH',
              body: JSON.stringify(payload),
            });
            await loadAllLiveData();
          }}
          onConvertToSale={async (id, paymentMethod, paidAmount) => {
            if (isDemoSession) {
              const q = demoStore.quotations.find((x) => x.id === id);
              if (!q) return;
              // Prevent negative stock in Demo Mode
              for (const item of q.items) {
                if (item.productId) {
                  const p = demoStore.products.find((pr) => pr.id === item.productId);
                  if (p && p.availableQuantity < item.quantity) {
                    throw new Error(
                      `Insufficient stock for "${p.name}". Available: ${p.availableQuantity} ${p.unit}.`
                    );
                  }
                }
              }
              const nextProducts = demoStore.products.map((p) => {
                const used = q.items.find((i) => i.productId === p.id);
                return used
                  ? {
                      ...p,
                      availableQuantity: Math.max(
                        0,
                        Math.round((p.availableQuantity - used.quantity) * 100) / 100
                      ),
                    }
                  : p;
              });
              const unpaid = Math.max(0, q.totalAmount - paidAmount);
              const nextCustomers = demoStore.customers.map((c) =>
                c.id === q.customerId
                  ? {
                      ...c,
                      totalPurchases: c.totalPurchases + q.totalAmount,
                      outstandingBalance: c.outstandingBalance + unpaid,
                    }
                  : c
              );
              setDemoStore({
                ...demoStore,
                products: nextProducts,
                customers: nextCustomers,
                quotations: demoStore.quotations.map((x) =>
                  x.id === id ? { ...x, status: 'Converted to Sale' } : x
                ),
                todaysSales: demoStore.todaysSales + q.totalAmount,
              });
              return;
            }
            await apiFetch(`/api/quotations/${id}/convert-to-sale`, {
              method: 'POST',
              body: JSON.stringify({ paymentMethod, paidAmount }),
            });
            await loadAllLiveData();
          }}
        />
      )}

      {activeTab === 'festivals' && (
        <FestivalIntelligenceView
          festivals={effectiveFestivals}
          products={effectiveProducts}
          geminiConfigured={geminiConfigured}
          onGoToInventory={() => setActiveTab('inventory')}
          onRefreshForecast={async () => {
            if (isDemoSession) return;
            await apiFetch('/api/festivals/analyze', { method: 'POST' });
            await loadAllLiveData();
          }}
        />
      )}

      {activeTab === 'opportunities' && (
        <OpportunityHunterView
          opportunities={effectiveOpportunities}
          mode={isDemoSession ? 'demo' : opportunityMode}
          onCreateOfferQuote={() => setActiveTab('photo-to-quote')}
          onScan={async () => {
            if (isDemoSession) return;
            const res = await apiFetch<{ mode: string; opportunities: Opportunity[] }>(
              '/api/opportunities/scan',
              { method: 'POST' }
            );
            setOpportunities(res.opportunities);
            setOpportunityMode(res.mode);
            await loadAllLiveData();
          }}
        />
      )}

      {activeTab === 'inventory' && (
        <InventoryView
          products={effectiveProducts}
          onAddProduct={async (data) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                products: [...demoStore.products, { ...data, id: Date.now() }],
              });
              return;
            }
            await apiFetch('/api/inventory', {
              method: 'POST',
              body: JSON.stringify(data),
            });
            await loadAllLiveData();
          }}
          onUpdateProduct={async (id, data) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                products: demoStore.products.map((p) => (p.id === id ? { ...data, id } : p)),
              });
              return;
            }
            await apiFetch(`/api/inventory/${id}`, {
              method: 'PATCH',
              body: JSON.stringify(data),
            });
            await loadAllLiveData();
          }}
          onDeleteProduct={async (id) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                products: demoStore.products.filter((p) => p.id !== id),
              });
              return;
            }
            await apiFetch(`/api/inventory/${id}`, { method: 'DELETE' });
            await loadAllLiveData();
          }}
          onAdjustStock={async (id, delta) => {
            if (isDemoSession) {
              const prod = demoStore.products.find((p) => p.id === id);
              if (prod && prod.availableQuantity + delta < 0) {
                throw new Error('Cannot reduce stock below zero.');
              }
              setDemoStore({
                ...demoStore,
                products: demoStore.products.map((p) =>
                  p.id === id
                    ? { ...p, availableQuantity: Math.max(0, p.availableQuantity + delta) }
                    : p
                ),
              });
              return;
            }
            await apiFetch(`/api/inventory/${id}/adjust`, {
              method: 'POST',
              body: JSON.stringify({ delta, reason: delta > 0 ? 'Restock' : 'Adjustment' }),
            });
            await loadAllLiveData();
          }}
        />
      )}

      {activeTab === 'customers' && (
        <CustomersView
          customers={effectiveCustomers}
          onAddCustomer={async (data) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                customers: [
                  ...demoStore.customers,
                  { ...data, id: Date.now(), totalPurchases: 0, lastOrderAt: null },
                ],
              });
              return;
            }
            await apiFetch('/api/customers', {
              method: 'POST',
              body: JSON.stringify(data),
            });
            await loadAllLiveData();
          }}
          onUpdateCustomer={async (id, data) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                customers: demoStore.customers.map((c) =>
                  c.id === id ? { ...c, ...data } : c
                ),
              });
              return;
            }
            await apiFetch(`/api/customers/${id}`, {
              method: 'PATCH',
              body: JSON.stringify(data),
            });
            await loadAllLiveData();
          }}
          onRecordPayment={async (customerId, amount, method) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                customers: demoStore.customers.map((c) =>
                  c.id === customerId
                    ? { ...c, outstandingBalance: Math.max(0, c.outstandingBalance - amount) }
                    : c
                ),
              });
              return;
            }
            await apiFetch(`/api/customers/${customerId}/payments`, {
              method: 'POST',
              body: JSON.stringify({ amount, method }),
            });
            await loadAllLiveData();
          }}
        />
      )}

      {activeTab === 'risk-alerts' && (
        <RiskAlertsView
          alerts={effectiveRiskAlerts}
          onScan={async () => {
            if (isDemoSession) return;
            await apiFetch('/api/risk-alerts/scan', { method: 'POST' });
            await loadAllLiveData();
          }}
          onResolve={async (id) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                riskAlerts: demoStore.riskAlerts.map((a) =>
                  a.id === id ? { ...a, isResolved: true } : a
                ),
              });
              return;
            }
            await apiFetch(`/api/risk-alerts/${id}/resolve`, { method: 'PATCH' });
            await loadAllLiveData();
          }}
        />
      )}

      {activeTab === 'lost-sales' && (
        <LostSalesRecoveryView
          followUps={effectiveFollowUps}
          onScan={async () => {
            if (isDemoSession) return;
            await apiFetch('/api/follow-ups/scan', { method: 'POST' });
            await loadAllLiveData();
          }}
          onUpdateFollowUp={async (id, patch) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                followUps: demoStore.followUps.map((f) =>
                  f.id === id ? { ...f, ...patch } : f
                ),
              });
              return;
            }
            await apiFetch(`/api/follow-ups/${id}`, {
              method: 'PATCH',
              body: JSON.stringify(patch),
            });
            await loadAllLiveData();
          }}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          business={activeBusiness}
          userEmail={firebaseUser?.email}
          geminiConfigured={geminiConfigured}
          isDemoSession={isDemoSession}
          onUpdateSettings={async (patch) => {
            if (isDemoSession) {
              setDemoStore({
                ...demoStore,
                business: { ...demoStore.business, ...patch },
              });
              return;
            }
            const res = await apiFetch<{ business: BusinessProfile }>(
              '/api/business/settings',
              {
                method: 'PATCH',
                body: JSON.stringify(patch),
              }
            );
            setBusiness(res.business);
          }}
          onLoadSampleData={
            isDemoSession
              ? undefined
              : async () => {
                  await apiFetch('/api/business/load-demo', { method: 'POST' });
                  await loadAllLiveData();
                }
          }
        />
      )}
    </SidebarLayout>
  );
}
