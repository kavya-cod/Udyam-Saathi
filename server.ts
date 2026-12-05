import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  agentExecutions,
  businesses,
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
} from './src/db/schema.ts';
import {
  type AuthRequest,
  requireAuth,
  requireBusiness,
} from './src/middleware/auth.ts';
import {
  isGeminiConfigured,
  roundMoney,
  runFestivalDemandAgent,
  runInventoryCheckingAgent,
  runLostSalesRecoveryAgent,
  runOpportunityHunterAgent,
  runPhotoOrderExtractionAgent,
  runProductMatchingAgent,
  runQuotationGenerationAgent,
  runRiskMonitoringAgent,
} from './src/server/agents.ts';
import { aiRateLimit } from './src/server/rateLimit.ts';
import { seedBusinessDemoData } from './src/server/seedDemo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

// Health & runtime mode endpoint (never exposes secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    appName: 'Udyam Saathi',
  });
});

// Current session + business profile
app.get('/api/session', requireAuth, (req: AuthRequest, res) => {
  res.json({
    user: req.dbUser,
    business: req.business ?? null,
    geminiConfigured: isGeminiConfigured(),
  });
});

// First-time business setup (business name required, owner name optional)
const setupSchema = z.object({
  businessName: z.string().trim().min(1, 'Business / Shop name is required').max(120),
  ownerName: z.string().trim().max(100).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  loadDemoData: z.boolean().optional(),
});

app.post('/api/business/setup', requireAuth, async (req: AuthRequest, res) => {
  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
    return;
  }

  try {
    const ownerName = parsed.data.ownerName?.trim() || null;
    const phone = parsed.data.phone?.trim() || null;
    const loadDemoData = Boolean(parsed.data.loadDemoData);

    let business = req.business;
    if (business) {
      const [updated] = await db
        .update(businesses)
        .set({
          name: parsed.data.businessName,
          ownerName,
          phone,
          isDemoMode: loadDemoData ? true : business.isDemoMode,
          onboardingCompleted: true,
          updatedAt: new Date(),
        })
        .where(eq(businesses.id, business.id))
        .returning();
      business = updated;
    } else {
      const [created] = await db
        .insert(businesses)
        .values({
          ownerUserId: req.dbUser!.id,
          name: parsed.data.businessName,
          ownerName,
          phone,
          isDemoMode: loadDemoData,
          onboardingCompleted: true,
        })
        .returning();
      business = created;
    }

    if (loadDemoData) {
      await seedBusinessDemoData(business.id);
    }

    res.json({ business });
  } catch (error) {
    console.error('Business setup error:', error);
    res.status(500).json({ error: 'Could not save your business details. Please try again.' });
  }
});

// Update business settings
const settingsSchema = z.object({
  name: z.string().trim().min(1, 'Business name is required').max(120),
  ownerName: z.string().trim().max(100).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  address: z.string().trim().max(250).optional().nullable(),
  gstin: z.string().trim().max(30).optional().nullable(),
  isDemoMode: z.boolean().optional(),
});

app.patch('/api/business/settings', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings' });
    return;
  }

  try {
    const [updated] = await db
      .update(businesses)
      .set({
        name: parsed.data.name,
        ownerName: parsed.data.ownerName?.trim() || null,
        phone: parsed.data.phone?.trim() || null,
        address: parsed.data.address?.trim() || null,
        gstin: parsed.data.gstin?.trim() || null,
        ...(typeof parsed.data.isDemoMode === 'boolean'
          ? { isDemoMode: parsed.data.isDemoMode }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(businesses.id, req.business!.id))
      .returning();

    res.json({ business: updated });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update business settings.' });
  }
});

app.post('/api/business/load-demo', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const result = await seedBusinessDemoData(req.business!.id);
    const [updated] = await db
      .update(businesses)
      .set({ isDemoMode: true, updatedAt: new Date() })
      .where(eq(businesses.id, req.business!.id))
      .returning();

    res.json({
      business: updated,
      alreadySeeded: result.alreadySeeded,
      message: result.alreadySeeded
        ? 'Your store already has products and data loaded.'
        : 'Sample products, customers, quotations, and alerts have been loaded.',
    });
  } catch (error) {
    console.error('Load demo data error:', error);
    res.status(500).json({ error: 'Failed to load sample store data.' });
  }
});

