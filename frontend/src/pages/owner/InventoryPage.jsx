import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Package,
  Plus,
  AlertTriangle,
  Search,
  ArrowUpCircle,
  ArrowDownCircle,
  Trash2,
  SlidersHorizontal,
  History,
  Edit3,
  Power,
  X,
  Store,
} from 'lucide-react';
import api from '../../api/axios';
import { useStall } from '../../context/StallContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const UNITS = ['kg', 'g', 'litre', 'ml', 'pcs', 'pack'];

const initialItemForm = {
  stallId: '',
  itemName: '',
  unit: 'kg',
  currentQuantity: '',
  minThreshold: '5',
  avgUnitCost: '',
  recordAsExpense: true,
  expenseCategory: 'raw_materials',
  paymentMode: 'cash',
};

const initialTxForm = {
  type: 'purchase',
  quantity: '',
  unitCost: '',
  newQuantity: '',
  reason: '',
  recordAsExpense: true,
  expenseCategory: 'raw_materials',
  paymentMode: 'cash',
};

const InventoryPage = () => {
  const { stalls, selectedStallId } = useStall();
  const [activeTab, setActiveTab] = useState('stock'); // 'stock' | 'history'

  const [items, setItems] = useState([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [txTypeFilter, setTxTypeFilter] = useState('all');

  // Add / Edit Item Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState(initialItemForm);
  const [itemSubmitting, setItemSubmitting] = useState(false);
  const [itemError, setItemError] = useState('');

  // Stock Movement Modal (purchase / usage / wastage / adjustment)
  const [txModalItem, setTxModalItem] = useState(null);
  const [txForm, setTxForm] = useState(initialTxForm);
  const [txSubmitting, setTxSubmitting] = useState(false);
  const [txError, setTxError] = useState('');

  const [confirmArchive, setConfirmArchive] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsRes, txRes] = await Promise.all([
        api.get(`/inventory?stallId=${selectedStallId}`),
        api.get(`/inventory/transactions?stallId=${selectedStallId}&type=${txTypeFilter}`),
      ]);
      setItems(itemsRes.data.items || []);
      setLowStockCount(itemsRes.data.lowStockCount || 0);
      setTransactions(txRes.data.transactions || []);
    } catch (err) {
      console.error('Failed to load inventory:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStallId, txTypeFilter]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const lowMatch = !lowStockOnly || item.isLowStock;
      const searchMatch =
        !searchQuery.trim() ||
        item.itemName.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return lowMatch && searchMatch;
    });
  }, [items, lowStockOnly, searchQuery]);

  const openCreateItem = () => {
    setEditingItem(null);
    setItemForm({
      ...initialItemForm,
      stallId: selectedStallId !== 'all' ? selectedStallId : stalls[0]?._id || '',
    });
    setItemError('');
    setItemModalOpen(true);
  };

  const openEditItem = (item) => {
    setEditingItem(item);
    setItemForm({
      ...initialItemForm,
      stallId: item.stallId?._id || '',
      itemName: item.itemName || '',
      unit: item.unit || 'kg',
      minThreshold: item.minThreshold ?? 5,
      avgUnitCost: item.avgUnitCost ?? 0,
    });
    setItemError('');
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    setItemSubmitting(true);
    setItemError('');
    try {
      if (editingItem) {
        await api.put(`/inventory/${editingItem._id}`, {
          itemName: itemForm.itemName,
          unit: itemForm.unit,
          minThreshold: Number(itemForm.minThreshold) || 0,
          avgUnitCost: Number(itemForm.avgUnitCost) || 0,
        });
      } else {
        await api.post('/inventory', {
          stallId: itemForm.stallId,
          itemName: itemForm.itemName,
          unit: itemForm.unit,
          currentQuantity: Number(itemForm.currentQuantity) || 0,
          minThreshold: Number(itemForm.minThreshold) || 0,
          avgUnitCost: Number(itemForm.avgUnitCost) || 0,
          recordAsExpense: itemForm.recordAsExpense,
          expenseCategory: itemForm.expenseCategory,
          paymentMode: itemForm.paymentMode,
        });
      }
      await fetchInventory();
      setItemModalOpen(false);
    } catch (err) {
      setItemError(err.response?.data?.message || 'Failed to save stock item.');
    } finally {
      setItemSubmitting(false);
    }
  };

  const openTxModal = (item, type) => {
    setTxModalItem(item);
    setTxForm({
      ...initialTxForm,
      type,
      unitCost: item.avgUnitCost || '',
      newQuantity: type === 'adjustment' ? String(item.currentQuantity) : '',
    });
    setTxError('');
  };

  const handleSaveTx = async (e) => {
    e.preventDefault();
    if (!txModalItem) return;
    setTxSubmitting(true);
    setTxError('');
    try {
      await api.post(`/inventory/${txModalItem._id}/transaction`, {
        type: txForm.type,
        quantity: txForm.type !== 'adjustment' ? Number(txForm.quantity) : undefined,
        unitCost: txForm.type === 'purchase' && txForm.unitCost !== '' ? Number(txForm.unitCost) : undefined,
        newQuantity: txForm.type === 'adjustment' ? Number(txForm.newQuantity) : undefined,
        reason: txForm.reason,
        recordAsExpense: txForm.recordAsExpense,
        expenseCategory: txForm.expenseCategory,
        paymentMode: txForm.paymentMode,
      });
      await fetchInventory();
      setTxModalItem(null);
    } catch (err) {
      setTxError(err.response?.data?.message || 'Failed to update stock.');
    } finally {
      setTxSubmitting(false);
    }
  };

  const handleArchiveItem = async () => {
    if (!confirmArchive) return;
    setArchiving(true);
    try {
      await api.patch(`/inventory/${confirmArchive._id}/status`);
      await fetchInventory();
      setConfirmArchive(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not archive item.');
    } finally {
      setArchiving(false);
    }
  };

  const getTxBadge = (type) => {
    switch (type) {
      case 'purchase':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'usage':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'wastage':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Inventory &amp; Stock Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track raw materials, purchases, wastage, and low-stock alerts per stall
          </p>
        </div>

        <button
          onClick={openCreateItem}
          disabled={stalls.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm transition cursor-pointer disabled:opacity-50 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Stock Item</span>
        </button>
      </div>

      {/* Low Stock Alert Banner */}
      {lowStockCount > 0 && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-red-900">
            <div className="p-2 rounded-xl bg-red-100 text-red-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">
                Low-Stock Alert: {lowStockCount} item{lowStockCount > 1 ? 's' : ''} need restocking
              </p>
              <p className="text-xs text-red-700">
                Available stock has dropped to or below your minimum threshold.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setActiveTab('stock');
              setLowStockOnly((v) => !v);
            }}
            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
          >
            {lowStockOnly ? 'Show All Stock' : 'View Low Stock Only'}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('stock')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
            activeTab === 'stock'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Current Stock ({items.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
            activeTab === 'history'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Stock History ({transactions.length})</span>
        </button>
      </div>

      {/* CURRENT STOCK TAB */}
      {activeTab === 'stock' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search milk, tea powder, sugar, ice cream..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="rounded border-slate-300 text-red-600 focus:ring-red-500"
              />
              <span>Low-Stock Alerts Only</span>
            </label>
          </div>

          {loading ? (
            <div className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <Package className="w-10 h-10 text-amber-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-slate-900">No Stock Items Found</h3>
              <p className="text-sm text-slate-500 mt-1">
                Add raw materials like Milk, Tea Powder, Sugar, and Snacks for each stall.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map((item) => (
                <div
                  key={item._id}
                  className={`bg-white rounded-2xl border p-5 shadow-2xs flex flex-col justify-between gap-4 ${
                    item.isLowStock ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                          {item.stallId?.stallCode}
                        </span>
                        {item.isLowStock && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                            LOW STOCK
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditItem(item)}
                          title="Edit Item"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setConfirmArchive(item)}
                          title="Archive Item"
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 mt-2.5">
                      {item.itemName}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Store className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.stallId?.name}</span>
                    </p>

                    <div className="mt-4 flex items-baseline justify-between bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                      <div>
                        <p className="text-[11px] font-semibold uppercase text-slate-500">
                          Available
                        </p>
                        <p
                          className={`text-2xl font-black ${
                            item.isLowStock ? 'text-red-600' : 'text-slate-900'
                          }`}
                        >
                          {item.currentQuantity}{' '}
                          <span className="text-sm font-semibold text-slate-500">
                            {item.unit}
                          </span>
                        </p>
                      </div>
                      <div className="text-right text-xs text-slate-500">
                        <p>
                          Min Alert: <strong>{item.minThreshold} {item.unit}</strong>
                        </p>
                        <p>
                          Avg Cost: <strong>₹{item.avgUnitCost}/{item.unit}</strong>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Quick Stock Movement Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => openTxModal(item, 'purchase')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      <span>+ Purchase</span>
                    </button>
                    <button
                      onClick={() => openTxModal(item, 'usage')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold cursor-pointer"
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5" />
                      <span>- Usage</span>
                    </button>
                    <button
                      onClick={() => openTxModal(item, 'wastage')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Wastage</span>
                    </button>
                    <button
                      onClick={() => openTxModal(item, 'adjustment')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Adjust</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* INVENTORY HISTORY TAB */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {['all', 'purchase', 'usage', 'wastage', 'adjustment'].map((t) => (
              <button
                key={t}
                onClick={() => setTxTypeFilter(t)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  txTypeFilter === t
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            {transactions.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No inventory movements recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                      <th className="py-3 px-4">Date &amp; Item</th>
                      <th className="py-3 px-4">Stall</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Change</th>
                      <th className="py-3 px-4">Cost</th>
                      <th className="py-3 px-4">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((tx) => (
                      <tr key={tx._id}>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">
                            {tx.inventoryId?.itemName || 'Item'}
                          </p>
                          <p className="text-xs text-slate-400">
                            {new Date(tx.createdAt).toLocaleString('en-IN', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                            {tx.stallId?.stallCode}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full border ${getTxBadge(
                              tx.type
                            )}`}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          <span
                            className={
                              tx.quantityChange >= 0 ? 'text-emerald-700' : 'text-red-600'
                            }
                          >
                            {tx.quantityChange >= 0 ? '+' : ''}
                            {tx.quantityChange} {tx.inventoryId?.unit}
                          </span>
                          <p className="text-[11px] font-normal text-slate-400">
                            Bal: {tx.newQuantity} {tx.inventoryId?.unit}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-slate-700">
                          {tx.totalCost > 0 ? `₹${tx.totalCost}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {tx.reason || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD / EDIT STOCK ITEM MODAL */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 my-8 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingItem ? `Edit ${editingItem.itemName}` : 'Add Stock Item'}
              </h3>
              <button
                onClick={() => setItemModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="mt-4 space-y-3.5">
              {itemError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {itemError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Stall *
                </label>
                <select
                  required
                  disabled={Boolean(editingItem)}
                  value={itemForm.stallId}
                  onChange={(e) => setItemForm({ ...itemForm, stallId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl disabled:bg-slate-100"
                >
                  <option value="">Select Stall</option>
                  {stalls.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.stallCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Item Name *
                </label>
                <input
                  type="text"
                  required
                  value={itemForm.itemName}
                  onChange={(e) => setItemForm({ ...itemForm, itemName: e.target.value })}
                  placeholder="e.g., Fresh Milk, Tea Powder, Sugar, Paper Cups"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit *
                  </label>
                  <select
                    value={itemForm.unit}
                    onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Low-Stock Alert At
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={itemForm.minThreshold}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, minThreshold: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              {!editingItem && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Opening Stock Qty
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={itemForm.currentQuantity}
                      onChange={(e) =>
                        setItemForm({ ...itemForm, currentQuantity: e.target.value })
                      }
                      placeholder="0"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Cost per {itemForm.unit} (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={itemForm.avgUnitCost}
                      onChange={(e) =>
                        setItemForm({ ...itemForm, avgUnitCost: e.target.value })
                      }
                      placeholder="0"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>
              )}

              {editingItem && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Average Cost per {itemForm.unit} (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={itemForm.avgUnitCost}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, avgUnitCost: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              )}

              {!editingItem && Number(itemForm.currentQuantity) > 0 && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemForm.recordAsExpense}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, recordAsExpense: e.target.checked })
                    }
                    className="rounded border-slate-300 text-amber-500"
                  />
                  <span>Also record opening stock cost as a Business Expense</span>
                </label>
              )}

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={itemSubmitting}
                  className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-600 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {itemSubmitting ? 'Saving...' : editingItem ? 'Update Item' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD STOCK MOVEMENT MODAL */}
      {txModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 my-8 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900 capitalize">
                  Record {txForm.type}: {txModalItem.itemName}
                </h3>
                <p className="text-xs text-slate-500">
                  Current Stock: <strong>{txModalItem.currentQuantity} {txModalItem.unit}</strong>
                </p>
              </div>
              <button
                onClick={() => setTxModalItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTx} className="mt-4 space-y-3.5">
              {txError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {txError}
                </div>
              )}

              {txForm.type === 'adjustment' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    New Exact Stock Quantity ({txModalItem.unit}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={txForm.newQuantity}
                    onChange={(e) =>
                      setTxForm({ ...txForm, newQuantity: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Quantity ({txModalItem.unit}) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      value={txForm.quantity}
                      onChange={(e) =>
                        setTxForm({ ...txForm, quantity: e.target.value })
                      }
                      placeholder="e.g., 5"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>

                  {txForm.type === 'purchase' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Cost per {txModalItem.unit} (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={txForm.unitCost}
                        onChange={(e) =>
                          setTxForm({ ...txForm, unitCost: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                  )}
                </div>
              )}

              {txForm.type === 'purchase' && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={txForm.recordAsExpense}
                      onChange={(e) =>
                        setTxForm({ ...txForm, recordAsExpense: e.target.checked })
                      }
                      className="rounded border-slate-300 text-amber-500"
                    />
                    <span>Auto-record purchase cost as Business Expense</span>
                  </label>

                  {txForm.recordAsExpense && (
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={txForm.expenseCategory}
                        onChange={(e) =>
                          setTxForm({ ...txForm, expenseCategory: e.target.value })
                        }
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      >
                        <option value="raw_materials">Raw Materials</option>
                        <option value="snacks_icecream">Snacks &amp; Ice Cream</option>
                        <option value="other">Other</option>
                      </select>
                      <select
                        value={txForm.paymentMode}
                        onChange={(e) =>
                          setTxForm({ ...txForm, paymentMode: e.target.value })
                        }
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      >
                        <option value="cash">Cash</option>
                        <option value="upi">UPI</option>
                        <option value="bank">Bank</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason / Notes
                </label>
                <input
                  type="text"
                  value={txForm.reason}
                  onChange={(e) => setTxForm({ ...txForm, reason: e.target.value })}
                  placeholder={
                    txForm.type === 'wastage'
                      ? 'e.g., Milk spoiled, expired buns'
                      : 'Optional note'
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setTxModalItem(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={txSubmitting}
                  className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-600 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {txSubmitting ? 'Saving...' : 'Save Stock Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmArchive)}
        title="Archive Stock Item?"
        message={`Archive "${confirmArchive?.itemName}"? Past stock history will be preserved.`}
        confirmLabel="Archive"
        confirmVariant="danger"
        onConfirm={handleArchiveItem}
        onCancel={() => setConfirmArchive(null)}
        loading={archiving}
      />
    </div>
  );
};

export default InventoryPage;