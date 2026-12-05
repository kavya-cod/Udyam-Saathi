import { GoogleGenAI, Type } from '@google/genai';
import { and, desc, eq, lte, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  agentExecutions,
  customers,
  festivals,
  followUps,
  notifications,
  orderItems,
  orders,
  products,
  quotationItems,
  quotations,
  riskAlerts,
  saleItems,
  sales,
} from '../db/schema.ts';

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add a valid key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function roundMoney(val: number): number {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

export interface ExtractedRawItem {
  rawName: string;
  quantity: number;
  unit: string;
  confidence: number;
}

export interface MatchedQuoteLine {
  rawName: string;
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

async function logAgentExecution(params: {
  businessId: number;
  agentName: string;
  task: string;
  resultSummary: string;
  status: 'Success' | 'Needs Review' | 'Demo Mode' | 'Failed';
  details?: unknown;
  durationMs: number;
}) {
  await db.insert(agentExecutions).values({
    businessId: params.businessId,
    agentName: params.agentName,
    task: params.task,
    resultSummary: params.resultSummary,
    status: params.status,
    detailsJson: params.details ? JSON.stringify(params.details) : null,
    durationMs: params.durationMs,
  });
}

/**
 * AGENT 1: Photo Order Extraction Agent (Gemini Vision)
 */
export async function runPhotoOrderExtractionAgent(params: {
  businessId: number;
  imageBase64: string;
  mimeType: string;
}) {
  const start = Date.now();
  if (!isGeminiConfigured()) {
    await logAgentExecution({
      businessId: params.businessId,
      agentName: 'Photo Order Extraction Agent',
      task: 'Attempted to read uploaded handwritten order image',
      resultSummary:
        'Gemini API key not configured on server. Cannot run live Vision extraction.',
      status: 'Failed',
      durationMs: Date.now() - start,
    });
    throw new Error(
      'GEMINI_NOT_CONFIGURED: Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or use the "Try Sample Handwritten Order" demo button.'
    );
  }

  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.imageBase64,
          },
        },
        {
          text: `You are reading a handwritten or typed Indian shop customer order list (often sent via WhatsApp).
Extract every product line carefully:
- customerName: customer or shop name if written at top/bottom, else empty string.
- extractedText: plain transcription of all lines.
- items: array of { rawName, quantity, unit, confidence }.
  - rawName: clean product name (e.g., "sugar", "sunflower oil", "Parle-G biscuits", "rice").
  - quantity: numeric quantity (default 1 if unclear).
  - unit: measurement unit such as "kg", "g", "litre", "ml", "pack", "pcs", "box", "unit".
  - confidence: number between 0 and 1 indicating legibility certainty.`,
        },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          customerName: { type: Type.STRING },
          extractedText: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rawName: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                unit: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
              },
            },
          },
        },
      },
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  let parsed: {
    customerName?: string;
    extractedText?: string;
    items?: ExtractedRawItem[];
  };
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Could not parse structured items from the uploaded image.');
  }

  const items = Array.isArray(parsed.items)
    ? parsed.items
        .filter((i) => i && typeof i.rawName === 'string' && i.rawName.trim().length > 0)
        .map((i) => ({
          rawName: i.rawName.trim(),
          quantity: Number(i.quantity) > 0 ? Number(i.quantity) : 1,
          unit: (i.unit || 'unit').trim(),
          confidence:
            typeof i.confidence === 'number'
              ? Math.max(0, Math.min(1, i.confidence))
              : 0.8,
        }))
    : [];

  await logAgentExecution({
    businessId: params.businessId,
    agentName: 'Photo Order Extraction Agent',
    task: 'Read handwritten order image using Gemini Vision',
    resultSummary: `Extracted ${items.length} product line(s) from order image.`,
    status: items.some((i) => i.confidence < 0.75) ? 'Needs Review' : 'Success',
    details: { itemCount: items.length, customerName: parsed.customerName || null },
    durationMs: Date.now() - start,
  });

  return {
    customerName: (parsed.customerName || '').trim(),
    extractedText: (parsed.extractedText || '').trim(),
    items,
  };
}

/**
 * AGENT 2: Product Matching Agent
 */