// Dashboard summary
app.get('/api/dashboard', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const businessId = req.business!.id;
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      allSales,
      allQuotations,
      allCustomers,
      allProducts,
      allFestivals,
      recentAgents,
      unreadNotifications,
      openAlerts,
    ] = await Promise.all([
      db
        .select()
        .from(sales)
        .where(and(eq(sales.businessId, businessId), gte(sales.saleDate, sevenDaysAgo)))
        .orderBy(desc(sales.saleDate)),
      db.select().from(quotations).where(eq(quotations.businessId, businessId)),
      db.select().from(customers).where(eq(customers.businessId, businessId)),
      db.select().from(products).where(eq(products.businessId, businessId)),
      db.select().from(festivals).where(eq(festivals.businessId, businessId)),
      db
        .select()
        .from(agentExecutions)
        .where(eq(agentExecutions.businessId, businessId))
        .orderBy(desc(agentExecutions.createdAt))
        .limit(6),
      db
        .select()
        .from(notifications)
        .where(and(eq(notifications.businessId, businessId), eq(notifications.isRead, false)))
        .orderBy(desc(notifications.createdAt))
        .limit(10),
      db
        .select()
        .from(riskAlerts)
        .where(and(eq(riskAlerts.businessId, businessId), eq(riskAlerts.isResolved, false)))
        .orderBy(desc(riskAlerts.createdAt))
        .limit(5),
    ]);

    const todaySalesTotal = roundMoney(
      allSales
        .filter((s) => new Date(s.saleDate) >= startOfToday)
        .reduce((sum, s) => sum + s.totalAmount, 0)
    );

    const pendingQuotesCount = allQuotations.filter((q) =>
      ['Draft', 'Needs Review', 'Pending Approval'].includes(q.status)
    ).length;

    const outstandingPaymentsTotal = roundMoney(
      allCustomers.reduce((sum, c) => sum + Math.max(0, c.outstandingBalance), 0)
    );

    const lowStockProducts = allProducts.filter(
      (p) => p.availableQuantity <= p.minStockLevel
    );

    // 7-day trend
    const trendMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      trendMap.set(d.toISOString().split('T')[0], 0);
    }
    for (const s of allSales) {
      const key = new Date(s.saleDate).toISOString().split('T')[0];
      if (trendMap.has(key)) {
        trendMap.set(key, roundMoney((trendMap.get(key) ?? 0) + s.totalAmount));
      }
    }
    const salesTrend = [...trendMap.entries()].map(([date, amount]) => ({
      date: date.slice(5),
      amount,
    }));

    // Next festival
    const todayMs = Date.now();
    const upcomingFestivals = allFestivals
      .map((f) => {
        const diffDays = Math.ceil(
          (new Date(f.festivalDate).getTime() - todayMs) / (1000 * 60 * 60 * 24)
        );
        return { ...f, daysRemaining: diffDays };
      })
      .filter((f) => f.daysRemaining >= 0)
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    res.json({
      kpis: {
        todaysSales: todaySalesTotal,
        pendingQuotations: pendingQuotesCount,
        outstandingPayments: outstandingPaymentsTotal,
        lowStockCount: lowStockProducts.length,
      },
      nextFestival: upcomingFestivals[0] ?? null,
      salesTrend,
      recentActivity: recentAgents,
      unreadNotifications,
      openAlerts,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

// PHOTO TO QUOTE: Extract handwritten order via Gemini Vision
const extractPhotoSchema = z.object({
  imageDataUrl: z.string().min(20),
  mimeType: z.enum(['image/jpeg', 'image/jpg', 'image/png']),
});

app.post(
  '/api/photo-to-quote/extract',
  requireAuth,
  requireBusiness,
  aiRateLimit,
  async (req: AuthRequest, res) => {
    const parsed = extractPhotoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please upload a valid JPG or PNG order image.' });
      return;
    }

    const base64Part = parsed.data.imageDataUrl.includes(',')
      ? parsed.data.imageDataUrl.split(',')[1]
      : parsed.data.imageDataUrl;

    const buffer = Buffer.from(base64Part, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be under 5 MB.' });
      return;
    }

    // Validate JPEG/PNG magic bytes
    const isJpeg =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    const isPng =
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;

    if (!isJpeg && !isPng) {
      res.status(400).json({ error: 'Only authentic JPG and PNG image files are supported.' });
      return;
    }

    try {
      const normalizedMime = isPng ? 'image/png' : 'image/jpeg';
      const extracted = await runPhotoOrderExtractionAgent({
        businessId: req.business!.id,
        imageBase64: base64Part,
        mimeType: normalizedMime,
      });

      const matchedResult = await runProductMatchingAgent({
        businessId: req.business!.id,
        extractedItems: extracted.items,
        source: 'photo_upload',
        extractedText: extracted.extractedText,
        rawImageMime: normalizedMime,
      });

      const inventoryChecked = await runInventoryCheckingAgent({
        businessId: req.business!.id,
        lines: matchedResult.matched.map((m) => ({
          rawName: m.rawName,
          productId: m.product?.id ?? null,
          productName: m.product?.name ?? m.rawName,
          quantity: m.quantity,
          unit: m.unit,
          confidence: m.confidence,
          needsReview: m.needsReview,
        })),
      });

      res.json({
        mode: 'ai',
        orderId: matchedResult.orderId,
        customerName: extracted.customerName,
        extractedText: extracted.extractedText,
        items: inventoryChecked.items,
        totalAmount: inventoryChecked.totalAmount,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to extract order.';
      if (msg.startsWith('GEMINI_NOT_CONFIGURED:')) {
        res.status(400).json({
          error: msg.replace('GEMINI_NOT_CONFIGURED:', '').trim(),
          geminiNotConfigured: true,
        });
        return;
      }
      console.error('Photo extraction error:', error);
      res.status(500).json({ error: msg });
    }
  }
);

// PHOTO TO QUOTE: Demo sample handwritten order
app.post(
  '/api/photo-to-quote/demo-sample',
  requireAuth,
  requireBusiness,
  async (req: AuthRequest, res) => {
    try {
      const sampleItems = [
        { rawName: 'sugar', quantity: 1, unit: 'kg', confidence: 0.96 },
        { rawName: 'sunflower oil', quantity: 2, unit: 'litre', confidence: 0.94 },
        { rawName: 'Parle-G biscuits', quantity: 5, unit: 'pack', confidence: 0.98 },
        { rawName: 'rice', quantity: 3, unit: 'kg', confidence: 0.91 },
      ];

      await db.insert(agentExecutions).values({
        businessId: req.business!.id,
        agentName: 'Photo Order Extraction Agent',
        task: 'Loaded built-in sample handwritten order list (Demo Mode)',
        resultSummary: 'Parsed 4 sample lines: 1 kg sugar, 2 litre sunflower oil, 5 Parle-G biscuits, 3 kg rice.',
        status: 'Demo Mode',
        durationMs: 18,
      });

      const matchedResult = await runProductMatchingAgent({
        businessId: req.business!.id,
        extractedItems: sampleItems,
        source: 'demo',
        extractedText: '1 kg sugar\n2 litre sunflower oil\n5 Parle-G biscuits\n3 kg rice',
      });

      const inventoryChecked = await runInventoryCheckingAgent({
        businessId: req.business!.id,
        lines: matchedResult.matched.map((m) => ({
          rawName: m.rawName,
          productId: m.product?.id ?? null,
          productName: m.product?.name ?? m.rawName,
          quantity: m.quantity,
          unit: m.unit,
          confidence: m.confidence,
          needsReview: m.needsReview,
        })),
      });

      res.json({
        mode: 'demo',
        orderId: matchedResult.orderId,
        customerName: '',
        extractedText: '1 kg sugar\n2 litre sunflower oil\n5 Parle-G biscuits\n3 kg rice',
        items: inventoryChecked.items,
        totalAmount: inventoryChecked.totalAmount,
      });
    } catch (error) {
      console.error('Demo sample extraction error:', error);
      res.status(500).json({ error: 'Failed to prepare sample handwritten order.' });
    }
  }
);

// Re-check lines against live inventory prices & stock
const checkLinesSchema = z.object({
  lines: z.array(
    z.object({
      rawName: z.string().optional(),
      productId: z.number().int().nullable(),
      productName: z.string().min(1),
      quantity: z.number().positive(),
      unit: z.string().min(1),
      confidence: z.number().optional(),
      needsReview: z.boolean().optional(),
    })
  ),
});

app.post('/api/photo-to-quote/recalculate', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const parsed = checkLinesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quotation line items.' });
    return;
  }

  try {
    const result = await runInventoryCheckingAgent({
      businessId: req.business!.id,
      lines: parsed.data.lines,
    });
    res.json(result);
  } catch (error) {
    console.error('Recalculate error:', error);
    res.status(500).json({ error: 'Could not recalculate prices and stock.' });
  }
});

// QUOTATIONS CRUD + Workflow
app.get('/api/quotations', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const list = await db
      .select()
      .from(quotations)
      .where(eq(quotations.businessId, req.business!.id))
      .orderBy(desc(quotations.createdAt));

    const allItems = await db
      .select()
      .from(quotationItems)
      .innerJoin(quotations, eq(quotationItems.quotationId, quotations.id))
      .where(eq(quotations.businessId, req.business!.id));

    const itemsByQuote = new Map<number, (typeof allItems)[number]['quotation_items'][]>();
    for (const row of allItems) {
      const arr = itemsByQuote.get(row.quotation_items.quotationId) ?? [];
      arr.push(row.quotation_items);
      itemsByQuote.set(row.quotation_items.quotationId, arr);
    }

    res.json({
      quotations: list.map((q) => ({
        ...q,
        items: itemsByQuote.get(q.id) ?? [],
      })),
    });
  } catch (error) {
    console.error('Get quotations error:', error);
    res.status(500).json({ error: 'Failed to load quotations.' });
  }
});

