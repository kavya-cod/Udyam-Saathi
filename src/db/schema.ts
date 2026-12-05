import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name'),
  phone: text('phone'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const businesses = pgTable(
  'businesses',
  {
    id: serial('id').primaryKey(),
    ownerUserId: integer('owner_user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    ownerName: text('owner_name'),
    phone: text('phone'),
    address: text('address'),
    gstin: text('gstin'),
    isDemoMode: boolean('is_demo_mode').default(false).notNull(),
    onboardingCompleted: boolean('onboarding_completed').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('businesses_owner_idx').on(table.ownerUserId)]
);

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('categories_business_idx').on(table.businessId)]
);

export const suppliers = pgTable(
  'suppliers',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    phone: text('phone'),
    email: text('email'),
    address: text('address'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('suppliers_business_idx').on(table.businessId)]
);

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    categoryId: integer('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    supplierId: integer('supplier_id').references(() => suppliers.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    categoryName: text('category_name').default('General').notNull(),
    supplierName: text('supplier_name'),
    supplierPhone: text('supplier_phone'),
    unit: text('unit').default('unit').notNull(),
    sku: text('sku'),
    sellingPrice: doublePrecision('selling_price').notNull(),
    purchasePrice: doublePrecision('purchase_price').default(0).notNull(),
    availableQuantity: doublePrecision('available_quantity').default(0).notNull(),
    minStockLevel: doublePrecision('min_stock_level').default(5).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('products_business_idx').on(table.businessId),
    index('products_name_idx').on(table.name),
  ]
);

export const customers = pgTable(
  'customers',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),
    address: text('address'),
    totalPurchases: doublePrecision('total_purchases').default(0).notNull(),
    outstandingBalance: doublePrecision('outstanding_balance').default(0).notNull(),
    creditLimit: doublePrecision('credit_limit').default(10000).notNull(),
    lastOrderAt: timestamp('last_order_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('customers_business_idx').on(table.businessId)]
);

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    customerId: integer('customer_id').references(() => customers.id, {
      onDelete: 'set null',
    }),
    source: text('source').default('photo_upload').notNull(),
    rawImageMime: text('raw_image_mime'),
    extractedText: text('extracted_text'),
    status: text('status').default('Extracted').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('orders_business_idx').on(table.businessId)]
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    rawName: text('raw_name').notNull(),
    matchedName: text('matched_name').notNull(),
    quantity: doublePrecision('quantity').notNull(),
    unit: text('unit').default('unit').notNull(),
    confidence: doublePrecision('confidence').default(1).notNull(),
    needsReview: boolean('needs_review').default(false).notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)]
);

export const quotations = pgTable(
  'quotations',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    customerId: integer('customer_id').references(() => customers.id, {
      onDelete: 'set null',
    }),
    orderId: integer('order_id').references(() => orders.id, {
      onDelete: 'set null',
    }),
    quotationNumber: text('quotation_number').notNull(),
    customerName: text('customer_name').default('Walk-in Customer').notNull(),
    customerPhone: text('customer_phone'),
    status: text('status').default('Pending Approval').notNull(),
    totalAmount: doublePrecision('total_amount').default(0).notNull(),
    notes: text('notes'),
    approvedAt: timestamp('approved_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('quotations_business_idx').on(table.businessId),
    index('quotations_status_idx').on(table.status),
  ]
);

export const quotationItems = pgTable(
  'quotation_items',
  {
    id: serial('id').primaryKey(),
    quotationId: integer('quotation_id')
      .references(() => quotations.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    productName: text('product_name').notNull(),
    quantity: doublePrecision('quantity').notNull(),
    unit: text('unit').default('unit').notNull(),
    unitPrice: doublePrecision('unit_price').default(0).notNull(),
    lineTotal: doublePrecision('line_total').default(0).notNull(),
    availableStock: doublePrecision('available_stock').default(0).notNull(),
    availabilityStatus: text('availability_status').default('Available').notNull(),
    confidence: doublePrecision('confidence').default(1).notNull(),
    needsReview: boolean('needs_review').default(false).notNull(),
  },
  (table) => [index('quotation_items_quotation_idx').on(table.quotationId)]
);

export const sales = pgTable(
  'sales',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    customerId: integer('customer_id').references(() => customers.id, {
      onDelete: 'set null',
    }),
    quotationId: integer('quotation_id').references(() => quotations.id, {
      onDelete: 'set null',
    }),
    invoiceNumber: text('invoice_number').notNull(),
    customerName: text('customer_name').default('Walk-in Customer').notNull(),
    totalAmount: doublePrecision('total_amount').notNull(),
    paidAmount: doublePrecision('paid_amount').default(0).notNull(),
    paymentStatus: text('payment_status').default('Paid').notNull(),
    saleDate: timestamp('sale_date').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('sales_business_idx').on(table.businessId)]
);

