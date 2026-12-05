import type {
  AgentLog,
  AppNotification,
  BusinessProfile,
  Customer,
  DashboardData,
  FestivalPlan,
  FollowUp,
  Opportunity,
  Product,
  Quotation,
  RiskAlert,
} from '../types/app';

function futureIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function pastIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export interface DemoStore {
  business: BusinessProfile;
  products: Product[];
  customers: Customer[];
  quotations: Quotation[];
  festivals: FestivalPlan[];
  opportunities: Opportunity[];
  riskAlerts: RiskAlert[];
  followUps: FollowUp[];
  agentLogs: AgentLog[];
  notifications: AppNotification[];
  salesTrend: Array<{ date: string; amount: number }>;
  todaysSales: number;
}

export function createInitialDemoStore(businessName: string, ownerName: string | null): DemoStore {
  const products: Product[] = [
    {
      id: 1,
      name: 'Refined Sugar',
      categoryName: 'Grains & Staples',
      supplierName: 'Mahalakshmi Wholesale Traders',
      supplierPhone: '+91 98201 44510',
      unit: 'kg',
      sellingPrice: 46,
      purchasePrice: 40,
      availableQuantity: 8,
      minStockLevel: 15,
    },
    {
      id: 2,
      name: 'Sunflower Oil',
      categoryName: 'Cooking Oils & Ghee',
      supplierName: 'Kaveri Oil & FMCG Distributors',
      supplierPhone: '+91 98204 77120',
      unit: 'litre',
      sellingPrice: 145,
      purchasePrice: 128,
      availableQuantity: 32,
      minStockLevel: 10,
    },
    {
      id: 3,
      name: 'Parle-G Biscuits',
      categoryName: 'Snacks & Biscuits',
      supplierName: 'Kaveri Oil & FMCG Distributors',
      supplierPhone: '+91 98204 77120',
      unit: 'pack',
      sellingPrice: 10,
      purchasePrice: 8.5,
      availableQuantity: 120,
      minStockLevel: 30,
    },
    {
      id: 4,
      name: 'Basmati Rice',
      categoryName: 'Grains & Staples',
      supplierName: 'Mahalakshmi Wholesale Traders',
      supplierPhone: '+91 98201 44510',
      unit: 'kg',
      sellingPrice: 95,
      purchasePrice: 80,
      availableQuantity: 12,
      minStockLevel: 20,
    },
    {
      id: 5,
      name: 'Toor Dal',
      categoryName: 'Grains & Staples',
      supplierName: 'Mahalakshmi Wholesale Traders',
      supplierPhone: '+91 98201 44510',
      unit: 'kg',
      sellingPrice: 158,
      purchasePrice: 138,
      availableQuantity: 28,
      minStockLevel: 10,
    },
    {
      id: 6,
      name: 'Pure Desi Ghee',
      categoryName: 'Cooking Oils & Ghee',
      supplierName: 'Kaveri Oil & FMCG Distributors',
      supplierPhone: '+91 98204 77120',
      unit: 'litre',
      sellingPrice: 620,
      purchasePrice: 545,
      availableQuantity: 4,
      minStockLevel: 8,
    },
    {
      id: 7,
      name: 'Chakki Fresh Atta',
      categoryName: 'Grains & Staples',
      supplierName: 'Mahalakshmi Wholesale Traders',
      supplierPhone: '+91 98201 44510',
      unit: 'kg',
      sellingPrice: 44,
      purchasePrice: 37,
      availableQuantity: 65,
      minStockLevel: 20,
    },
    {
      id: 8,
      name: 'Clay Diya Set (12 pcs)',
      categoryName: 'Festive & Pooja',
      supplierName: 'Mahalakshmi Wholesale Traders',
      supplierPhone: '+91 98201 44510',
      unit: 'pack',
      sellingPrice: 60,
      purchasePrice: 38,
      availableQuantity: 0,
      minStockLevel: 15,
    },
  ];

  const customers: Customer[] = [
    {
      id: 1,
      name: 'Annapurna Tiffin & Catering',
      phone: '+91 98112 30491',
      address: 'MG Road, Shop 14',
      totalPurchases: 28450,
      outstandingBalance: 4200,
      creditLimit: 10000,
      lastOrderAt: pastIso(2),
    },
    {
      id: 2,
      name: 'Surya Provision Mart',
      phone: '+91 98450 61204',
      address: 'Station Road, Block B',
      totalPurchases: 41200,
      outstandingBalance: 9100,
      creditLimit: 10000,
      lastOrderAt: pastIso(1),
    },
    {
      id: 3,
      name: 'Mehta Sweet & Farsan',
      phone: '+91 97650 88219',
      address: 'Main Bazaar Corner',
      totalPurchases: 19600,
      outstandingBalance: 0,
      creditLimit: 15000,
      lastOrderAt: pastIso(16),
    },
    {
      id: 4,
      name: 'Lakshmi Hostel Mess',
      phone: '+91 99001 55412',
      address: 'College Cross Lane',
      totalPurchases: 32900,
      outstandingBalance: 1850,
      creditLimit: 12000,
      lastOrderAt: pastIso(12),
    },
  ];

  const quotations: Quotation[] = [
    {
      id: 1,
      quotationNumber: 'QT-2026-014',
      customerId: 1,
      customerName: 'Annapurna Tiffin & Catering',
      customerPhone: '+91 98112 30491',
      status: 'Pending Approval',
      totalAmount: 1890,
      notes: 'Weekly kitchen restock order',
      approvedAt: null,
      createdAt: pastIso(0),
      items: [
        {
          productId: 1,
          productName: 'Refined Sugar',
          quantity: 5,
          unit: 'kg',
          unitPrice: 46,
          lineTotal: 230,
          availableStock: 8,
          availabilityStatus: 'Available',
          confidence: 0.96,
          needsReview: false,
        },
        {
          productId: 2,
          productName: 'Sunflower Oil',
          quantity: 8,
          unit: 'litre',
          unitPrice: 145,
          lineTotal: 1160,
          availableStock: 32,
          availabilityStatus: 'Available',
          confidence: 0.98,
          needsReview: false,
        },
        {
          productId: 3,
          productName: 'Parle-G Biscuits',
          quantity: 12,
          unit: 'pack',
          unitPrice: 10,
          lineTotal: 120,
          availableStock: 120,
          availabilityStatus: 'Available',
          confidence: 0.99,
          needsReview: false,
        },
        {
          productId: 4,
          productName: 'Basmati Rice',
          quantity: 4,
          unit: 'kg',
          unitPrice: 95,
          lineTotal: 380,
          availableStock: 12,
          availabilityStatus: 'Low Stock',
          confidence: 0.94,
          needsReview: false,
        },
      ],
    },
    {
      id: 2,
      quotationNumber: 'QT-2026-013',
      customerId: 4,
      customerName: 'Lakshmi Hostel Mess',
      customerPhone: '+91 99001 55412',
      status: 'Approved',
      totalAmount: 3532,
      notes: 'Approved and ready to bill',
      approvedAt: pastIso(1),
      createdAt: pastIso(2),
      items: [
        {
          productId: 7,
          productName: 'Chakki Fresh Atta',
          quantity: 30,
          unit: 'kg',
          unitPrice: 44,
          lineTotal: 1320,
          availableStock: 65,
          availabilityStatus: 'Available',
          confidence: 1,
          needsReview: false,
        },
        {
          productId: 5,
          productName: 'Toor Dal',
          quantity: 14,
          unit: 'kg',
          unitPrice: 158,
          lineTotal: 2212,
          availableStock: 28,
          availabilityStatus: 'Available',
          confidence: 1,
          needsReview: false,
        },
      ],
    },
  ];

  const festivals: FestivalPlan[] = [
    {
      id: 1,
      name: 'Diwali',
      festivalDate: futureIso(24),
      daysRemaining: 24,
      description: 'Demand for sweets ingredients, cooking oil, sugar, and decorative diyas rises sharply.',
      recommendedCategories: 'Festive & Pooja, Cooking Oils & Ghee, Grains & Staples',
      demandMultiplier: 2.1,
      suggestedItems: [
        { productName: 'Sunflower Oil', expectedDemandIncrease: '+95%', suggestedRestockQty: 45, unit: 'litre' },
        { productName: 'Refined Sugar', expectedDemandIncrease: '+110%', suggestedRestockQty: 50, unit: 'kg' },
        { productName: 'Pure Desi Ghee', expectedDemandIncrease: '+130%', suggestedRestockQty: 20, unit: 'litre' },
        { productName: 'Clay Diya Set (12 pcs)', expectedDemandIncrease: '+180%', suggestedRestockQty: 60, unit: 'pack' },
      ],
      isDemo: true,
    },
    {
      id: 2,
      name: 'Pongal',
      festivalDate: futureIso(18),
      daysRemaining: 18,
      description: 'Harvest celebrations increase orders for basmati rice, sugar, and pure ghee.',
      recommendedCategories: 'Grains & Staples, Cooking Oils & Ghee',
      demandMultiplier: 1.65,
      suggestedItems: [
        { productName: 'Basmati Rice', expectedDemandIncrease: '+65%', suggestedRestockQty: 40, unit: 'kg' },
        { productName: 'Pure Desi Ghee', expectedDemandIncrease: '+80%', suggestedRestockQty: 12, unit: 'litre' },
      ],
      isDemo: true,
    },
    {
      id: 3,
      name: 'Christmas',
      festivalDate: futureIso(21),
      daysRemaining: 21,
      description: 'Baking and gifting season increases demand for sugar, biscuits, and flour.',
      recommendedCategories: 'Snacks & Biscuits, Grains & Staples',
      demandMultiplier: 1.4,
      suggestedItems: [
        { productName: 'Refined Sugar', expectedDemandIncrease: '+45%', suggestedRestockQty: 25, unit: 'kg' },
        { productName: 'Parle-G Biscuits', expectedDemandIncrease: '+40%', suggestedRestockQty: 60, unit: 'pack' },
      ],
      isDemo: true,
    },
    {
      id: 4,
      name: 'Ugadi',
      festivalDate: futureIso(54),
      daysRemaining: 54,
      description: 'New Year festive cooking boosts edible oil and staples demand.',
      recommendedCategories: 'Cooking Oils & Ghee, Grains & Staples',
      demandMultiplier: 1.45,
      suggestedItems: [
        { productName: 'Sunflower Oil', expectedDemandIncrease: '+45%', suggestedRestockQty: 25, unit: 'litre' },
      ],
      isDemo: true,
    },
    {
      id: 5,
      name: 'Eid',
      festivalDate: futureIso(76),
      daysRemaining: 76,
      description: 'Festive sweets preparation drives strong demand for sugar, ghee, and basmati rice.',
      recommendedCategories: 'Grains & Staples, Cooking Oils & Ghee',
      demandMultiplier: 1.75,
      suggestedItems: [
        { productName: 'Basmati Rice', expectedDemandIncrease: '+70%', suggestedRestockQty: 50, unit: 'kg' },
        { productName: 'Refined Sugar', expectedDemandIncrease: '+75%', suggestedRestockQty: 45, unit: 'kg' },
      ],
      isDemo: true,
    },
    {
      id: 6,
      name: 'Onam',
      festivalDate: futureIso(135),
      daysRemaining: 135,
      description: 'Feast season increases sales of rice, toor dal, and cooking oil.',
      recommendedCategories: 'Grains & Staples, Cooking Oils & Ghee',
      demandMultiplier: 1.6,
      suggestedItems: [
        { productName: 'Basmati Rice', expectedDemandIncrease: '+60%', suggestedRestockQty: 40, unit: 'kg' },
        { productName: 'Toor Dal', expectedDemandIncrease: '+45%', suggestedRestockQty: 20, unit: 'kg' },
      ],
      isDemo: true,
    },
    {
      id: 7,
      name: 'Navratri',
      festivalDate: futureIso(168),
      daysRemaining: 168,
      description: 'Nine-night festive season boosts pooja supplies, ghee, and snacks.',
      recommendedCategories: 'Festive & Pooja, Cooking Oils & Ghee',
      demandMultiplier: 1.55,
      suggestedItems: [
        { productName: 'Pure Desi Ghee', expectedDemandIncrease: '+65%', suggestedRestockQty: 15, unit: 'litre' },
      ],
      isDemo: true,
    },
  ];

  const opportunities: Opportunity[] = [
    {
      id: 'opp-1',
      type: 'Cross-Sell',
      title: 'Recommend Sunflower Oil with Basmati Rice orders',
      reason: 'Customers buying Basmati Rice frequently purchase cooking oil in the same order.',
      recommendedAction: 'Suggest a 1 litre or 2 litre Sunflower Oil pack when billing rice.',
      estimatedExtraRevenue: 2900,
      basedOn: 'Demo sales pattern',
    },
    {
      id: 'opp-2',
      type: 'Reorder',
      title: 'Mehta Sweet & Farsan has not reordered in 16 days',
      reason: 'They previously bought ₹19,600 in ghee and flour and have ₹0 overdue.',
      recommendedAction: 'Share fresh stock pricing for Pure Desi Ghee and Atta.',
      estimatedExtraRevenue: 3200,
      basedOn: 'Demo customer history',
    },
    {
      id: 'opp-3',
      type: 'Upsell',
      title: 'Promote 10 kg Chakki Fresh Atta family packs',
      reason: 'Plenty of stock available (65 kg) with healthy ₹7/kg store margin.',
      recommendedAction: 'Offer ₹10 off on 10 kg bags for regular households.',
      estimatedExtraRevenue: 1760,
      basedOn: 'Demo inventory margin',
    },
  ];

  const riskAlerts: RiskAlert[] = [
    {
      id: 1,
      type: 'credit_limit',
      title: 'Surya Provision Mart is close to its credit limit',
      whatHappened: 'Outstanding balance is ₹9,100 out of ₹10,000 credit limit.',
      whyItMatters: 'One more credit order could exceed your safe limit.',
      suggestedAction: 'Request ₹4,000 payment before dispatching new credit stock.',
      severity: 'High',
      isResolved: false,
      isDemo: true,
      createdAt: pastIso(0),
    },
    {
      id: 2,
      type: 'low_stock',
      title: 'Refined Sugar stock is running low',
      whatHappened: 'Only 8 kg available, below minimum stock level of 15 kg.',
      whyItMatters: 'Sugar is requested in almost every daily grocery list.',
      suggestedAction: 'Reorder 40 kg from Mahalakshmi Wholesale Traders.',
      severity: 'High',
      isResolved: false,
      isDemo: true,
      createdAt: pastIso(0),
    },
    {
      id: 3,
      type: 'stockout_risk',
      title: 'Clay Diya Set (12 pcs) is out of stock',
      whatHappened: '0 packs remaining ahead of upcoming festive shopping.',
      whyItMatters: 'Festive customers expect pooja items along with groceries.',
      suggestedAction: 'Order 50 packs before Diwali rush begins.',
      severity: 'Medium',
      isResolved: false,
      isDemo: true,
      createdAt: pastIso(1),
    },
  ];

  const followUps: FollowUp[] = [
    {
      id: 1,
      customerId: 1,
      quotationId: 1,
      reason: 'Quotation QT-2026-014 awaiting customer confirmation',
      customerName: 'Annapurna Tiffin & Catering',
      customerPhone: '+91 98112 30491',
      draftMessage:
        'Hello! Just checking whether you would like to confirm your quotation QT-2026-014 (₹1,890). Let us know if you need any changes.',
      estimatedValue: 1890,
      status: 'Pending',
      isDemo: true,
      createdAt: pastIso(0),
    },
    {
      id: 2,
      customerId: 3,
      quotationId: null,
      reason: 'Regular buyer has not reordered in 16 days',
      customerName: 'Mehta Sweet & Farsan',
      customerPhone: '+91 97650 88219',
      draftMessage:
        'Namaste! Fresh stock of Pure Desi Ghee and Refined Sugar has arrived. Let us know if you would like us to prepare a quotation for this week.',
      estimatedValue: 3200,
      status: 'Pending',
      isDemo: true,
      createdAt: pastIso(1),
    },
  ];

  const agentLogs: AgentLog[] = [
    {
      id: 1,
      agentName: 'Inventory Checking Agent',
      task: 'Checked catalog stock against minimum thresholds',
      resultSummary: 'Flagged Refined Sugar, Basmati Rice, Pure Desi Ghee, and Clay Diya Set.',
      status: 'Demo Mode',
      durationMs: 28,
      createdAt: pastIso(0),
    },
    {
      id: 2,
      agentName: 'Risk Monitoring Agent',
      task: 'Scanned customer credit limits and low stock risks',
      resultSummary: 'Detected 3 active risks needing attention.',
      status: 'Demo Mode',
      durationMs: 34,
      createdAt: pastIso(0),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 1,
      title: 'Refined Sugar is running low',
      message: '8 kg remaining (minimum level 15 kg).',
      type: 'warning',
      isRead: false,
      linkTab: 'inventory',
      createdAt: pastIso(0),
    },
    {
      id: 2,
      title: 'Pending quotation QT-2026-014',
      message: '₹1,890 order ready for your approval.',
      type: 'info',
      isRead: false,
      linkTab: 'quotations',
      createdAt: pastIso(0),
    },
  ];

  const salesTrend = [6, 5, 4, 3, 2, 1, 0].map((d, idx) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - d);
    const sampleAmounts = [4100, 5200, 3920, 5110, 4190, 5340, 11270];
    return {
      date: dt.toISOString().split('T')[0].slice(5),
      amount: sampleAmounts[idx],
    };
  });

  return {
    business: {
      id: 1,
      name: businessName,
      ownerName,
      phone: null,
      address: null,
      gstin: null,
      isDemoMode: true,
      onboardingCompleted: true,
    },
    products,
    customers,
    quotations,
    festivals: festivals.sort((a, b) => a.daysRemaining - b.daysRemaining),
    opportunities,
    riskAlerts,
    followUps,
    agentLogs,
    notifications,
    salesTrend,
    todaysSales: 11270,
  };
}

export function computeDemoDashboard(store: DemoStore): DashboardData {
  const pendingQuotations = store.quotations.filter((q) =>
    ['Draft', 'Needs Review', 'Pending Approval'].includes(q.status)
  ).length;
  const outstandingPayments = store.customers.reduce(
    (sum, c) => sum + Math.max(0, c.outstandingBalance),
    0
  );
  const lowStockCount = store.products.filter(
    (p) => p.availableQuantity <= p.minStockLevel
  ).length;

  return {
    kpis: {
      todaysSales: store.todaysSales,
      pendingQuotations,
      outstandingPayments,
      lowStockCount,
    },
    nextFestival: store.festivals[0] ?? null,
    salesTrend: store.salesTrend,
    recentActivity: store.agentLogs.slice(0, 6),
    unreadNotifications: store.notifications.filter((n) => !n.isRead),
    openAlerts: store.riskAlerts.filter((a) => !a.isResolved),
  };
}