const createQuotationSchema = z.object({
  customerId: z.number().int().nullable().optional(),
  customerName: z.string().trim().max(120).default('Walk-in Customer'),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  orderId: z.number().int().nullable().optional(),
  notes: z.string().trim().max(500).optional().nullable(),
  lines: z
    .array(
      z.object({
        productId: z.number().int().nullable(),
        productName: z.string().min(1),
        quantity: z.number().positive(),
        unit: z.string().min(1),
        confidence: z.number().optional(),
        needsReview: z.boolean().optional(),
      })
    )
    .min(1, 'At least one item is required'),
});

app.post('/api/quotations', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const parsed = createQuotationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quotation data' });
    return;
  }

  try {
    const result = await runQuotationGenerationAgent({
      businessId: req.business!.id,
      customerId: parsed.data.customerId ?? null,
      customerName: parsed.data.customerName || 'Walk-in Customer',
      customerPhone: parsed.data.customerPhone ?? null,
      orderId: parsed.data.orderId ?? null,
      notes: parsed.data.notes ?? null,
      lines: parsed.data.lines,
    });
    res.status(201).json(result);
  } catch (error) {
    console.error('Create quotation error:', error);
    res.status(500).json({ error: 'Failed to generate quotation.' });
  }
});

app.patch('/api/quotations/:id', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid quotation ID.' });
    return;
  }

  const parsed = createQuotationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quotation update' });
    return;
  }

  try {
    const existing = await db
      .select()
      .from(quotations)
      .where(and(eq(quotations.id, id), eq(quotations.businessId, req.business!.id)))
      .limit(1);

    if (!existing[0]) {
      res.status(404).json({ error: 'Quotation not found.' });
      return;
    }

    if (existing[0].status === 'Converted to Sale') {
      res.status(400).json({ error: 'Completed sales cannot be edited as quotations.' });
      return;
    }

    const checked = await runInventoryCheckingAgent({
      businessId: req.business!.id,
      lines: parsed.data.lines,
    });

    const needsReview = checked.items.some(
      (i) => i.needsReview || i.availabilityStatus === 'Not in Inventory'
    );

    const [updated] = await db
      .update(quotations)
      .set({
        customerId: parsed.data.customerId ?? existing[0].customerId,
        customerName: parsed.data.customerName || 'Walk-in Customer',
        customerPhone: parsed.data.customerPhone ?? null,
        notes: parsed.data.notes ?? null,
        totalAmount: checked.totalAmount,
        status: needsReview ? 'Needs Review' : 'Pending Approval',
        updatedAt: new Date(),
      })
      .where(and(eq(quotations.id, id), eq(quotations.businessId, req.business!.id)))
      .returning();

    await db.delete(quotationItems).where(eq(quotationItems.quotationId, id));
    if (checked.items.length > 0) {
      await db.insert(quotationItems).values(
        checked.items.map((item) => ({
          quotationId: id,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
          availableStock: item.availableStock,
          availabilityStatus: item.availabilityStatus,
          confidence: item.confidence,
          needsReview: item.needsReview,
        }))
      );
    }

    res.json({ quotation: updated, items: checked.items });
  } catch (error) {
    console.error('Update quotation error:', error);
    res.status(500).json({ error: 'Failed to update quotation.' });
  }
});