export async function runProductMatchingAgent(params: {
  businessId: number;
  extractedItems: ExtractedRawItem[];
  source?: string;
  extractedText?: string;
  rawImageMime?: string;
}) {
  const start = Date.now();
  const catalog = await db
    .select()
    .from(products)
    .where(eq(products.businessId, params.businessId));

  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const scoreMatch = (raw: string, candidate: string): number => {
    const a = normalize(raw);
    const b = normalize(candidate);
    if (!a || !b) return 0;
    if (a === b) return 1.0;
    if (b.includes(a) || a.includes(b)) return 0.9;

    const aTokens = a.split(' ').filter((t) => t.length > 1);
    const bTokens = b.split(' ').filter((t) => t.length > 1);
    if (aTokens.length === 0 || bTokens.length === 0) return 0;

    let hits = 0;
    for (const t of aTokens) {
      if (bTokens.some((bt) => bt.includes(t) || t.includes(bt))) {
        hits += 1;
      }
    }
    return hits / Math.max(aTokens.length, bTokens.length);
  };

  const matched = params.extractedItems.map((item) => {
    let bestProduct: (typeof catalog)[number] | null = null;
    let bestScore = 0;

    for (const prod of catalog) {
      const s = scoreMatch(item.rawName, prod.name);
      if (s > bestScore) {
        bestScore = s;
        bestProduct = prod;
      }
    }

    const effectiveMatch = bestScore >= 0.45 ? bestProduct : null;
    const combinedConfidence = effectiveMatch
      ? roundMoney(Math.min(item.confidence, Math.max(0.55, bestScore)))
      : roundMoney(Math.min(item.confidence, 0.4));

    return {
      rawName: item.rawName,
      product: effectiveMatch,
      quantity: item.quantity,
      unit: effectiveMatch?.unit || item.unit || 'unit',
      confidence: combinedConfidence,
      needsReview: !effectiveMatch || combinedConfidence < 0.78,
    };
  });

  const [createdOrder] = await db
    .insert(orders)
    .values({
      businessId: params.businessId,
      source: params.source ?? 'photo_upload',
      rawImageMime: params.rawImageMime ?? null,
      extractedText:
        params.extractedText ??
        params.extractedItems.map((i) => `${i.quantity} ${i.unit} ${i.rawName}`).join('\n'),
      status: matched.some((m) => m.needsReview) ? 'Needs Review' : 'Matched',
    })
    .returning();

  if (matched.length > 0) {
    await db.insert(orderItems).values(
      matched.map((m) => ({
        orderId: createdOrder.id,
        productId: m.product?.id ?? null,
        rawName: m.rawName,
        matchedName: m.product?.name ?? m.rawName,
        quantity: m.quantity,
        unit: m.unit,
        confidence: m.confidence,
        needsReview: m.needsReview,
      }))
    );
  }

  const matchedCount = matched.filter((m) => m.product !== null).length;

  await logAgentExecution({
    businessId: params.businessId,
    agentName: 'Product Matching Agent',
    task: `Matched ${params.extractedItems.length} extracted items against inventory`,
    resultSummary: `Matched ${matchedCount} of ${params.extractedItems.length} items to catalog products.`,
    status: matchedCount < params.extractedItems.length ? 'Needs Review' : 'Success',
    durationMs: Date.now() - start,
  });

  return { orderId: createdOrder.id, matched };
}

/**
 * AGENT 3: Inventory Checking Agent (deterministic DB stock & pricing)
 */