export const saleItems = pgTable(
  'sale_items',
  {
    id: serial('id').primaryKey(),
    saleId: integer('sale_id')
      .references(() => sales.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    productName: text('product_name').notNull(),
    quantity: doublePrecision('quantity').notNull(),
    unit: text('unit').default('unit').notNull(),
    unitPrice: doublePrecision('unit_price').notNull(),
    lineTotal: doublePrecision('line_total').notNull(),
  },
  (table) => [index('sale_items_sale_idx').on(table.saleId)]
);

export const payments = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    customerId: integer('customer_id')
      .references(() => customers.id, { onDelete: 'cascade' })
      .notNull(),
    saleId: integer('sale_id').references(() => sales.id, {
      onDelete: 'set null',
    }),
    amount: doublePrecision('amount').notNull(),
    method: text('method').default('UPI').notNull(),
    reference: text('reference'),
    paidAt: timestamp('paid_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('payments_business_idx').on(table.businessId),
    index('payments_customer_idx').on(table.customerId),
  ]
);

export const inventoryMovements = pgTable(
  'inventory_movements',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    changeQuantity: doublePrecision('change_quantity').notNull(),
    previousQuantity: doublePrecision('previous_quantity').notNull(),
    newQuantity: doublePrecision('new_quantity').notNull(),
    reason: text('reason').notNull(),
    referenceId: text('reference_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('inv_movements_business_idx').on(table.businessId),
    index('inv_movements_product_idx').on(table.productId),
  ]
);

export const agentExecutions = pgTable(
  'agent_executions',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    agentName: text('agent_name').notNull(),
    task: text('task').notNull(),
    resultSummary: text('result_summary').notNull(),
    status: text('status').default('Success').notNull(),
    detailsJson: text('details_json'),
    durationMs: integer('duration_ms').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('agent_exec_business_idx').on(table.businessId)]
);

export const riskAlerts = pgTable(
  'risk_alerts',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    type: text('type').notNull(),
    title: text('title').notNull(),
    whatHappened: text('what_happened').notNull(),
    whyItMatters: text('why_it_matters').notNull(),
    suggestedAction: text('suggested_action').notNull(),
    severity: text('severity').default('Medium').notNull(),
    isResolved: boolean('is_resolved').default(false).notNull(),
    entityType: text('entity_type'),
    entityId: integer('entity_id'),
    isDemo: boolean('is_demo').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    resolvedAt: timestamp('resolved_at'),
  },
  (table) => [index('risk_alerts_business_idx').on(table.businessId)]
);

export const followUps = pgTable(
  'follow_ups',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    customerId: integer('customer_id').references(() => customers.id, {
      onDelete: 'set null',
    }),
    quotationId: integer('quotation_id').references(() => quotations.id, {
      onDelete: 'set null',
    }),
    reason: text('reason').notNull(),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone'),
    draftMessage: text('draft_message').notNull(),
    estimatedValue: doublePrecision('estimated_value').default(0).notNull(),
    status: text('status').default('Pending').notNull(),
    isDemo: boolean('is_demo').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => [index('follow_ups_business_idx').on(table.businessId)]
);

export const festivals = pgTable(
  'festivals',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    festivalDate: text('festival_date').notNull(),
    description: text('description').notNull(),
    recommendedCategories: text('recommended_categories').notNull(),
    demandMultiplier: doublePrecision('demand_multiplier').default(1.5).notNull(),
    suggestedItemsJson: text('suggested_items_json').notNull(),
    isDemo: boolean('is_demo').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('festivals_business_idx').on(table.businessId)]
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    businessId: integer('business_id')
      .references(() => businesses.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    type: text('type').default('info').notNull(),
    isRead: boolean('is_read').default(false).notNull(),
    linkTab: text('link_tab'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('notifications_business_idx').on(table.businessId)]
);

export const usersRelations = relations(users, ({ many }) => ({
  businesses: many(businesses),
}));

export const businessesRelations = relations(businesses, ({ one, many }) => ({
  owner: one(users, {
    fields: [businesses.ownerUserId],
    references: [users.id],
  }),
  products: many(products),
  customers: many(customers),
  quotations: many(quotations),
  sales: many(sales),
}));

export const quotationsRelations = relations(quotations, ({ one, many }) => ({
  customer: one(customers, {
    fields: [quotations.customerId],
    references: [customers.id],
  }),
  items: many(quotationItems),
}));

export const quotationItemsRelations = relations(quotationItems, ({ one }) => ({
  quotation: one(quotations, {
    fields: [quotationItems.quotationId],
    references: [quotations.id],
  }),
  product: one(products, {
    fields: [quotationItems.productId],
    references: [products.id],
  }),
}));

export const salesRelations = relations(sales, ({ one, many }) => ({
  customer: one(customers, {
    fields: [sales.customerId],
    references: [customers.id],
  }),
  items: many(saleItems),
}));

export const saleItemsRelations = relations(saleItems, ({ one }) => ({
  sale: one(sales, {
    fields: [saleItems.saleId],
    references: [sales.id],
  }),
}));