app.post('/api/quotations/:id/approve', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid quotation ID.' });
    return;
  }
  try {
    const [updated] = await db
      .update(quotations)
      .set({ status: 'Approved', approvedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(quotations.id, id), eq(quotations.businessId, req.business!.id)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Quotation not found.' });
      return;
    }

    res.json({ quotation: updated });
  } catch (error) {
    console.error('Approve quotation error:', error);
    res.status(500).json({ error: 'Failed to approve quotation.' });
  }
});

app.post('/api/quotations/:id/reject', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid quotation ID.' });
    return;
  }
  try {
    const [updated] = await db
      .update(quotations)
      .set({ status: 'Rejected', updatedAt: new Date() })
      .where(and(eq(quotations.id, id), eq(quotations.businessId, req.business!.id)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Quotation not found.' });
      return;
    }

    res.json({ quotation: updated });
  } catch (error) {
    console.error('Reject quotation error:', error);
    res.status(500).json({ error: 'Failed to reject quotation.' });
  }
});

const convertSaleSchema = z.object({
  paymentMethod: z.enum(['Cash', 'UPI', 'Bank Transfer', 'Credit']).default('Cash'),
  paidAmount: z.number().min(0).optional(),
});

app.post(
  '/api/quotations/:id/convert-to-sale',
  requireAuth,
  requireBusiness,
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid quotation ID.' });
      return;
    }

    const parsed = convertSaleSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment parameters.' });
      return;
    }

    try {
      const result = await db.transaction(async (tx) => {
        const [quote] = await tx
          .select()
          .from(quotations)
          .where(and(eq(quotations.id, id), eq(quotations.businessId, req.business!.id)))
          .limit(1);

        if (!quote) {
          throw new Error('NOT_FOUND:Quotation not found.');
        }
        if (quote.status !== 'Approved') {
          throw new Error('BAD_REQUEST:Please approve the quotation before converting it to a sale.');
        }

        const qItems = await tx
          .select()
          .from(quotationItems)
          .where(eq(quotationItems.quotationId, quote.id));

        // Verify inventory & prevent negative stock
        for (const item of qItems) {
          if (item.productId) {
            const [prod] = await tx
              .select()
              .from(products)
              .where(
                and(eq(products.id, item.productId), eq(products.businessId, req.business!.id))
              )
              .limit(1);

            if (!prod) {
              throw new Error(`BAD_REQUEST:Product "${item.productName}" no longer exists in inventory.`);
            }
            if (prod.availableQuantity < item.quantity) {
              throw new Error(
                `BAD_REQUEST:Insufficient stock for "${prod.name}". Available: ${prod.availableQuantity} ${prod.unit}, Needed: ${item.quantity} ${prod.unit}.`
              );
            }
          }
        }

        const salesCountRows = await tx
          .select({ count: sql<number>`count(*)` })
          .from(sales)
          .where(eq(sales.businessId, req.business!.id));

        const invoiceNumber = `INV-${1001 + Number(salesCountRows[0]?.count ?? 0)}`;
        const paidAmount =
          parsed.data.paymentMethod === 'Credit'
            ? 0
            : roundMoney(parsed.data.paidAmount ?? quote.totalAmount);
        const clampedPaid = Math.min(quote.totalAmount, Math.max(0, paidAmount));
        const unpaid = roundMoney(quote.totalAmount - clampedPaid);
        const paymentStatus =
          unpaid <= 0 ? 'Paid' : clampedPaid > 0 ? 'Partial' : 'Pending';

        const [createdSale] = await tx
          .insert(sales)
          .values({
            businessId: req.business!.id,
            customerId: quote.customerId,
            quotationId: quote.id,
            invoiceNumber,
            customerName: quote.customerName,
            totalAmount: quote.totalAmount,
            paidAmount: clampedPaid,
            paymentStatus,
            saleDate: new Date(),
          })
          .returning();

        for (const item of qItems) {
          await tx.insert(saleItems).values({
            saleId: createdSale.id,
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
          });

          if (item.productId) {
            const [prod] = await tx
              .select()
              .from(products)
              .where(eq(products.id, item.productId))
              .limit(1);

            if (prod) {
              const newQty = roundMoney(prod.availableQuantity - item.quantity);
              await tx
                .update(products)
                .set({ availableQuantity: newQty, updatedAt: new Date() })
                .where(eq(products.id, prod.id));

              await tx.insert(inventoryMovements).values({
                businessId: req.business!.id,
                productId: prod.id,
                changeQuantity: -item.quantity,
                previousQuantity: prod.availableQuantity,
                newQuantity: newQty,
                reason: 'Sale',
                referenceId: invoiceNumber,
              });

              if (newQty <= prod.minStockLevel) {
                await tx.insert(riskAlerts).values({
                  businessId: req.business!.id,
                  type: newQty <= 0 ? 'stockout_risk' : 'low_stock',
                  title:
                    newQty <= 0
                      ? `${prod.name} is out of stock`
                      : `${prod.name} stock is running low`,
                  whatHappened: `After sale ${invoiceNumber}, remaining stock is ${newQty} ${prod.unit}.`,
                  whyItMatters: 'Low stock can delay upcoming orders.',
                  suggestedAction: `Restock ${prod.name} from ${prod.supplierName || 'your supplier'}.`,
                  severity: newQty <= 0 ? 'High' : 'Medium',
                  entityType: 'product',
                  entityId: prod.id,
                  isDemo: false,
                });
              }
            }
          }
        }

        if (quote.customerId) {
          const [cust] = await tx
            .select()
            .from(customers)
            .where(eq(customers.id, quote.customerId))
            .limit(1);

          if (cust) {
            await tx
              .update(customers)
              .set({
                totalPurchases: roundMoney(cust.totalPurchases + quote.totalAmount),
                outstandingBalance: roundMoney(cust.outstandingBalance + unpaid),
                lastOrderAt: new Date(),
                updatedAt: new Date(),
              })
              .where(eq(customers.id, cust.id));

            if (clampedPaid > 0) {
              await tx.insert(payments).values({
                businessId: req.business!.id,
                customerId: cust.id,
                saleId: createdSale.id,
                amount: clampedPaid,
                method: parsed.data.paymentMethod,
                reference: invoiceNumber,
                paidAt: new Date(),
              });
            }
          }
        }

        await tx
          .update(quotations)
          .set({ status: 'Converted to Sale', updatedAt: new Date() })
          .where(eq(quotations.id, quote.id));

        return createdSale;
      });

      res.json({ sale: result });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to convert quotation.';
      if (msg.startsWith('NOT_FOUND:')) {
        res.status(404).json({ error: msg.replace('NOT_FOUND:', '') });
        return;
      }
      if (msg.startsWith('BAD_REQUEST:')) {
        res.status(400).json({ error: msg.replace('BAD_REQUEST:', '') });
        return;
      }
      console.error('Convert to sale error:', error);
      res.status(500).json({ error: 'Could not convert quotation to sale.' });
    }
  }
);