export async function runInventoryCheckingAgent(params: {
  businessId: number;
  lines: Array<{
    rawName?: string;
    productId: number | null;
    productName: string;
    quantity: number;
    unit: string;
    confidence?: number;
    needsReview?: boolean;
  }>;
}) {
  const start = Date.now();
  const catalog = await db
    .select()
    .from(products)
    .where(eq(products.businessId, params.businessId));

  const byId = new Map(catalog.map((p) => [p.id, p]));

  const evaluated: MatchedQuoteLine[] = params.lines.map((line) => {
    const qty = Number(line.quantity) > 0 ? Number(line.quantity) : 1;
    const prod = line.productId ? byId.get(line.productId) : undefined;

    if (!prod) {
      return {
        rawName: line.rawName || line.productName,
        productId: null,
        productName: line.productName,
        quantity: qty,
        unit: line.unit || 'unit',
        unitPrice: 0,
        lineTotal: 0,
        availableStock: 0,
        availabilityStatus: 'Not in Inventory',
        confidence: line.confidence ?? 0.4,
        needsReview: true,
      };
    }

    const unitPrice = roundMoney(prod.sellingPrice);
    const lineTotal = roundMoney(qty * unitPrice);
    const availableStock = prod.availableQuantity;

    let availabilityStatus: MatchedQuoteLine['availabilityStatus'] = 'Available';
    if (availableStock < qty) {
      availabilityStatus = 'Insufficient Stock';
    } else if (availableStock <= prod.minStockLevel) {
      availabilityStatus = 'Low Stock';
    }

    return {
      rawName: line.rawName || prod.name,
      productId: prod.id,
      productName: prod.name,
      quantity: qty,
      unit: prod.unit,
      unitPrice,
      lineTotal,
      availableStock,
      availabilityStatus,
      confidence: line.confidence ?? 1,
      needsReview: Boolean(line.needsReview) || availabilityStatus === 'Insufficient Stock',
    };
  });

  const totalAmount = roundMoney(
    evaluated.reduce((sum, item) => sum + item.lineTotal, 0)
  );
  const insufficientCount = evaluated.filter(
    (i) => i.availabilityStatus === 'Insufficient Stock' || i.availabilityStatus === 'Not in Inventory'
  ).length;

  await logAgentExecution({
    businessId: params.businessId,
    agentName: 'Inventory Checking Agent',
    task: `Checked stock and prices for ${evaluated.length} quotation lines`,
    resultSummary:
      insufficientCount > 0
        ? `Total ₹${totalAmount.toFixed(2)}. ${insufficientCount} item(s) have stock or catalog issues.`
        : `All ${evaluated.length} items priced from database. Total ₹${totalAmount.toFixed(2)}.`,
    status: insufficientCount > 0 ? 'Needs Review' : 'Success',
    durationMs: Date.now() - start,
  });

  return { items: evaluated, totalAmount };
}

/**
 * AGENT 4: Quotation Generation Agent (never auto-approves!)
 */
