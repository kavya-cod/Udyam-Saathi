import React, { useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  IndianRupee,
  Minus,
  Package,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Customer, Product } from '../types/app';

interface InventoryViewProps {
  products: Product[];
  onAddProduct: (data: Omit<Product, 'id'>) => Promise<void>;
  onUpdateProduct: (id: number, data: Omit<Product, 'id'>) => Promise<void>;
  onDeleteProduct: (id: number) => Promise<void>;
  onAdjustStock: (id: number, delta: number) => Promise<void>;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdjustStock,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'In Stock' | 'Low Stock' | 'Out of Stock'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    categoryName: 'Grains & Staples',
    unit: 'kg',
    sellingPrice: '',
    purchasePrice: '',
    availableQuantity: '',
    minStockLevel: '10',
    supplierName: '',
    supplierPhone: '',
  });

  const getStockStatus = (p: Product): 'In Stock' | 'Low Stock' | 'Out of Stock' => {
    if (p.availableQuantity <= 0) return 'Out of Stock';
    if (p.availableQuantity <= p.minStockLevel) return 'Low Stock';
    return 'In Stock';
  };

  const filtered = products.filter((p) => {
    const st = getStockStatus(p);
    const matchesStatus = statusFilter === 'All' || st === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openAddModal = () => {
    setEditingProduct(null);
    setForm({
      name: '',
      categoryName: 'Grains & Staples',
      unit: 'kg',
      sellingPrice: '',
      purchasePrice: '',
      availableQuantity: '0',
      minStockLevel: '10',
      supplierName: '',
      supplierPhone: '',
    });
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setForm({
      name: p.name,
      categoryName: p.categoryName,
      unit: p.unit,
      sellingPrice: String(p.sellingPrice),
      purchasePrice: String(p.purchasePrice),
      availableQuantity: String(p.availableQuantity),
      minStockLevel: String(p.minStockLevel),
      supplierName: p.supplierName || '',
      supplierPhone: p.supplierPhone || '',
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload: Omit<Product, 'id'> = {
      name: form.name.trim(),
      categoryName: form.categoryName.trim() || 'General',
      unit: form.unit.trim() || 'unit',
      sellingPrice: Number(form.sellingPrice) || 0,
      purchasePrice: Number(form.purchasePrice) || 0,
      availableQuantity: Math.max(0, Number(form.availableQuantity) || 0),
      minStockLevel: Math.max(0, Number(form.minStockLevel) || 0),
      supplierName: form.supplierName.trim() || null,
      supplierPhone: form.supplierPhone.trim() || null,
    };

    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, payload);
      } else {
        await onAddProduct(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    }
  };

  const handleAdjust = async (id: number, delta: number) => {
    setError(null);
    try {
      await onAdjustStock(id, delta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update stock.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Inventory</h2>
          <p className="text-sm text-slate-600 mt-1">
            Manage products, prices, suppliers, and live stock quantities.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          {(['All', 'In Stock', 'Low Stock', 'Out of Stock'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === st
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
            placeholder="Search products..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-slate-900">No products found</h3>
            <p className="text-sm text-slate-600 mt-1 mb-4">
              Add your shop&apos;s items so Photo to Quote can match orders and calculate prices automatically.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              Add First Product
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Product</th>
                  <th className="py-3.5 px-4 text-right">Selling Price</th>
                  <th className="py-3.5 px-4 text-right">Purchase Price</th>
                  <th className="py-3.5 px-4 text-center">Stock Level</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((p) => {
                  const status = getStockStatus(p);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">
                          {p.categoryName}
                          {p.supplierName ? ` · ${p.supplierName}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums">
                        ₹{p.sellingPrice.toLocaleString('en-IN')} / {p.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums">
                        ₹{p.purchasePrice.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleAdjust(p.id, -1)}
                            disabled={p.availableQuantity <= 0}
                            aria-label={`Decrease stock for ${p.name}`}
                            className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-[64px] text-center font-semibold tabular-nums">
                            {p.availableQuantity} {p.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleAdjust(p.id, 5)}
                            aria-label={`Add 5 ${p.unit} to ${p.name}`}
                            className="p-1.5 rounded-lg border border-slate-300 hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                            title="+5 restock"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            status === 'In Stock'
                              ? 'text-emerald-700'
                              : status === 'Low Stock'
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}
                        >
                          {status}
                        </span>
                        <div className="text-xs text-slate-400 tabular-nums">
                          Min: {p.minStockLevel} {p.unit}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            aria-label={`Edit ${p.name}`}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteProduct(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  value={form.categoryName}
                  onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unit (kg, litre, pack...)
                </label>
                <input
                  type="text"
                  required
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  required
                  value={form.sellingPrice}
                  onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Purchase Price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.purchasePrice}
                  onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Available Quantity *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  required
                  value={form.availableQuantity}
                  onChange={(e) => setForm({ ...form, availableQuantity: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Minimum Stock Level
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.minStockLevel}
                  onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supplier Name
                </label>
                <input
                  type="text"
                  value={form.supplierName}
                  onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supplier Phone
                </label>
                <input
                  type="text"
                  value={form.supplierPhone}
                  onChange={(e) => setForm({ ...form, supplierPhone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

interface CustomersViewProps {
  customers: Customer[];
  onAddCustomer: (data: {
    name: string;
    phone: string;
    address: string | null;
    creditLimit: number;
    outstandingBalance: number;
  }) => Promise<void>;
  onUpdateCustomer: (
    id: number,
    data: {
      name: string;
      phone: string;
      address: string | null;
      creditLimit: number;
      outstandingBalance: number;
    }
  ) => Promise<void>;
  onRecordPayment: (
    customerId: number,
    amount: number,
    method: 'Cash' | 'UPI' | 'Bank Transfer'
  ) => Promise<void>;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  onAddCustomer,
  onUpdateCustomer,
  onRecordPayment,
}) => {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [payCustomer, setPayCustomer] = useState<Customer | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('UPI');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    creditLimit: '10000',
    outstandingBalance: '0',
  });

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    return !q || c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
  });

  const openAdd = () => {
    setEditingCustomer(null);
    setForm({
      name: '',
      phone: '',
      address: '',
      creditLimit: '10000',
      outstandingBalance: '0',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditingCustomer(c);
    setForm({
      name: c.name,
      phone: c.phone,
      address: c.address || '',
      creditLimit: String(c.creditLimit),
      outstandingBalance: String(c.outstandingBalance),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim() || null,
      creditLimit: Math.max(0, Number(form.creditLimit) || 0),
      outstandingBalance: Math.max(0, Number(form.outstandingBalance) || 0),
    };
    if (editingCustomer) {
      await onUpdateCustomer(editingCustomer.id, payload);
    } else {
      await onAddCustomer(payload);
    }
    setModalOpen(false);
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payCustomer) return;
    await onRecordPayment(payCustomer.id, Number(payAmount) || 0, payMethod);
    setPayCustomer(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Customers</h2>
          <p className="text-sm text-slate-600 mt-1">
            Track regular buyers, credit limits, and outstanding balances.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name or phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-slate-900">No customers yet</h3>
            <p className="text-sm text-slate-600 mt-1 mb-4">
              Save regular customers to link quotations and track credit balances easily.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              Add Customer
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Customer</th>
                  <th className="py-3.5 px-4">Phone</th>
                  <th className="py-3.5 px-4 text-right">Total Purchases</th>
                  <th className="py-3.5 px-4 text-right">Outstanding</th>
                  <th className="py-3.5 px-4 text-right">Credit Limit</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((c) => {
                  const nearLimit = c.creditLimit > 0 && c.outstandingBalance >= c.creditLimit * 0.8;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{c.name}</div>
                        {c.address && <div className="text-xs text-slate-500">{c.address}</div>}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums">{c.phone}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums">
                        ₹{c.totalPurchases.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`font-semibold tabular-nums ${
                            nearLimit
                              ? 'text-red-700'
                              : c.outstandingBalance > 0
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          ₹{c.outstandingBalance.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums">
                        ₹{c.creditLimit.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {c.outstandingBalance > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayCustomer(c);
                                setPayAmount(String(c.outstandingBalance));
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <IndianRupee className="w-3 h-3" />
                              <span>Record Payment</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            aria-label={`Edit ${c.name}`}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingCustomer ? 'Edit Customer' : 'Add Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer / Shop Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Credit Limit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.creditLimit}
                    onChange={(e) => setForm({ ...form, creditLimit: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Opening Balance (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.outstandingBalance}
                    onChange={(e) => setForm({ ...form, outstandingBalance: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}

      {payCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handlePaySubmit}
            className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">Record Payment</h3>
              <button
                type="button"
                onClick={() => setPayCustomer(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              Customer: <strong>{payCustomer.name}</strong> · Pending:{' '}
              <strong className="tabular-nums">
                ₹{payCustomer.outstandingBalance.toLocaleString('en-IN')}
              </strong>
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount Received (₹)
              </label>
              <input
                type="number"
                min="1"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as 'Cash' | 'UPI' | 'Bank Transfer')}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayCustomer(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