// INVENTORY CRUD & Stock Adjustment
const productSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(120),
  categoryName: z.string().trim().min(1).max(80).default('General'),
  unit: z.string().trim().min(1).max(30).default('kg'),
  sellingPrice: z.number().nonnegative(),
  purchasePrice: z.number().nonnegative().default(0),
  availableQuantity: z.number().nonnegative(),
  minStockLevel: z.number().nonnegative().default(5),
  supplierName: z.string().trim().max(120).optional().nullable(),
  supplierPhone: z.string().trim().max(30).optional().nullable(),
});

app.get('/api/inventory', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const items = await db
      .select()
      .from(products)
      .where(eq(products.businessId, req.business!.id))
      .orderBy(products.name);
    res.json({ products: items });
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ error: 'Failed to load inventory.' });
  }
});

app.post('/api/inventory', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product data' });
    return;
  }

  try {
    const [created] = await db
      .insert(products)
      .values({
        businessId: req.business!.id,
        name: parsed.data.name,
        categoryName: parsed.data.categoryName,
        unit: parsed.data.unit,
        sellingPrice: roundMoney(parsed.data.sellingPrice),
        purchasePrice: roundMoney(parsed.data.purchasePrice),
        availableQuantity: roundMoney(parsed.data.availableQuantity),
        minStockLevel: roundMoney(parsed.data.minStockLevel),
        supplierName: parsed.data.supplierName?.trim() || null,
        supplierPhone: parsed.data.supplierPhone?.trim() || null,
      })
      .returning();

    await db.insert(inventoryMovements).values({
      businessId: req.business!.id,
      productId: created.id,
      changeQuantity: created.availableQuantity,
      previousQuantity: 0,
      newQuantity: created.availableQuantity,
      reason: 'Initial',
      referenceId: 'MANUAL-ADD',
    });

    if (created.availableQuantity <= created.minStockLevel) {
      await runRiskMonitoringAgent(req.business!.id);
    }

    res.status(201).json({ product: created });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Failed to add product.' });
  }
});