export async function runQuotationGenerationAgent(params: {
  businessId: number;
  customerId?: number | null;
  customerName: string;
  customerPhone?: string | null;
  orderId?: number | null;
  notes?: string | null;
  lines: Array<{
    productId: number | null;
    productName: string;
    quantity: number;
    unit: string;
    confidence?: number;
    needsReview?: boolean;
  }>;
}) {
  const start = Date.now();

  const checked = await runInventoryCheckingAgent({
    businessId: params.businessId,
    lines: params.lines,
  });

  const existingQuotes = await db
    .select({ count: sql<number>`count(*)` })
    .from(quotations)
    .where(eq(quotations.businessId, params.businessId));

  const nextNum = Number(existingQuotes[0]?.count ?? 0) + 1;
  const year = new Date().getFullYear();
  const quotationNumber = `QT-${year}-${String(nextNum).padStart(3, '0')}`;

  const needsReview = checked.items.some(
    (i) => i.needsReview || i.availabilityStatus === 'Not in Inventory'
  );
  const initialStatus = needsReview ? 'Needs Review' : 'Pending Approval';

  const [created] = await db
    .insert(quotations)
    .values({
      businessId: params.businessId,
      customerId: params.customerId ?? null,
      orderId: params.orderId ?? null,
      quotationNumber,
      customerName: params.customerName.trim() || 'Walk-in Customer',
      customerPhone: params.customerPhone?.trim() || null,
      status: initialStatus,
      totalAmount: checked.totalAmount,
      notes: params.notes?.trim() || null,
    })
    .returning();

  if (checked.items.length > 0) {
    await db.insert(quotationItems).values(
      checked.items.map((item) => ({
        quotationId: created.id,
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

  await db.insert(notifications).values({
    businessId: params.businessId,
    title: `Quotation ${quotationNumber} created`,
    message: `For ${created.customerName} · ₹${checked.totalAmount.toFixed(2)} (${initialStatus})`,
    type: needsReview ? 'warning' : 'info',
    linkTab: 'quotations',
  });

  await logAgentExecution({
    businessId: params.businessId,
    agentName: 'Quotation Generation Agent',
    task: `Created quotation ${quotationNumber} for ${created.customerName}`,
    resultSummary: `Saved draft quotation (${initialStatus}) worth ₹${checked.totalAmount.toFixed(2)} awaiting owner approval.`,
    status: needsReview ? 'Needs Review' : 'Success',
    durationMs: Date.now() - start,
  });

  return { quotation: created, items: checked.items };
}

/**
 * AGENT 5: Festival Demand Agent
 */
export async function runFestivalDemandAgent(businessId: number) {
  const start = Date.now();
  const [businessProducts, businessFestivals, recentSales] = await Promise.all([
    db.select().from(products).where(eq(products.businessId, businessId)),
    db.select().from(festivals).where(eq(festivals.businessId, businessId)),
    db
      .select()
      .from(sales)
      .where(eq(sales.businessId, businessId))
      .orderBy(desc(sales.saleDate))
      .limit(30),
  ]);

  if (isGeminiConfigured() && businessProducts.length > 0 && businessFestivals.length > 0) {
    const ai = getGeminiClient();
    const prompt = `You are a retail demand planner for an Indian shop.
Given these upcoming festivals: ${JSON.stringify(
      businessFestivals.map((f) => ({ id: f.id, name: f.name, date: f.festivalDate }))
    )}
And current inventory products: ${JSON.stringify(
      businessProducts.map((p) => ({
        name: p.name,
        category: p.categoryName,
        available: p.availableQuantity,
        minStock: p.minStockLevel,
        unit: p.unit,
      }))
    )}
And recent sales count: ${recentSales.length}.
For each festival, suggest 2-4 practical products from the store's inventory (or classic festival essentials) to restock, with short plain-language advice.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              festivalId: { type: Type.INTEGER },
              description: { type: Type.STRING },
              suggestedItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    productName: { type: Type.STRING },
                    expectedDemandIncrease: { type: Type.STRING },
                    suggestedRestockQty: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      },
    });

    try {
      const updates = JSON.parse((response.text ?? '[]').trim()) as Array<{
        festivalId: number;
        description: string;
        suggestedItems: Array<{
          productName: string;
          expectedDemandIncrease: string;
          suggestedRestockQty: number;
          unit: string;
        }>;
      }>;

      for (const u of updates) {
        if (u.festivalId && Array.isArray(u.suggestedItems)) {
          await db
            .update(festivals)
            .set({
              description: u.description,
              suggestedItemsJson: JSON.stringify(u.suggestedItems),
              isDemo: recentSales.length < 3,
            })
            .where(
              and(eq(festivals.id, u.festivalId), eq(festivals.businessId, businessId))
            );
        }
      }

      await logAgentExecution({
        businessId,
        agentName: 'Festival Demand Agent',
        task: 'Updated festival demand forecasts with Gemini AI',
        resultSummary: `Refreshed stocking advice for ${updates.length} upcoming festivals.`,
        status: 'Success',
        durationMs: Date.now() - start,
      });

      return { mode: 'ai', updatedCount: updates.length };
    } catch {
      // Fall through cleanly if JSON failed
    }
  }

  await logAgentExecution({
    businessId,
    agentName: 'Festival Demand Agent',
    task: 'Evaluated upcoming festival stocking plan',
    resultSummary: isGeminiConfigured()
      ? 'Evaluated catalog against seasonal festival baseline.'
      : 'Running in Demo Mode estimate using seasonal retail baselines.',
    status: isGeminiConfigured() ? 'Success' : 'Demo Mode',
    durationMs: Date.now() - start,
  });

  return {
    mode: isGeminiConfigured() ? 'baseline' : 'demo',
    updatedCount: businessFestivals.length,
  };
}

/**
 * AGENT 6: Opportunity Hunter Agent
 */
export interface OpportunityItem {
  id: string;
  type: 'Bundle' | 'Reorder' | 'Cross-Sell' | 'Upsell' | 'Trending';
  title: string;
  reason: string;
  recommendedAction: string;
  estimatedExtraRevenue: number | null;
  basedOn: string;
}

export async function runOpportunityHunterAgent(
  businessId: number,
  logExecution = false
): Promise<{ mode: 'ai' | 'data' | 'demo'; opportunities: OpportunityItem[] }> {
  const start = Date.now();
  const [allProducts, allCustomers, allSales, allSaleItems] = await Promise.all([
    db.select().from(products).where(eq(products.businessId, businessId)),
    db.select().from(customers).where(eq(customers.businessId, businessId)),
    db.select().from(sales).where(eq(sales.businessId, businessId)),
    db
      .select({
        saleId: saleItems.saleId,
        productId: saleItems.productId,
        productName: saleItems.productName,
        lineTotal: saleItems.lineTotal,
        quantity: saleItems.quantity,
      })
      .from(saleItems)
      .innerJoin(sales, eq(saleItems.saleId, sales.id))
      .where(eq(sales.businessId, businessId)),
  ]);

  const opportunities: OpportunityItem[] = [];

  // 1. Co-purchase analysis from actual sale_items
  const itemsBySale = new Map<number, string[]>();
  for (const row of allSaleItems) {
    const list = itemsBySale.get(row.saleId) ?? [];
    if (!list.includes(row.productName)) list.push(row.productName);
    itemsBySale.set(row.saleId, list);
  }

  const pairCounts = new Map<string, number>();
  for (const list of itemsBySale.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const pair = [list[i], list[j]].sort().join(' + ');
        pairCounts.set(pair, (pairCounts.get(pair) ?? 0) + 1);
      }
    }
  }

  const topPairs = [...pairCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
  for (const [pair, count] of topPairs) {
    const [p1, p2] = pair.split(' + ');
    const prod2 = allProducts.find((p) => p.name === p2);
    opportunities.push({
      id: `pair-${pair}`,
      type: 'Cross-Sell',
      title: `Recommend ${p2} with ${p1} orders`,
      reason: `Customers buying ${p1} also purchased ${p2} in ${count} recent order(s).`,
      recommendedAction: `Remind billing staff to suggest ${p2} whenever ${p1} is added to a quotation.`,
      estimatedExtraRevenue: prod2 ? roundMoney(prod2.sellingPrice * 5) : null,
      basedOn: 'Actual sales history',
    });
  }

  // 2. Customers likely to reorder
  const tenDaysAgo = Date.now() - 10 * 24 * 60 * 60 * 1000;
  for (const cust of allCustomers) {
    if (cust.lastOrderAt && cust.lastOrderAt.getTime() < tenDaysAgo) {
      opportunities.push({
        id: `reorder-${cust.id}`,
        type: 'Reorder',
        title: `${cust.name} is due for a repeat order`,
        reason: `Their last purchase was over 10 days ago (total historical business ₹${Math.round(
          cust.totalPurchases
        ).toLocaleString('en-IN')}).`,
        recommendedAction: 'Send a quick message offering fresh stock delivery this week.',
        estimatedExtraRevenue: roundMoney(Math.max(1200, cust.totalPurchases * 0.15)),
        basedOn: 'Customer purchase history',
      });
    }
  }

  // 3. Margin / Upsell opportunity on high-stock items
  const highMarginProd = [...allProducts]
    .filter((p) => p.availableQuantity > p.minStockLevel && p.sellingPrice > 100)
    .sort((a, b) => b.sellingPrice - b.purchasePrice - (a.sellingPrice - a.purchasePrice))[0];

  if (highMarginProd) {
    const margin = roundMoney(highMarginProd.sellingPrice - highMarginProd.purchasePrice);
    opportunities.push({
      id: `upsell-${highMarginProd.id}`,
      type: 'Upsell',
      title: `Promote ${highMarginProd.name} bulk packs`,
      reason: `Strong stock (${highMarginProd.availableQuantity} ${highMarginProd.unit}) with ₹${margin} margin per ${highMarginProd.unit}.`,
      recommendedAction: `Offer a small 2% bundle discount for 5+ ${highMarginProd.unit} orders.`,
      estimatedExtraRevenue: roundMoney(highMarginProd.sellingPrice * 4),
      basedOn: 'Inventory margin data',
    });
  }

  let mode: 'ai' | 'data' | 'demo' = allSales.length > 0 ? 'data' : 'demo';

  if (logExecution && isGeminiConfigured() && allProducts.length > 0) {
    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `You are a practical retail growth advisor for a small Indian shop.
Based ONLY on these products: ${JSON.stringify(
          allProducts.slice(0, 12).map((p) => ({
            name: p.name,
            price: p.sellingPrice,
            stock: p.availableQuantity,
            unit: p.unit,
          }))
        )}
and these detected signals: ${JSON.stringify(opportunities)}
Generate 1 additional simple, practical cross-sell or bundle idea for the shop owner in plain English.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              reason: { type: Type.STRING },
              recommendedAction: { type: Type.STRING },
            },
          },
        },
      });
      const idea = JSON.parse((response.text ?? '{}').trim()) as {
        title?: string;
        reason?: string;
        recommendedAction?: string;
      };
      if (idea.title && idea.reason && idea.recommendedAction) {
        opportunities.unshift({
          id: `ai-${Date.now()}`,
          type: 'Bundle',
          title: idea.title,
          reason: idea.reason,
          recommendedAction: idea.recommendedAction,
          estimatedExtraRevenue: null,
          basedOn: 'AI recommendation from store catalog',
        });
        mode = 'ai';
      }
    } catch {
      // Keep deterministic opportunities
    }
  }

  if (logExecution) {
    await logAgentExecution({
      businessId,
      agentName: 'Opportunity Hunter Agent',
      task: 'Scanned sales history, repeat buyers, and stock margins',
      resultSummary: `Found ${opportunities.length} actionable revenue opportunities.`,
      status: mode === 'demo' ? 'Demo Mode' : 'Success',
      durationMs: Date.now() - start,
    });
  }

  return { mode, opportunities };
}

