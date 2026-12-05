export type NavTab =
  | 'dashboard'
  | 'photo-to-quote'
  | 'quotations'
  | 'festivals'
  | 'opportunities'
  | 'inventory'
  | 'customers'
  | 'risk-alerts'
  | 'lost-sales'
  | 'settings';

export interface BusinessProfile {
  id: number;
  name: string;
  ownerName: string | null;
  phone: string | null;
  address: string | null;
  gstin: string | null;
  isDemoMode: boolean;
  onboardingCompleted: boolean;
}

export interface Product {
  id: number;
  name: string;
  categoryName: string;
  supplierName: string | null;
  supplierPhone: string | null;
  unit: string;
  sellingPrice: number;
  purchasePrice: number;
  availableQuantity: number;
  minStockLevel: number;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string | null;
  totalPurchases: number;
  outstandingBalance: number;
  creditLimit: number;
  lastOrderAt: string | null;
}

export interface QuotationLine {
  id?: number;
  rawName?: string;
  productId: number | null;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  lineTotal: number;
  availableStock: number;
  availabilityStatus:
    | 'Available'
    | 'Low Stock'
    | 'Insufficient Stock'
    | 'Not in Inventory';
  confidence: number;
  needsReview: boolean;
}

export type QuotationStatus =
  | 'Draft'
  | 'Needs Review'
  | 'Pending Approval'
  | 'Approved'
  | 'Converted to Sale'
  | 'Rejected';

export interface Quotation {
  id: number;
  quotationNumber: string;
  customerId: number | null;
  customerName: string;
  customerPhone: string | null;
  status: QuotationStatus;
  totalAmount: number;
  notes: string | null;
  approvedAt: string | null;
  createdAt: string;
  items: QuotationLine[];
}

export interface FestivalItemSuggestion {
  productName: string;
  expectedDemandIncrease: string;
  suggestedRestockQty: number;
  unit: string;
}

export interface FestivalPlan {
  id: number;
  name: string;
  festivalDate: string;
  daysRemaining: number;
  description: string;
  recommendedCategories: string;
  demandMultiplier: number;
  suggestedItems: FestivalItemSuggestion[];
  isDemo: boolean;
}

export interface Opportunity {
  id: string;
  type: 'Bundle' | 'Reorder' | 'Cross-Sell' | 'Upsell' | 'Trending';
  title: string;
  reason: string;
  recommendedAction: string;
  estimatedExtraRevenue: number | null;
  basedOn: string;
}

export interface RiskAlert {
  id: number;
  type: string;
  title: string;
  whatHappened: string;
  whyItMatters: string;
  suggestedAction: string;
  severity: 'High' | 'Medium' | 'Low';
  isResolved: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface FollowUp {
  id: number;
  customerId: number | null;
  quotationId: number | null;
  reason: string;
  customerName: string;
  customerPhone: string | null;
  draftMessage: string;
  estimatedValue: number;
  status: 'Pending' | 'Completed' | 'Dismissed';
  isDemo: boolean;
  createdAt: string;
}

export interface AgentLog {
  id: number;
  agentName: string;
  task: string;
  resultSummary: string;
  status: string;
  durationMs: number;
  createdAt: string;
}

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  linkTab: NavTab | null;
  createdAt: string;
}

export interface DashboardData {
  kpis: {
    todaysSales: number;
    pendingQuotations: number;
    outstandingPayments: number;
    lowStockCount: number;
  };
  nextFestival: FestivalPlan | null;
  salesTrend: Array<{ date: string; amount: number }>;
  recentActivity: AgentLog[];
  unreadNotifications: AppNotification[];
  openAlerts: RiskAlert[];
}