app.patch('/api/inventory/:id', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = productSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid product data.' });
    return;
  }

  try {
    const [updated] = await db
      .update(products)
      .set({
        name: parsed.data.name,
        categoryName: parsed.data.categoryName,
        unit: parsed.data.unit,
        sellingPrice: roundMoney(parsed.data.sellingPrice),
        purchasePrice: roundMoney(parsed.data.purchasePrice),
        availableQuantity: roundMoney(parsed.data.availableQuantity),
        minStockLevel: roundMoney(parsed.data.minStockLevel),
        supplierName: parsed.data.supplierName?.trim() || null,
        supplierPhone: parsed.data.supplierPhone?.trim() || null,
        updatedAt: new Date(),
      })
      .where(and(eq(products.id, id), eq(products.businessId, req.business!.id)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    res.json({ product: updated });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

app.post('/api/inventory/:id/adjust', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const adjustSchema = z.object({
    delta: z.number().refine((n) => n !== 0, 'Adjustment cannot be zero'),
    reason: z.enum(['Restock', 'Adjustment']).default('Restock'),
  });
  const parsed = adjustSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid stock adjustment.' });
    return;
  }

  try {
    const [prod] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, id), eq(products.businessId, req.business!.id)))
      .limit(1);

    if (!prod) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const newQty = roundMoney(prod.availableQuantity + parsed.data.delta);
    if (newQty < 0) {
      res.status(400).json({
        error: `Cannot reduce stock below 0. Current available stock is ${prod.availableQuantity} ${prod.unit}.`,
      });
      return;
    }

    const [updated] = await db
      .update(products)
      .set({ availableQuantity: newQty, updatedAt: new Date() })
      .where(and(eq(products.id, id), eq(products.businessId, req.business!.id)))
      .returning();

    await db.insert(inventoryMovements).values({
      businessId: req.business!.id,
      productId: prod.id,
      changeQuantity: parsed.data.delta,
      previousQuantity: prod.availableQuantity,
      newQuantity: newQty,
      reason: parsed.data.reason,
      referenceId: 'QUICK-UPDATE',
    });

    if (newQty <= updated.minStockLevel) {
      await runRiskMonitoringAgent(req.business!.id);
    }

    res.json({ product: updated });
  } catch (error) {
    console.error('Adjust stock error:', error);
    res.status(500).json({ error: 'Failed to adjust stock.' });
  }
});

