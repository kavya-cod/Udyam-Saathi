import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Plus,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BusinessProfile,
  Customer,
  Product,
  Quotation,
  QuotationLine,
} from '../types/app';

interface PhotoToQuoteViewProps {
  business: BusinessProfile;
  products: Product[];
  customers: Customer[];
  geminiConfigured: boolean;
  isDemoSession: boolean;
  onExtractImage: (
    imageDataUrl: string,
    mimeType: 'image/jpeg' | 'image/jpg' | 'image/png'
  ) => Promise<{
    orderId: number | null;
    customerName: string;
    extractedText: string;
    items: QuotationLine[];
    totalAmount: number;
  }>;
  onLoadSampleOrder: () => Promise<{
    orderId: number | null;
    customerName: string;
    extractedText: string;
    items: QuotationLine[];
    totalAmount: number;
  }>;
  onRecalculateLines: (
    lines: Array<{
      productId: number | null;
      productName: string;
      quantity: number;
      unit: string;
      confidence?: number;
      needsReview?: boolean;
    }>
  ) => Promise<{ items: QuotationLine[]; totalAmount: number }>;
  onCreateQuotation: (payload: {
    customerId: number | null;
    customerName: string;
    customerPhone: string | null;
    orderId: number | null;
    notes: string | null;
    lines: Array<{
      productId: number | null;
      productName: string;
      quantity: number;
      unit: string;
      confidence?: number;
      needsReview?: boolean;
    }>;
  }) => Promise<Quotation>;
  onApproveQuotation: (quotationId: number) => Promise<Quotation>;
}

