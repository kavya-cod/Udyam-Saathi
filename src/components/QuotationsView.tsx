import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  FileText,
  Printer,
  Search,
  ShoppingBag,
  X,
  XCircle,
} from 'lucide-react';
import type {
  BusinessProfile,
  Product,
  Quotation,
  QuotationLine,
  QuotationStatus,
} from '../types/app';

interface QuotationsViewProps {
  business: BusinessProfile;
  quotations: Quotation[];
  products: Product[];
  onApprove: (id: number) => Promise<void>;
  onReject: (id: number) => Promise<void>;
  onUpdate: (
    id: number,
    payload: {
      customerId: number | null;
      customerName: string;
      customerPhone: string | null;
      notes: string | null;
      lines: Array<{
        productId: number | null;
        productName: string;
        quantity: number;
        unit: string;
      }>;
    }
  ) => Promise<void>;
  onConvertToSale: (
    id: number,
    paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Credit',
    paidAmount: number
  ) => Promise<void>;
  onGoToPhotoToQuote: () => void;
}

const STATUS_FILTERS: Array<'All' | QuotationStatus> = [
  'All',
  'Needs Review',
  'Pending Approval',
  'Approved',
  'Converted to Sale',
  'Rejected',
];

export const QuotationsView: React.FC<QuotationsViewProps> = ({
  business,
  quotations,
  products,
  onApprove,
  onReject,
  onUpdate,
  onConvertToSale,
  onGoToPhotoToQuote,
}) => {
  const [filter, setFilter] = useState<'All' | QuotationStatus>('All');
  const [search, setSearch] = useState('');
  const [selectedQuote, setSelectedQuote] = useState<Quotation | null>(null);
  const [editing, setEditing] = useState(false);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editLines, setEditLines] = useState<QuotationLine[]>([]);
  const [saleModalQuote, setSaleModalQuote] = useState<Quotation | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Bank Transfer' | 'Credit'>('Cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const filtered = quotations.filter((q) => {
    const matchesFilter = filter === 'All' || q.status === filter;
    const qLower = search.trim().toLowerCase();
    const matchesSearch =
      !qLower ||
      q.quotationNumber.toLowerCase().includes(qLower) ||
      q.customerName.toLowerCase().includes(qLower);
    return matchesFilter && matchesSearch;
  });

  const openDetail = (q: Quotation) => {
    setSelectedQuote(q);
    setEditing(false);
    setEditCustomerName(q.customerName);
    setEditLines(q.items);
    setActionError(null);
  };

  const handleSaveEdit = async () => {
    if (!selectedQuote) return;
    setBusy(true);
    setActionError(null);
    try {
      await onUpdate(selectedQuote.id, {
        customerId: selectedQuote.customerId,
        customerName: editCustomerName,
        customerPhone: selectedQuote.customerPhone,
        notes: selectedQuote.notes,
        lines: editLines.map((l) => ({
          productId: l.productId,
          productName: l.productName,
          quantity: l.quantity,
          unit: l.unit,
        })),
      });
      setEditing(false);
      setSelectedQuote(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyQuote = async (q: Quotation) => {
    const lines = q.items
      .map((i) => `• ${i.productName}: ${i.quantity} ${i.unit} × ₹${i.unitPrice} = ₹${i.lineTotal}`)
      .join('\n');
    const txt = `*${business.name} — Quotation ${q.quotationNumber}*\nCustomer: ${q.customerName}\n\n${lines}\n\n*Payable Amount: ₹${q.totalAmount.toLocaleString(
      'en-IN'
    )}*`;
    await navigator.clipboard.writeText(txt);
    setCopiedId(q.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleConfirmSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saleModalQuote) return;
    setBusy(true);
    setActionError(null);
    try {
      await onConvertToSale(
        saleModalQuote.id,
        paymentMethod,
        paymentMethod === 'Credit' ? 0 : Number(paidAmount || saleModalQuote.totalAmount)
      );
      setSaleModalQuote(null);
      setSelectedQuote(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to convert to sale.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Quotations</h2>
          <p className="text-sm text-slate-600 mt-1">
            Review, edit, approve, print, and convert customer quotations into completed sales.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToPhotoToQuote}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer"
        >
          New Photo to Quote
        </button>
      </div>

      {/* Filters & Search */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search number or customer..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {/* Quotations Table */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-slate-900">No quotations found</h3>
            <p className="text-sm text-slate-600 mt-1 mb-4">
              Upload a handwritten order photo to create your first quotation.
            </p>
            <button
              type="button"
              onClick={onGoToPhotoToQuote}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              Upload Order Image
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Quotation #</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Total Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5 font-semibold text-slate-900 font-mono-nums">
                      {q.quotationNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{q.customerName}</div>
                      <div className="text-xs text-slate-500">{q.items.length} items</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                      {new Date(q.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                      ₹{q.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          q.status === 'Approved' || q.status === 'Converted to Sale'
                            ? 'text-emerald-700'
                            : q.status === 'Needs Review' || q.status === 'Pending Approval'
                            ? 'text-amber-700'
                            : q.status === 'Rejected'
                            ? 'text-red-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {q.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(q)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          View
                        </button>
                        {(q.status === 'Pending Approval' || q.status === 'Needs Review' || q.status === 'Draft') && (
                          <button
                            type="button"
                            onClick={() => void onApprove(q.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {q.status === 'Approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSaleModalQuote(q);
                              setPaidAmount(String(q.totalAmount));
                              setActionError(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Convert to Sale
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quotation Detail / Print Modal */}
      {selectedQuote && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold text-emerald-700">{business.name}</div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {selectedQuote.quotationNumber}
                </h3>
                {editing ? (
                  <input
                    type="text"
                    value={editCustomerName}
                    onChange={(e) => setEditCustomerName(e.target.value)}
                    className="mt-2 px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                  />
                ) : (
                  <p className="text-sm text-slate-600 mt-1">
                    Customer: <strong>{selectedQuote.customerName}</strong> · Status:{' '}
                    <strong>{selectedQuote.status}</strong>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedQuote(null)}
                className="no-print p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                {actionError}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 px-3 text-right">Qty</th>
                    <th className="py-2 px-3 text-right">Price</th>
                    <th className="py-2 px-3 text-right">Total</th>
                    <th className="py-2 pl-3">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(editing ? editLines : selectedQuote.items).map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 pr-3">
                        {editing ? (
                          <select
                            value={item.productId ?? ''}
                            onChange={(e) => {
                              const pid = e.target.value ? Number(e.target.value) : null;
                              const prod = products.find((p) => p.id === pid);
                              setEditLines(
                                editLines.map((l, i) =>
                                  i === idx && prod
                                    ? {
                                        ...l,
                                        productId: prod.id,
                                        productName: prod.name,
                                        unit: prod.unit,
                                        unitPrice: prod.sellingPrice,
                                        lineTotal: Math.round(l.quantity * prod.sellingPrice * 100) / 100,
                                      }
                                    : l
                                )
                              );
                            }}
                            className="px-2 py-1 rounded border border-slate-300 text-sm"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-medium text-slate-900">{item.productName}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {editing ? (
                          <input
                            type="number"
                            min="0.1"
                            step="0.5"
                            value={item.quantity}
                            onChange={(e) => {
                              const qty = Math.max(0.1, Number(e.target.value) || 1);
                              setEditLines(
                                editLines.map((l, i) =>
                                  i === idx
                                    ? {
                                        ...l,
                                        quantity: qty,
                                        lineTotal: Math.round(qty * l.unitPrice * 100) / 100,
                                      }
                                    : l
                                )
                              );
                            }}
                            className="w-20 px-2 py-1 rounded border border-slate-300 text-right"
                          />
                        ) : (
                          `${item.quantity} ${item.unit}`
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        ₹{item.unitPrice.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        ₹{item.lineTotal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 pl-3 text-xs text-slate-600">{item.availabilityStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Payable Amount</div>
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  ₹
                  {(editing
                    ? editLines.reduce((s, l) => s + l.lineTotal, 0)
                    : selectedQuote.totalAmount
                  ).toLocaleString('en-IN')}
                </div>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2.5">
                {editing ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSaveEdit()}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    {selectedQuote.status !== 'Converted to Sale' && (
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                    )}

                    {(selectedQuote.status === 'Pending Approval' ||
                      selectedQuote.status === 'Needs Review' ||
                      selectedQuote.status === 'Draft') && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await onApprove(selectedQuote.id);
                            setSelectedQuote(null);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Approve Quotation</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onReject(selectedQuote.id);
                            setSelectedQuote(null);
                          }}
                          className="px-3.5 py-2.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}

                    {selectedQuote.status === 'Approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSaleModalQuote(selectedQuote);
                          setPaidAmount(String(selectedQuote.totalAmount));
                          setActionError(null);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>Convert to Sale</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Download PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyQuote(selectedQuote)}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedId === selectedQuote.id ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>{copiedId === selectedQuote.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Convert to Sale Modal */}
      {saleModalQuote && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmSale}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Convert {saleModalQuote.quotationNumber} to Sale
              </h3>
              <button
                type="button"
                onClick={() => setSaleModalQuote(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              Recording this sale will deduct item quantities from your inventory. Total Payable:{' '}
              <strong className="tabular-nums">
                ₹{saleModalQuote.totalAmount.toLocaleString('en-IN')}
              </strong>
            </p>

            {actionError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                {actionError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => {
                  const m = e.target.value as 'Cash' | 'UPI' | 'Bank Transfer' | 'Credit';
                  setPaymentMethod(m);
                  if (m === 'Credit') setPaidAmount('0');
                  else setPaidAmount(String(saleModalQuote.totalAmount));
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Credit">Customer Credit (Pay Later)</option>
              </select>
            </div>

            {paymentMethod !== 'Credit' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount Received Now (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  max={saleModalQuote.totalAmount}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSaleModalQuote(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                {busy ? 'Recording Sale...' : 'Confirm Sale & Update Stock'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