app.delete('/api/inventory/:id', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  try {
    const deleted = await db
      .delete(products)
      .where(and(eq(products.id, id), eq(products.businessId, req.business!.id)))
      .returning();
    if (!deleted[0]) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

// CUSTOMERS CRUD + Payment Recording
const customerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required').max(120),
  phone: z.string().trim().min(5, 'Phone number is required').max(30),
  address: z.string().trim().max(250).optional().nullable(),
  creditLimit: z.number().nonnegative().default(10000),
  outstandingBalance: z.number().nonnegative().default(0),
});

app.get('/api/customers', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const list = await db
      .select()
      .from(customers)
      .where(eq(customers.businessId, req.business!.id))
      .orderBy(customers.name);
    res.json({ customers: list });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ error: 'Failed to load customers.' });
  }
});

app.post('/api/customers', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid customer data' });
    return;
  }
  try {
    const [created] = await db
      .insert(customers)
      .values({
        businessId: req.business!.id,
        name: parsed.data.name,
        phone: parsed.data.phone,
        address: parsed.data.address?.trim() || null,
        creditLimit: roundMoney(parsed.data.creditLimit),
        outstandingBalance: roundMoney(parsed.data.outstandingBalance),
      })
      .returning();
    res.status(201).json({ customer: created });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ error: 'Failed to add customer.' });
  }
});

app.patch('/api/customers/:id', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = customerSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid customer details.' });
    return;
  }
  try {
    const [updated] = await db
      .update(customers)
      .set({
        name: parsed.data.name,
        phone: parsed.data.phone,
        address: parsed.data.address?.trim() || null,
        creditLimit: roundMoney(parsed.data.creditLimit),
        outstandingBalance: roundMoney(parsed.data.outstandingBalance),
        updatedAt: new Date(),
      })
      .where(and(eq(customers.id, id), eq(customers.businessId, req.business!.id)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ customer: updated });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ error: 'Failed to update customer.' });
  }
});

app.get('/api/customers/:id/history', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid customer ID.' });
    return;
  }
  try {
    const [cust] = await db
      .select()
      .from(customers)
      .where(and(eq(customers.id, id), eq(customers.businessId, req.business!.id)))
      .limit(1);
    if (!cust) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const [custSales, custPayments] = await Promise.all([
      db
        .select()
        .from(sales)
        .where(and(eq(sales.customerId, id), eq(sales.businessId, req.business!.id)))
        .orderBy(desc(sales.saleDate)),
      db
        .select()
        .from(payments)
        .where(and(eq(payments.customerId, id), eq(payments.businessId, req.business!.id)))
        .orderBy(desc(payments.paidAt)),
    ]);
    res.json({ customer: cust, sales: custSales, payments: custPayments });
  } catch (error) {
    console.error('Customer history error:', error);
    res.status(500).json({ error: 'Failed to fetch customer history.' });
  }
});

app.post('/api/customers/:id/payments', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const paySchema = z.object({
    amount: z.number().positive('Payment amount must be greater than zero'),
    method: z.enum(['Cash', 'UPI', 'Bank Transfer']).default('UPI'),
    reference: z.string().trim().max(80).optional(),
  });
  const parsed = paySchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid payment amount.' });
    return;
  }

  try {
    const [cust] = await db
      .select()
      .from(customers)
      .where(and(eq(customers.id, id), eq(customers.businessId, req.business!.id)))
      .limit(1);
    if (!cust) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }

    const newBalance = Math.max(0, roundMoney(cust.outstandingBalance - parsed.data.amount));
    const [updatedCustomer] = await db
      .update(customers)
      .set({ outstandingBalance: newBalance, updatedAt: new Date() })
      .where(eq(customers.id, cust.id))
      .returning();

    const [payment] = await db
      .insert(payments)
      .values({
        businessId: req.business!.id,
        customerId: cust.id,
        amount: roundMoney(parsed.data.amount),
        method: parsed.data.method,
        reference: parsed.data.reference || null,
        paidAt: new Date(),
      })
      .returning();

    res.json({ customer: updatedCustomer, payment });
  } catch (error) {
    console.error('Record payment error:', error);
    res.status(500).json({ error: 'Failed to record payment.' });
  }
});

// FESTIVAL INTELLIGENCE
app.get('/api/festivals', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const list = await db
      .select()
      .from(festivals)
      .where(eq(festivals.businessId, req.business!.id));

    const todayMs = Date.now();
    const enriched = list
      .map((f) => ({
        ...f,
        daysRemaining: Math.ceil(
          (new Date(f.festivalDate).getTime() - todayMs) / (1000 * 60 * 60 * 24)
        ),
        suggestedItems: (() => {
          try {
            return JSON.parse(f.suggestedItemsJson);
          } catch {
            return [];
          }
        })(),
      }))
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    res.json({
      festivals: enriched,
      geminiConfigured: isGeminiConfigured(),
    });
  } catch (error) {
    console.error('Get festivals error:', error);
    res.status(500).json({ error: 'Failed to load festival intelligence.' });
  }
});