export const PhotoToQuoteView: React.FC<PhotoToQuoteViewProps> = ({
  business,
  products,
  customers,
  geminiConfigured,
  isDemoSession,
  onExtractImage,
  onLoadSampleOrder,
  onRecalculateLines,
  onCreateQuotation,
  onApproveQuotation,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [orderId, setOrderId] = useState<number | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [lines, setLines] = useState<QuotationLine[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [savingQuote, setSavingQuote] = useState(false);
  const [createdQuote, setCreatedQuote] = useState<Quotation | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setNotice(null);
    setCreatedQuote(null);

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      setError('Please upload a JPG, JPEG, or PNG image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImagePreview(dataUrl);
      setImageMime(file.type === 'image/png' ? 'image/png' : 'image/jpeg');
    };
    reader.readAsDataURL(file);
  };

  const handleRunVision = async () => {
    if (!imagePreview) return;
    setError(null);
    setNotice(null);
    setExtracting(true);
    try {
      const res = await onExtractImage(imagePreview, imageMime);
      setOrderId(res.orderId);
      setExtractedText(res.extractedText);
      setLines(res.items);
      if (res.customerName) setCustomerName(res.customerName);
      setCreatedQuote(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read the order image. Please try again.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleRunSample = async () => {
    setError(null);
    setNotice('Loaded built-in Demo Mode sample handwritten order (not live AI camera scan).');
    setExtracting(true);
    setImagePreview(null);
    try {
      const res = await onLoadSampleOrder();
      setOrderId(res.orderId);
      setExtractedText(res.extractedText);
      setLines(res.items);
      setCreatedQuote(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample order.');
    } finally {
      setExtracting(false);
    }
  };

  const syncRecalculate = async (updatedLines: QuotationLine[]) => {
    setLines(updatedLines);
    try {
      const res = await onRecalculateLines(
        updatedLines.map((l) => ({
          productId: l.productId,
          productName: l.productName,
          quantity: l.quantity,
          unit: l.unit,
          confidence: l.confidence,
          needsReview: l.needsReview,
        }))
      );
      setLines(res.items);
    } catch {
      // Keep local edit if recalculation fails
    }
  };

  const handleProductChange = (index: number, newProductIdStr: string) => {
    const newId = newProductIdStr ? Number(newProductIdStr) : null;
    const prod = products.find((p) => p.id === newId);
    const updated = lines.map((line, i) => {
      if (i !== index) return line;
      if (!prod) {
        return {
          ...line,
          productId: null,
          unitPrice: 0,
          lineTotal: 0,
          availableStock: 0,
          availabilityStatus: 'Not in Inventory' as const,
          needsReview: true,
        };
      }
      return {
        ...line,
        productId: prod.id,
        productName: prod.name,
        unit: prod.unit,
        confidence: 1,
        needsReview: false,
      };
    });
    void syncRecalculate(updated);
  };

  const handleQuantityChange = (index: number, rawQty: string) => {
    const qty = Math.max(0.1, Number(rawQty) || 1);
    const updated = lines.map((line, i) =>
      i === index
        ? {
            ...line,
            quantity: qty,
            lineTotal: Math.round(qty * line.unitPrice * 100) / 100,
          }
        : line
    );
    void syncRecalculate(updated);
  };

  const handleAddBlankRow = () => {
    const firstProd = products[0];
    const newLine: QuotationLine = firstProd
      ? {
          productId: firstProd.id,
          productName: firstProd.name,
          quantity: 1,
          unit: firstProd.unit,
          unitPrice: firstProd.sellingPrice,
          lineTotal: firstProd.sellingPrice,
          availableStock: firstProd.availableQuantity,
          availabilityStatus:
            firstProd.availableQuantity < 1
              ? 'Insufficient Stock'
              : firstProd.availableQuantity <= firstProd.minStockLevel
              ? 'Low Stock'
              : 'Available',
          confidence: 1,
          needsReview: false,
        }
      : {
          productId: null,
          productName: 'Custom Item',
          quantity: 1,
          unit: 'unit',
          unitPrice: 0,
          lineTotal: 0,
          availableStock: 0,
          availabilityStatus: 'Not in Inventory',
          confidence: 1,
          needsReview: true,
        };
    setLines([...lines, newLine]);
  };

  const handleRemoveRow = (index: number) => {
    setLines(lines.filter((_, i) => i !== index));
  };

  const totalPayable =
    Math.round(lines.reduce((sum, l) => sum + l.lineTotal, 0) * 100) / 100;

  const handleCreateQuotation = async () => {
    if (lines.length === 0) {
      setError('Please add at least one product before creating a quotation.');
      return;
    }
    setError(null);
    setSavingQuote(true);
    try {
      const custId = selectedCustomerId ? Number(selectedCustomerId) : null;
      const quote = await onCreateQuotation({
        customerId: custId,
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim() || null,
        orderId,
        notes: notes.trim() || null,
        lines: lines.map((l) => ({
          productId: l.productId,
          productName: l.productName,
          quantity: l.quantity,
          unit: l.unit,
          confidence: l.confidence,
          needsReview: l.needsReview,
        })),
      });
      setCreatedQuote(quote);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create quotation.');
    } finally {
      setSavingQuote(false);
    }
  };

  const handleApprove = async () => {
    if (!createdQuote) return;
    try {
      const approved = await onApproveQuotation(createdQuote.id);
      setCreatedQuote(approved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not approve quotation.');
    }
  };

  const handleCopyDetails = async () => {
    if (!createdQuote) return;
    const itemLines = createdQuote.items
      .map(
        (i) =>
          `• ${i.productName}: ${i.quantity} ${i.unit} × ₹${i.unitPrice} = ₹${i.lineTotal} (${i.availabilityStatus})`
      )
      .join('\n');

    const text = `*${business.name} — Quotation ${createdQuote.quotationNumber}*\nCustomer: ${createdQuote.customerName}\nStatus: ${createdQuote.status}\n\n${itemLines}\n\n*Payable Amount: ₹${createdQuote.totalAmount.toLocaleString(
      'en-IN'
    )}*`;

    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Photo to Quote</h2>
          <p className="text-sm text-slate-600 mt-1">
            Upload a handwritten shopping list, review matched products and stock, then create a quotation.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunSample}
          disabled={extracting}
          className="px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-sm font-semibold transition-colors cursor-pointer"
        >
          Try Sample Handwritten Order
        </button>
      </div>

      {!geminiConfigured && !isDemoSession && (
        <div className="no-print p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          Gemini API key is not configured on the server yet. Add your key in Settings &gt; Secrets to read uploaded photos, or click <strong>Try Sample Handwritten Order</strong> above to test the workflow in Demo Mode.
        </div>
      )}

      {isDemoSession && (
        <div className="no-print p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          You are exploring <strong>Demo Mode – Sample Data</strong>. Sign in with Google to read custom photos using live Gemini Vision, or click <strong>Try Sample Handwritten Order</strong> to test the full flow.
        </div>
      )}

      {error && (
        <div className="no-print p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="no-print p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-900">
          {notice}
        </div>
      )}

      {/* STEP 1: Upload Order Image */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-bold text-slate-900">
            1. Upload Handwritten Order
          </h3>
          <span className="text-xs text-slate-500">Supports JPG, JPEG, PNG (up to 5 MB)</span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFileSelected(e.dataTransfer.files?.[0]);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
            dragActive
              ? 'border-emerald-600 bg-emerald-50'
              : 'border-slate-300 bg-slate-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            className="hidden"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
          />

          {!imagePreview ? (
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <Upload className="w-7 h-7" />
              </div>
              <div>
                <p className="text-base font-semibold text-slate-900">
                  Drag and drop your customer&apos;s order photo here
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Works with WhatsApp order photos and handwritten paper lists
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Order Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Take Photo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6 items-center text-left">
              <div className="bg-white p-2 rounded-xl border border-slate-200">
                <img
                  src={imagePreview}
                  alt="Uploaded handwritten order preview"
                  className="w-full max-h-64 object-contain rounded-lg"
                />
              </div>
              <div className="space-y-4">
                <h4 className="font-display font-bold text-slate-900">Order Image Ready</h4>
                <p className="text-sm text-slate-600">
                  Click Read Order below to extract product names, quantities, and units, then check your live stock and selling prices.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleRunVision}
                    disabled={extracting}
                    className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {extracting ? 'Reading order...' : 'Read Order & Check Stock'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setError(null);
                    }}
                    className="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-white text-sm font-medium cursor-pointer"
                  >
                    Choose Different Photo
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* STEP 2 & 3: Review Matched Products & Calculate */}
      {lines.length > 0 && !createdQuote && (
        <div className="no-print bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                2. Check Products, Stock &amp; Prices
              </h3>
              <p className="text-sm text-slate-600">
                Prices and stock are pulled directly from your Inventory. Review any line marked Needs Review.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddBlankRow}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Item</span>
            </button>
          </div>

          {extractedText && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              <span className="font-semibold text-slate-800 block mb-1">Read from order:</span>
              <span className="whitespace-pre-line">{extractedText}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-3">Product</th>
                  <th className="py-3 px-3 w-28">Quantity</th>
                  <th className="py-3 px-3 text-right">Price</th>
                  <th className="py-3 px-3 text-right">Line Total</th>
                  <th className="py-3 px-3">Availability</th>
                  <th className="py-3 pl-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {lines.map((line, idx) => (
                  <tr key={`${line.productName}-${idx}`} className="hover:bg-slate-50">
                    <td className="py-3 pr-3">
                      <select
                        value={line.productId ?? ''}
                        onChange={(e) => handleProductChange(idx, e.target.value)}
                        className="w-full min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"
                      >
                        <option value="">-- Not in Inventory ({line.rawName || line.productName}) --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (₹{p.sellingPrice}/{p.unit} · Stock: {p.availableQuantity})
                          </option>
                        ))}
                      </select>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <span>Match: {Math.round(line.confidence * 100)}%</span>
                        {line.needsReview && (
                          <span className="text-amber-700 font-semibold">· Needs Review</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0.1"
                          step="0.5"
                          value={line.quantity}
                          onChange={(e) => handleQuantityChange(idx, e.target.value)}
                          className="w-20 px-2.5 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                        />
                        <span className="text-xs text-slate-500">{line.unit}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                      ₹{line.unitPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums text-slate-900">
                      ₹{line.lineTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-xs font-semibold ${
                          line.availabilityStatus === 'Available'
                            ? 'text-emerald-700'
                            : line.availabilityStatus === 'Low Stock'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        {line.availabilityStatus}
                      </span>
                      {line.productId && (
                        <div className="text-xs text-slate-500 tabular-nums">
                          {line.availableStock} {line.unit} in stock
                        </div>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        aria-label="Remove item"
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Customer details & Payable Amount */}
          <div className="pt-4 border-t border-slate-200 grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Saved Customer
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedCustomerId(val);
                  const found = customers.find((c) => String(c.id) === val);
                  if (found) {
                    setCustomerName(found.name);
                    setCustomerPhone(found.phone);
                  }
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="">Walk-in / New Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone (Optional)
              </label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 ..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
            <div>
              <div className="text-sm text-slate-600">Payable Amount</div>
              <div className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                ₹{totalPayable.toLocaleString('en-IN')}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCreateQuotation}
              disabled={savingQuote}
              className="px-7 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-base inline-flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <FileText className="w-5 h-5" />
              <span>{savingQuote ? 'Creating Quotation...' : 'Create Quotation'}</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 5 & 6: Generated Quotation + Owner Approval */}
      {createdQuote && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="text-xs font-semibold text-emerald-700 mb-1">
                {business.name}
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Quotation {createdQuote.quotationNumber}
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Customer: <strong>{createdQuote.customerName}</strong>
                {createdQuote.customerPhone ? ` · ${createdQuote.customerPhone}` : ''}
              </p>
            </div>

            <div className="text-right">
              <div className="text-xs text-slate-500">Status</div>
              <div
                className={`text-base font-bold mt-0.5 ${
                  createdQuote.status === 'Approved'
                    ? 'text-emerald-700'
                    : createdQuote.status === 'Needs Review'
                    ? 'text-amber-700'
                    : 'text-slate-900'
                }`}
              >
                {createdQuote.status}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Item</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 pl-3">Stock Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {createdQuote.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{item.productName}</td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      ₹{item.unitPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums">
                      ₹{item.lineTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 pl-3 text-xs font-semibold text-slate-700">
                      {item.availabilityStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
            <div>
              <div className="text-sm text-slate-500">Payable Amount</div>
              <div className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                ₹{createdQuote.totalAmount.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="no-print flex flex-wrap items-center gap-3">
              {createdQuote.status !== 'Approved' && (
                <button
                  type="button"
                  onClick={handleApprove}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve Quotation</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Download PDF</span>
              </button>

              <button
                type="button"
                onClick={handleCopyDetails}
                className="px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied!' : 'Copy Details'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCreatedQuote(null);
                  setLines([]);
                  setImagePreview(null);
                  setExtractedText('');
                  setCustomerName('');
                  setCustomerPhone('');
                  setSelectedCustomerId('');
                }}
                className="px-4 py-3 rounded-xl text-sm font-medium text-emerald-700 hover:bg-emerald-50 cursor-pointer"
              >
                Start Another Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
