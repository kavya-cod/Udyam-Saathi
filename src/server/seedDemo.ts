import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  agentExecutions,
  categories,
  customers,
  festivals,
  followUps,
  inventoryMovements,
  notifications,
  payments,
  products,
  quotationItems,
  quotations,
  riskAlerts,
  saleItems,
  sales,
  suppliers,
} from '../db/schema.ts';

function addDaysIso(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

export async function seedBusinessDemoData(businessId: number) {
  const existingProducts = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.businessId, businessId))
    .limit(1);

  if (existingProducts.length > 0) {
    return { alreadySeeded: true };
  }

  const insertedCategories = await db
    .insert(categories)
    .values([
      { businessId, name: 'Grains & Staples', description: 'Rice, flour, pulses and sugar' },
      { businessId, name: 'Cooking Oils & Ghee', description: 'Sunflower oil, mustard oil, desi ghee' },
      { businessId, name: 'Snacks & Biscuits', description: 'Biscuits, namkeen and packaged tea' },
      { businessId, name: 'Festive & Pooja', description: 'Sweets ingredients, diyas, incense' },
    ])
    .returning();

  const catMap = new Map(insertedCategories.map((c) => [c.name, c.id]));

  const insertedSuppliers = await db
    .insert(suppliers)
    .values([
      {
        businessId,
        name: 'Mahalakshmi Wholesale Traders',
        phone: '+91 98201 44510',
        address: 'APMC Market Yard, Sector 19',
        notes: 'Delivers grains, sugar, and pulses within 24 hours',
      },
      {
        businessId,
        name: 'Kaveri Oil & FMCG Distributors',
        phone: '+91 98204 77120',
        address: 'Industrial Estate Phase 2',
        notes: 'Edible oils, biscuits, and tea stockist',
      },
    ])
    .returning();

  const sup1 = insertedSuppliers[0];
  const sup2 = insertedSuppliers[1];

  const insertedProducts = await db
    .insert(products)
    .values([
      {
        businessId,
        categoryId: catMap.get('Grains & Staples') ?? null,
        supplierId: sup1.id,
        name: 'Refined Sugar',
        categoryName: 'Grains & Staples',
        supplierName: sup1.name,
        supplierPhone: sup1.phone,
        unit: 'kg',
        sku: 'GR-SUG-01',
        sellingPrice: 46,
        purchasePrice: 40,
        availableQuantity: 8,
        minStockLevel: 15,
      },
      {
        businessId,
        categoryId: catMap.get('Cooking Oils & Ghee') ?? null,
        supplierId: sup2.id,
        name: 'Sunflower Oil',
        categoryName: 'Cooking Oils & Ghee',
        supplierName: sup2.name,
        supplierPhone: sup2.phone,
        unit: 'litre',
        sku: 'OIL-SUN-01',
        sellingPrice: 145,
        purchasePrice: 128,
        availableQuantity: 32,
        minStockLevel: 10,
      },
      {
        businessId,
        categoryId: catMap.get('Snacks & Biscuits') ?? null,
        supplierId: sup2.id,
        name: 'Parle-G Biscuits',
        categoryName: 'Snacks & Biscuits',
        supplierName: sup2.name,
        supplierPhone: sup2.phone,
        unit: 'pack',
        sku: 'SNK-PG-05',
        sellingPrice: 10,
        purchasePrice: 8.5,
        availableQuantity: 120,
        minStockLevel: 30,
      },
      {
        businessId,
        categoryId: catMap.get('Grains & Staples') ?? null,
        supplierId: sup1.id,
        name: 'Basmati Rice',
        categoryName: 'Grains & Staples',
        supplierName: sup1.name,
        supplierPhone: sup1.phone,
        unit: 'kg',
        sku: 'GR-RIC-01',
        sellingPrice: 95,
        purchasePrice: 80,
        availableQuantity: 12,
        minStockLevel: 20,
      },
      {
        businessId,
        categoryId: catMap.get('Grains & Staples') ?? null,
        supplierId: sup1.id,
        name: 'Toor Dal',
        categoryName: 'Grains & Staples',
        supplierName: sup1.name,
        supplierPhone: sup1.phone,
        unit: 'kg',
        sku: 'GR-DAL-01',
        sellingPrice: 158,
        purchasePrice: 138,
        availableQuantity: 28,
        minStockLevel: 10,
      },
      {
        businessId,
        categoryId: catMap.get('Grains & Staples') ?? null,
        supplierId: sup1.id,
        name: 'Chakki Fresh Atta',
        categoryName: 'Grains & Staples',
        supplierName: sup1.name,
        supplierPhone: sup1.phone,
        unit: 'kg',
        sku: 'GR-ATT-05',
        sellingPrice: 44,
        purchasePrice: 37,
        availableQuantity: 65,
        minStockLevel: 20,
      },
      {
        businessId,
        categoryId: catMap.get('Cooking Oils & Ghee') ?? null,
        supplierId: sup2.id,
        name: 'Pure Desi Ghee',
        categoryName: 'Cooking Oils & Ghee',
        supplierName: sup2.name,
        supplierPhone: sup2.phone,
        unit: 'litre',
        sku: 'OIL-GHE-01',
        sellingPrice: 620,
        purchasePrice: 545,
        availableQuantity: 4,
        minStockLevel: 8,
      },
      {
        businessId,
        categoryId: catMap.get('Snacks & Biscuits') ?? null,
        supplierId: sup2.id,
        name: 'Assam Tea Powder',
        categoryName: 'Snacks & Biscuits',
        supplierName: sup2.name,
        supplierPhone: sup2.phone,
        unit: 'pack',
        sku: 'SNK-TEA-250',
        sellingPrice: 135,
        purchasePrice: 112,
        availableQuantity: 24,
        minStockLevel: 8,
      },
      {
        businessId,
        categoryId: catMap.get('Festive & Pooja') ?? null,
        supplierId: sup1.id,
        name: 'Clay Diya Set (12 pcs)',
        categoryName: 'Festive & Pooja',
        supplierName: sup1.name,
        supplierPhone: sup1.phone,
        unit: 'pack',
        sku: 'FST-DIY-12',
        sellingPrice: 60,
        purchasePrice: 38,
        availableQuantity: 0,
        minStockLevel: 15,
      },
      {
        businessId,
        categoryId: catMap.get('Festive & Pooja') ?? null,
        supplierId: sup1.id,
        name: 'Besan (Gram Flour)',
        categoryName: 'Festive & Pooja',
        supplierName: sup1.name,
        supplierPhone: sup1.phone,
        unit: 'kg',
        sku: 'GR-BES-01',
        sellingPrice: 92,
        purchasePrice: 76,
        availableQuantity: 18,
        minStockLevel: 10,
      },
    ])
    .returning();

  const prodByName = new Map(insertedProducts.map((p) => [p.name, p]));

  await db.insert(inventoryMovements).values(
    insertedProducts.map((p) => ({
      businessId,
      productId: p.id,
      changeQuantity: p.availableQuantity,
      previousQuantity: 0,
      newQuantity: p.availableQuantity,
      reason: 'Initial',
      referenceId: 'DEMO-SETUP',
    }))
  );

  const insertedCustomers = await db
    .insert(customers)
    .values([
      {
        businessId,
        name: 'Annapurna Tiffin & Catering',
        phone: '+91 98112 30491',
        address: 'MG Road, Shop 14',
        totalPurchases: 28450,
        outstandingBalance: 4200,
        creditLimit: 10000,
        lastOrderAt: daysAgo(2),
      },
      {
        businessId,
        name: 'Surya Provision Mart',
        phone: '+91 98450 61204',
        address: 'Station Road, Block B',
        totalPurchases: 41200,
        outstandingBalance: 9100,
        creditLimit: 10000,
        lastOrderAt: daysAgo(1),
      },
      {
        businessId,
        name: 'Mehta Sweet & Farsan',
        phone: '+91 97650 88219',
        address: 'Main Bazaar Corner',
        totalPurchases: 19600,
        outstandingBalance: 0,
        creditLimit: 15000,
        lastOrderAt: daysAgo(16),
      },
      {
        businessId,
        name: 'Lakshmi Hostel Mess',
        phone: '+91 99001 55412',
        address: 'College Cross Lane',
        totalPurchases: 32900,
        outstandingBalance: 1850,
        creditLimit: 12000,
        lastOrderAt: daysAgo(12),
      },
    ])
    .returning();

  const [c1, c2, c3, c4] = insertedCustomers;

  const sugar = prodByName.get('Refined Sugar')!;
  const oil = prodByName.get('Sunflower Oil')!;
  const rice = prodByName.get('Basmati Rice')!;
  const dal = prodByName.get('Toor Dal')!;
  const ghee = prodByName.get('Pure Desi Ghee')!;
  const parle = prodByName.get('Parle-G Biscuits')!;
  const atta = prodByName.get('Chakki Fresh Atta')!;

  const insertedSales = await db
    .insert(sales)
    .values([
      {
        businessId,
        customerId: c1.id,
        invoiceNumber: 'INV-1041',
        customerName: c1.name,
        totalAmount: 4850,
        paidAmount: 4850,
        paymentStatus: 'Paid',
        saleDate: daysAgo(0),
      },
      {
        businessId,
        customerId: c2.id,
        invoiceNumber: 'INV-1040',
        customerName: c2.name,
        totalAmount: 6420,
        paidAmount: 3000,
        paymentStatus: 'Partial',
        saleDate: daysAgo(0),
      },
      {
        businessId,
        customerId: c3.id,
        invoiceNumber: 'INV-1039',
        customerName: c3.name,
        totalAmount: 5340,
        paidAmount: 5340,
        paymentStatus: 'Paid',
        saleDate: daysAgo(1),
      },
      {
        businessId,
        customerId: c4.id,
        invoiceNumber: 'INV-1038',
        customerName: c4.name,
        totalAmount: 4190,
        paidAmount: 4190,
        paymentStatus: 'Paid',
        saleDate: daysAgo(2),
      },
      {
        businessId,
        customerId: c1.id,
        invoiceNumber: 'INV-1037',
        customerName: c1.name,
        totalAmount: 3920,
        paidAmount: 3920,
        paymentStatus: 'Paid',
        saleDate: daysAgo(3),
      },
      {
        businessId,
        customerId: c2.id,
        invoiceNumber: 'INV-1036',
        customerName: c2.name,
        totalAmount: 5110,
        paidAmount: 5110,
        paymentStatus: 'Paid',
        saleDate: daysAgo(4),
      },
    ])
    .returning();

  await db.insert(saleItems).values([
    {
      saleId: insertedSales[0].id,
      productId: rice.id,
      productName: rice.name,
      quantity: 20,
      unit: rice.unit,
      unitPrice: rice.sellingPrice,
      lineTotal: 1900,
    },
    {
      saleId: insertedSales[0].id,
      productId: oil.id,
      productName: oil.name,
      quantity: 15,
      unit: oil.unit,
      unitPrice: oil.sellingPrice,
      lineTotal: 2175,
    },
    {
      saleId: insertedSales[0].id,
      productId: dal.id,
      productName: dal.name,
      quantity: 5,
      unit: dal.unit,
      unitPrice: dal.sellingPrice,
      lineTotal: 790,
    },
    {
      saleId: insertedSales[1].id,
      productId: rice.id,
      productName: rice.name,
      quantity: 25,
      unit: rice.unit,
      unitPrice: rice.sellingPrice,
      lineTotal: 2375,
    },
    {
      saleId: insertedSales[1].id,
      productId: oil.id,
      productName: oil.name,
      quantity: 20,
      unit: oil.unit,
      unitPrice: oil.sellingPrice,
      lineTotal: 2900,
    },
    {
      saleId: insertedSales[1].id,
      productId: sugar.id,
      productName: sugar.name,
      quantity: 25,
      unit: sugar.unit,
      unitPrice: sugar.sellingPrice,
      lineTotal: 1150,
    },
    {
      saleId: insertedSales[2].id,
      productId: ghee.id,
      productName: ghee.name,
      quantity: 5,
      unit: ghee.unit,
      unitPrice: ghee.sellingPrice,
      lineTotal: 3100,
    },
    {
      saleId: insertedSales[2].id,
      productId: atta.id,
      productName: atta.name,
      quantity: 50,
      unit: atta.unit,
      unitPrice: atta.sellingPrice,
      lineTotal: 2200,
    },
  ]);

  await db.insert(payments).values([
    {
      businessId,
      customerId: c1.id,
      saleId: insertedSales[0].id,
      amount: 4850,
      method: 'UPI',
      reference: 'UPI-409281',
      paidAt: daysAgo(0),
    },
    {
      businessId,
      customerId: c2.id,
      saleId: insertedSales[1].id,
      amount: 3000,
      method: 'Cash',
      reference: 'CASH-PART-01',
      paidAt: daysAgo(0),
    },
    {
      businessId,
      customerId: c3.id,
      saleId: insertedSales[2].id,
      amount: 5340,
      method: 'Bank Transfer',
      reference: 'NEFT-88210',
      paidAt: daysAgo(1),
    },
  ]);

  const insertedQuotes = await db
    .insert(quotations)
    .values([
      {
        businessId,
        customerId: c1.id,
        quotationNumber: 'QT-2026-014',
        customerName: c1.name,
        customerPhone: c1.phone,
        status: 'Pending Approval',
        totalAmount: 1906,
        notes: 'Weekly kitchen restock list',
        createdAt: daysAgo(0),
      },
      {
        businessId,
        customerId: c4.id,
        quotationNumber: 'QT-2026-013',
        customerName: c4.name,
        customerPhone: c4.phone,
        status: 'Approved',
        totalAmount: 3530,
        notes: 'Ready to convert to invoice',
        approvedAt: daysAgo(1),
        createdAt: daysAgo(2),
      },
      {
        businessId,
        customerId: c3.id,
        quotationNumber: 'QT-2026-012',
        customerName: c3.name,
        customerPhone: c3.phone,
        status: 'Pending Approval',
        totalAmount: 2940,
        notes: 'Festive sweets prep order',
        createdAt: daysAgo(4),
      },
    ])
    .returning();

  await db.insert(quotationItems).values([
    {
      quotationId: insertedQuotes[0].id,
      productId: sugar.id,
      productName: sugar.name,
      quantity: 5,
      unit: sugar.unit,
      unitPrice: sugar.sellingPrice,
      lineTotal: 230,
      availableStock: sugar.availableQuantity,
      availabilityStatus: 'Available',
      confidence: 0.96,
      needsReview: false,
    },
    {
      quotationId: insertedQuotes[0].id,
      productId: oil.id,
      productName: oil.name,
      quantity: 8,
      unit: oil.unit,
      unitPrice: oil.sellingPrice,
      lineTotal: 1160,
      availableStock: oil.availableQuantity,
      availabilityStatus: 'Available',
      confidence: 0.98,
      needsReview: false,
    },
    {
      quotationId: insertedQuotes[0].id,
      productId: parle.id,
      productName: parle.name,
      quantity: 12,
      unit: parle.unit,
      unitPrice: parle.sellingPrice,
      lineTotal: 120,
      availableStock: parle.availableQuantity,
      availabilityStatus: 'Available',
      confidence: 0.99,
      needsReview: false,
    },
    {
      quotationId: insertedQuotes[0].id,
      productId: rice.id,
      productName: rice.name,
      quantity: 4,
      unit: rice.unit,
      unitPrice: rice.sellingPrice,
      lineTotal: 380,
      availableStock: rice.availableQuantity,
      availabilityStatus: 'Available',
      confidence: 0.94,
      needsReview: false,
    },
    {
      quotationId: insertedQuotes[1].id,
      productId: atta.id,
      productName: atta.name,
      quantity: 30,
      unit: atta.unit,
      unitPrice: atta.sellingPrice,
      lineTotal: 1320,
      availableStock: atta.availableQuantity,
      availabilityStatus: 'Available',
      confidence: 1,
      needsReview: false,
    },
    {
      quotationId: insertedQuotes[1].id,
      productId: dal.id,
      productName: dal.name,
      quantity: 14,
      unit: dal.unit,
      unitPrice: dal.sellingPrice,
      lineTotal: 2212,
      availableStock: dal.availableQuantity,
      availabilityStatus: 'Available',
      confidence: 1,
      needsReview: false,
    },
    {
      quotationId: insertedQuotes[2].id,
      productId: ghee.id,
      productName: ghee.name,
      quantity: 4,
      unit: ghee.unit,
      unitPrice: ghee.sellingPrice,
      lineTotal: 2480,
      availableStock: ghee.availableQuantity,
      availabilityStatus: 'Low Stock',
      confidence: 0.95,
      needsReview: false,
    },
    {
      quotationId: insertedQuotes[2].id,
      productId: sugar.id,
      productName: sugar.name,
      quantity: 10,
      unit: sugar.unit,
      unitPrice: sugar.sellingPrice,
      lineTotal: 460,
      availableStock: sugar.availableQuantity,
      availabilityStatus: 'Insufficient Stock',
      confidence: 0.95,
      needsReview: true,
    },
  ]);

  await db.insert(festivals).values([
    {
      businessId,
      name: 'Pongal / Makar Sankranti',
      festivalDate: addDaysIso(18),
      description:
        'Harvest festival driving strong demand for rice, jaggery, pure ghee, and sugar.',
      recommendedCategories: 'Grains & Staples, Cooking Oils & Ghee',
      demandMultiplier: 1.65,
      suggestedItemsJson: JSON.stringify([
        { productName: 'Basmati Rice', expectedDemandIncrease: '+65%', suggestedRestockQty: 40, unit: 'kg' },
        { productName: 'Pure Desi Ghee', expectedDemandIncrease: '+80%', suggestedRestockQty: 12, unit: 'litre' },
        { productName: 'Refined Sugar', expectedDemandIncrease: '+50%', suggestedRestockQty: 30, unit: 'kg' },
      ]),
      isDemo: true,
    },
    {
      businessId,
      name: 'Ugadi',
      festivalDate: addDaysIso(54),
      description: 'New Year celebrations increasing demand for festive sweets, besan, and cooking oils.',
      recommendedCategories: 'Grains & Staples, Cooking Oils & Ghee, Festive & Pooja',
      demandMultiplier: 1.45,
      suggestedItemsJson: JSON.stringify([
        { productName: 'Sunflower Oil', expectedDemandIncrease: '+45%', suggestedRestockQty: 25, unit: 'litre' },
        { productName: 'Besan (Gram Flour)', expectedDemandIncrease: '+60%', suggestedRestockQty: 20, unit: 'kg' },
      ]),
      isDemo: true,
    },
    {
      businessId,
      name: 'Eid-ul-Fitr',
      festivalDate: addDaysIso(76),
      description: 'High demand for vermicelli, sugar, ghee, rice, and tea packs.',
      recommendedCategories: 'Grains & Staples, Cooking Oils & Ghee, Snacks & Biscuits',
      demandMultiplier: 1.75,
      suggestedItemsJson: JSON.stringify([
        { productName: 'Refined Sugar', expectedDemandIncrease: '+75%', suggestedRestockQty: 45, unit: 'kg' },
        { productName: 'Basmati Rice', expectedDemandIncrease: '+70%', suggestedRestockQty: 50, unit: 'kg' },
        { productName: 'Pure Desi Ghee', expectedDemandIncrease: '+85%', suggestedRestockQty: 15, unit: 'litre' },
      ]),
      isDemo: true,
    },
    {
      businessId,
      name: 'Onam',
      festivalDate: addDaysIso(135),
      description: 'Feast season boosting rice, cooking oil, dal, and ghee demand.',
      recommendedCategories: 'Grains & Staples, Cooking Oils & Ghee',
      demandMultiplier: 1.6,
      suggestedItemsJson: JSON.stringify([
        { productName: 'Basmati Rice', expectedDemandIncrease: '+60%', suggestedRestockQty: 40, unit: 'kg' },
        { productName: 'Toor Dal', expectedDemandIncrease: '+45%', suggestedRestockQty: 20, unit: 'kg' },
      ]),
      isDemo: true,
    },
    {
      businessId,
      name: 'Navratri',
      festivalDate: addDaysIso(168),
      description: 'Nine-night festival increasing demand for ghee, tea, pooja supplies, and biscuits.',
      recommendedCategories: 'Festive & Pooja, Cooking Oils & Ghee',
      demandMultiplier: 1.55,
      suggestedItemsJson: JSON.stringify([
        { productName: 'Pure Desi Ghee', expectedDemandIncrease: '+65%', suggestedRestockQty: 15, unit: 'litre' },
        { productName: 'Clay Diya Set (12 pcs)', expectedDemandIncrease: '+120%', suggestedRestockQty: 40, unit: 'pack' },
      ]),
      isDemo: true,
    },
    {
      businessId,
      name: 'Diwali',
      festivalDate: addDaysIso(24),
      description:
        'Peak festive shopping season for sweets ingredients, cooking oil, sugar, ghee, and decorative diyas.',
      recommendedCategories: 'Festive & Pooja, Cooking Oils & Ghee, Grains & Staples',
      demandMultiplier: 2.1,
      suggestedItemsJson: JSON.stringify([
        { productName: 'Sunflower Oil', expectedDemandIncrease: '+95%', suggestedRestockQty: 45, unit: 'litre' },
        { productName: 'Refined Sugar', expectedDemandIncrease: '+110%', suggestedRestockQty: 50, unit: 'kg' },
        { productName: 'Pure Desi Ghee', expectedDemandIncrease: '+130%', suggestedRestockQty: 20, unit: 'litre' },
        { productName: 'Clay Diya Set (12 pcs)', expectedDemandIncrease: '+180%', suggestedRestockQty: 60, unit: 'pack' },
      ]),
      isDemo: true,
    },
    {
      businessId,
      name: 'Christmas',
      festivalDate: addDaysIso(21),
      description: 'Holiday baking and gifting season increasing demand for sugar, flour, biscuits, and ghee.',
      recommendedCategories: 'Snacks & Biscuits, Grains & Staples',
      demandMultiplier: 1.4,
      suggestedItemsJson: JSON.stringify([
        { productName: 'Refined Sugar', expectedDemandIncrease: '+45%', suggestedRestockQty: 25, unit: 'kg' },
        { productName: 'Parle-G Biscuits', expectedDemandIncrease: '+40%', suggestedRestockQty: 60, unit: 'pack' },
      ]),
      isDemo: true,
    },
  ]);

  await db.insert(riskAlerts).values([
    {
      businessId,
      type: 'credit_limit',
      title: 'Surya Provision Mart is close to its credit limit',
      whatHappened: 'Outstanding balance is ₹9,100 out of a ₹10,000 credit limit (91% used).',
      whyItMatters: 'Accepting another large credit order may exceed your safe payment threshold.',
      suggestedAction: 'Request partial payment of ₹4,000 before dispatching new credit orders.',
      severity: 'High',
      entityType: 'customer',
      entityId: c2.id,
      isDemo: true,
    },
    {
      businessId,
      type: 'low_stock',
      title: 'Refined Sugar stock is running low',
      whatHappened: 'Only 8 kg left in inventory, below the minimum stock level of 15 kg.',
      whyItMatters: 'Pending quotations already request 15 kg of sugar.',
      suggestedAction: 'Reorder 40 kg from Mahalakshmi Wholesale Traders today.',
      severity: 'High',
      entityType: 'product',
      entityId: sugar.id,
      isDemo: true,
    },
    {
      businessId,
      type: 'stockout_risk',
      title: 'Clay Diya Set (12 pcs) is out of stock',
      whatHappened: 'Available quantity has reached 0 packs ahead of upcoming festive demand.',
      whyItMatters: 'Walk-in and festive buyers frequently bundle pooja items with groceries.',
      suggestedAction: 'Restock 50 packs before the festival rush begins.',
      severity: 'Medium',
      entityType: 'product',
      entityId: prodByName.get('Clay Diya Set (12 pcs)')!.id,
      isDemo: true,
    },
    {
      businessId,
      type: 'overdue_payment',
      title: 'Annapurna Tiffin & Catering has an unpaid balance',
      whatHappened: '₹4,200 remains pending on earlier credit deliveries.',
      whyItMatters: 'Keeping receivables under 7 days protects daily cash flow.',
      suggestedAction: 'Send a polite UPI payment reminder for ₹4,200.',
      severity: 'Medium',
      entityType: 'customer',
      entityId: c1.id,
      isDemo: true,
    },
  ]);

  await db.insert(followUps).values([
    {
      businessId,
      customerId: c3.id,
      quotationId: insertedQuotes[2].id,
      reason: 'Quotation QT-2026-012 pending for 4 days',
      customerName: c3.name,
      customerPhone: c3.phone,
      draftMessage:
        'Hello! Just checking whether you would like to confirm your quotation QT-2026-012 for Pure Desi Ghee and Refined Sugar (₹2,940). Let us know if you need any changes.',
      estimatedValue: 2940,
      status: 'Pending',
      isDemo: true,
    },
    {
      businessId,
      customerId: c4.id,
      quotationId: null,
      reason: 'Customer has not reordered in 12 days',
      customerName: c4.name,
      customerPhone: c4.phone,
      draftMessage:
        'Namaste! We have fresh stock of Chakki Fresh Atta and Toor Dal available at our store. Please share your weekly mess requirement whenever convenient.',
      estimatedValue: 4100,
      status: 'Pending',
      isDemo: true,
    },
  ]);

  await db.insert(agentExecutions).values([
    {
      businessId,
      agentName: 'Inventory Checking Agent',
      task: 'Verified stock levels across 10 catalog items',
      resultSummary: 'Flagged Refined Sugar, Basmati Rice, Pure Desi Ghee, and Clay Diya Set for restocking.',
      status: 'Success',
      durationMs: 42,
    },
    {
      businessId,
      agentName: 'Risk Monitoring Agent',
      task: 'Scanned customer credit limits and low stock thresholds',
      resultSummary: 'Detected 4 business alerts requiring owner review.',
      status: 'Success',
      durationMs: 65,
    },
    {
      businessId,
      agentName: 'Festival Demand Agent',
      task: 'Prepared seasonal forecast for upcoming festivals',
      resultSummary: 'Identified high demand growth for Oil, Sugar, Ghee, and Rice.',
      status: 'Demo Mode',
      durationMs: 55,
    },
  ]);

  await db.insert(notifications).values([
    {
      businessId,
      title: 'Refined Sugar is below minimum stock',
      message: 'Only 8 kg remaining (minimum level: 15 kg).',
      type: 'warning',
      linkTab: 'inventory',
    },
    {
      businessId,
      title: 'Quotation QT-2026-014 awaiting approval',
      message: 'Annapurna Tiffin & Catering order for ₹1,906 is ready for review.',
      type: 'info',
      linkTab: 'quotations',
    },
  ]);

  return { alreadySeeded: false };
}