/**
 * AGENT 7: Risk Monitoring Agent
 */
export async function runRiskMonitoringAgent(businessId: number) {
  const start = Date.now();
  const [lowStockProds, allCustomers, existingOpen] = await Promise.all([
    db
      .select()
      .from(products)
      .where(
        and(
          eq(products.businessId, businessId),
          lte(products.availableQuantity, products.minStockLevel)
        )
      ),
    db.select().from(customers).where(eq(customers.businessId, businessId)),
    db
      .select()
      .from(riskAlerts)
      .where(and(eq(riskAlerts.businessId, businessId), eq(riskAlerts.isResolved, false))),
  ]);

  const existingKeys = new Set(
    existingOpen.map((a) => `${a.type}:${a.entityType ?? ''}:${a.entityId ?? ''}`)
  );

  let createdCount = 0;

  for (const prod of lowStockProds) {
    const isOut = prod.availableQuantity <= 0;
    const type = isOut ? 'stockout_risk' : 'low_stock';
    const key = `${type}:product:${prod.id}`;
    if (existingKeys.has(key)) continue;

    await db.insert(riskAlerts).values({
      businessId,
      type,
      title: isOut
        ? `${prod.name} is out of stock`
        : `${prod.name} stock is running low`,
      whatHappened: isOut
        ? `Available quantity is 0 ${prod.unit}.`
        : `Only ${prod.availableQuantity} ${prod.unit} remaining (minimum level: ${prod.minStockLevel} ${prod.unit}).`,
      whyItMatters: 'Running out of daily essentials can lead to lost customer orders.',
      suggestedAction: prod.supplierName
        ? `Reorder from ${prod.supplierName}${prod.supplierPhone ? ` (${prod.supplierPhone})` : ''}.`
        : 'Add restock quantity from your supplier today.',
      severity: isOut ? 'High' : 'Medium',
      entityType: 'product',
      entityId: prod.id,
      isDemo: false,
    });
    createdCount++;
  }

  for (const cust of allCustomers) {
    if (cust.creditLimit > 0 && cust.outstandingBalance >= cust.creditLimit * 0.8) {
      const key = `credit_limit:customer:${cust.id}`;
      if (!existingKeys.has(key)) {
        const pct = Math.round((cust.outstandingBalance / cust.creditLimit) * 100);
        await db.insert(riskAlerts).values({
          businessId,
          type: 'credit_limit',
          title: `${cust.name} is approaching credit limit`,
          whatHappened: `Outstanding balance is ₹${cust.outstandingBalance.toLocaleString(
            'en-IN'
          )} (${pct}% of ₹${cust.creditLimit.toLocaleString('en-IN')} limit).`,
          whyItMatters: 'Further credit sales increase risk of delayed cash recovery.',
          suggestedAction: 'Collect a partial payment before approving more credit orders.',
          severity: pct >= 95 ? 'High' : 'Medium',
          entityType: 'customer',
          entityId: cust.id,
          isDemo: false,
        });
        createdCount++;
      }
    } else if (cust.outstandingBalance > 0) {
      const key = `overdue_payment:customer:${cust.id}`;
      if (!existingKeys.has(key)) {
        await db.insert(riskAlerts).values({
          businessId,
          type: 'overdue_payment',
          title: `${cust.name} has an outstanding payment`,
          whatHappened: `Pending balance of ₹${cust.outstandingBalance.toLocaleString('en-IN')} is unpaid.`,
          whyItMatters: 'Timely collections keep working capital available for restocking.',
          suggestedAction: 'Record payment or send a polite reminder.',
          severity: cust.outstandingBalance >= 5000 ? 'High' : 'Low',
          entityType: 'customer',
          entityId: cust.id,
          isDemo: false,
        });
        createdCount++;
      }
    }
  }

  await logAgentExecution({
    businessId,
    agentName: 'Risk Monitoring Agent',
    task: 'Checked inventory thresholds and customer payment balances',
    resultSummary:
      createdCount > 0
        ? `Generated ${createdCount} new business risk alert(s).`
        : 'All stock and credit risks are up to date.',
    status: 'Success',
    durationMs: Date.now() - start,
  });

  return { createdCount };
}