app.post(
  '/api/festivals/analyze',
  requireAuth,
  requireBusiness,
  aiRateLimit,
  async (req: AuthRequest, res) => {
    try {
      const result = await runFestivalDemandAgent(req.business!.id);
      res.json(result);
    } catch (error) {
      console.error('Analyze festivals error:', error);
      res.status(500).json({ error: 'Failed to refresh festival forecast.' });
    }
  }
);

// OPPORTUNITY HUNTER
app.get('/api/opportunities', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const result = await runOpportunityHunterAgent(req.business!.id, false);
    res.json(result);
  } catch (error) {
    console.error('Get opportunities error:', error);
    res.status(500).json({ error: 'Failed to find sales opportunities.' });
  }
});

app.post(
  '/api/opportunities/scan',
  requireAuth,
  requireBusiness,
  aiRateLimit,
  async (req: AuthRequest, res) => {
    try {
      const result = await runOpportunityHunterAgent(req.business!.id, true);
      res.json(result);
    } catch (error) {
      console.error('Scan opportunities error:', error);
      res.status(500).json({ error: 'Failed to scan sales opportunities.' });
    }
  }
);

// RISK ALERTS
app.get('/api/risk-alerts', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const alerts = await db
      .select()
      .from(riskAlerts)
      .where(eq(riskAlerts.businessId, req.business!.id))
      .orderBy(riskAlerts.isResolved, desc(riskAlerts.createdAt));
    res.json({ alerts });
  } catch (error) {
    console.error('Get risk alerts error:', error);
    res.status(500).json({ error: 'Failed to load risk alerts.' });
  }
});

app.post('/api/risk-alerts/scan', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const result = await runRiskMonitoringAgent(req.business!.id);
    res.json(result);
  } catch (error) {
    console.error('Scan risk alerts error:', error);
    res.status(500).json({ error: 'Failed to scan business risks.' });
  }
});

app.patch('/api/risk-alerts/:id/resolve', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid alert ID.' });
    return;
  }
  try {
    const [updated] = await db
      .update(riskAlerts)
      .set({ isResolved: true, resolvedAt: new Date() })
      .where(and(eq(riskAlerts.id, id), eq(riskAlerts.businessId, req.business!.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Alert not found.' });
      return;
    }
    res.json({ alert: updated });
  } catch (error) {
    console.error('Resolve alert error:', error);
    res.status(500).json({ error: 'Failed to resolve alert.' });
  }
});

// LOST SALES RECOVERY
app.get('/api/follow-ups', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const list = await db
      .select()
      .from(followUps)
      .where(eq(followUps.businessId, req.business!.id))
      .orderBy(desc(followUps.createdAt));
    res.json({ followUps: list });
  } catch (error) {
    console.error('Get follow-ups error:', error);
    res.status(500).json({ error: 'Failed to load follow-ups.' });
  }
});

app.post(
  '/api/follow-ups/scan',
  requireAuth,
  requireBusiness,
  aiRateLimit,
  async (req: AuthRequest, res) => {
    try {
      const result = await runLostSalesRecoveryAgent(req.business!.id);
      res.json(result);
    } catch (error) {
      console.error('Scan follow-ups error:', error);
      res.status(500).json({ error: 'Failed to scan lost sales.' });
    }
  }
);

app.patch('/api/follow-ups/:id', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    draftMessage: z.string().trim().min(1).max(600).optional(),
    status: z.enum(['Pending', 'Completed', 'Dismissed']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid follow-up update.' });
    return;
  }

  try {
    const [updated] = await db
      .update(followUps)
      .set({
        ...(parsed.data.draftMessage ? { draftMessage: parsed.data.draftMessage } : {}),
        ...(parsed.data.status
          ? {
              status: parsed.data.status,
              completedAt: parsed.data.status === 'Completed' ? new Date() : null,
            }
          : {}),
      })
      .where(and(eq(followUps.id, id), eq(followUps.businessId, req.business!.id)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Follow-up not found.' });
      return;
    }
    res.json({ followUp: updated });
  } catch (error) {
    console.error('Update follow-up error:', error);
    res.status(500).json({ error: 'Failed to update follow-up.' });
  }
});

// AGENT EXECUTION LOGS & NOTIFICATIONS
app.get('/api/agents/logs', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const logs = await db
      .select()
      .from(agentExecutions)
      .where(eq(agentExecutions.businessId, req.business!.id))
      .orderBy(desc(agentExecutions.createdAt))
      .limit(50);
    res.json({ logs });
  } catch (error) {
    console.error('Get agent logs error:', error);
    res.status(500).json({ error: 'Failed to load agent activity logs.' });
  }
});

app.post('/api/notifications/mark-read', requireAuth, requireBusiness, async (req: AuthRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.businessId, req.business!.id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Mark notifications read error:', error);
    res.status(500).json({ error: 'Failed to update notifications.' });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Udyam Saathi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