/**
 * AGENT 8: Lost Sales Recovery Agent
 */
export async function runLostSalesRecoveryAgent(businessId: number) {
  const start = Date.now();
  const [openQuotes, allCustomers, existingFollowUps] = await Promise.all([
    db
      .select()
      .from(quotations)
      .where(eq(quotations.businessId, businessId)),
    db.select().from(customers).where(eq(customers.businessId, businessId)),
    db.select().from(followUps).where(eq(followUps.businessId, businessId)),
  ]);

  const existingQuoteIds = new Set(
    existingFollowUps
      .filter((f) => f.quotationId !== null && f.status === 'Pending')
      .map((f) => f.quotationId)
  );
  const existingCustomerIds = new Set(
    existingFollowUps
      .filter((f) => f.customerId !== null && f.quotationId === null && f.status === 'Pending')
      .map((f) => f.customerId)
  );

  let createdCount = 0;

  const unconverted = openQuotes.filter((q) =>
    ['Draft', 'Needs Review', 'Pending Approval', 'Approved'].includes(q.status)
  );

  for (const q of unconverted.slice(0, 5)) {
    if (existingQuoteIds.has(q.id)) continue;

    let draftMessage = `Hello! Just checking whether you would like to confirm your quotation ${q.quotationNumber} (₹${Math.round(
      q.totalAmount
    ).toLocaleString('en-IN')}). Let us know if you need any changes.`;

    if (isGeminiConfigured()) {
      try {
        const ai = getGeminiClient();
        const resp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Write a very short, polite 2-sentence WhatsApp follow-up message from a small Indian shop to customer "${q.customerName}" asking if they want to confirm quotation ${q.quotationNumber} worth ₹${Math.round(
            q.totalAmount
          )}. Return only the message text, no quotes.`,
        });
        if (resp.text?.trim()) {
          draftMessage = resp.text.trim();
        }
      } catch {
        // Fallback to clean template
      }
    }

    await db.insert(followUps).values({
      businessId,
      customerId: q.customerId,
      quotationId: q.id,
      reason: `Unconverted quotation ${q.quotationNumber} (${q.status})`,
      customerName: q.customerName,
      customerPhone: q.customerPhone,
      draftMessage,
      estimatedValue: q.totalAmount,
      status: 'Pending',
      isDemo: false,
    });
    createdCount++;
  }

  const tenDaysAgo = Date.now() - 10 * 24 * 60 * 60 * 1000;
  for (const c of allCustomers) {
    if (existingCustomerIds.has(c.id)) continue;
    if (c.lastOrderAt && c.lastOrderAt.getTime() < tenDaysAgo) {
      await db.insert(followUps).values({
        businessId,
        customerId: c.id,
        quotationId: null,
        reason: 'Customer has not reordered recently',
        customerName: c.name,
        customerPhone: c.phone,
        draftMessage: `Namaste ${c.name}! Checking in to see if you need any restock items this week. Reply with your list or photo and we will prepare a quotation right away.`,
        estimatedValue: roundMoney(Math.max(1000, c.totalPurchases * 0.15)),
        status: 'Pending',
        isDemo: false,
      });
      createdCount++;
    }
  }

  await logAgentExecution({
    businessId,
    agentName: 'Lost Sales Recovery Agent',
    task: 'Identified unconverted quotations and lapsed repeat customers',
    resultSummary:
      createdCount > 0
        ? `Prepared ${createdCount} new follow-up message draft(s) for owner review.`
        : 'All pending follow-ups are already drafted.',
    status: isGeminiConfigured() ? 'Success' : 'Demo Mode',
    durationMs: Date.now() - start,
  });

  return { createdCount };
}
