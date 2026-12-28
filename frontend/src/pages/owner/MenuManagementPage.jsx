import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Coffee,
  Plus,
  Edit3,
  Power,
  Search,
  Tag,
  CheckCircle2,
  XCircle,
  Clock,
  X,
  Store,
  FolderPlus,
  AlertCircle,
  Upload,
} from 'lucide-react';
import api from '../../api/axios';
import { useStall } from '../../context/StallContext';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const CATEGORY_SUGGESTIONS = ['Tea', 'Coffee', 'Snacks', 'Ice Creams', 'Beverages', 'Combos'];

const initialCategoryForm = {
  stallId: '',
  name: '',
  displayOrder: 0,
};

const initialProductForm = {
  stallId: '',
  categoryId: '',
  name: '',
  description: '',
  price: '',
  costPrice: '',
  imageUrl: '',
  isVeg: true,
  isAvailable: true,
  prepTimeMinutes: 5,
};

const compressImageToDataUrl = (file, maxSize = 400, quality = 0.78) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });

const ProductThumbnail = ({ src, alt }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (!src || imgError) {
    return (
      <div className="w-14 h-14 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
        <Coffee className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
    />
  );
};

const MenuManagementPage = () => {
  const { stalls, selectedStallId } = useStall();
  const [activeTab, setActiveTab] = useState('products');

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('all');
  const [showArchived, setShowArchived] = useState(false);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState(initialCategoryForm);
  const [catSubmitting, setCatSubmitting] = useState(false);
  const [catError, setCatError] = useState('');

  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState(null);
  const [prodForm, setProdForm] = useState(initialProductForm);
  const [prodSubmitting, setProdSubmitting] = useState(false);
  const [prodError, setProdError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const fetchMenuData = useCallback(async () => {
    setLoading(true);
    try {
      const includeInactive = showArchived ? 'true' : 'false';
      const [catRes, prodRes] = await Promise.all([
        api.get(`/categories?stallId=${selectedStallId}&includeInactive=${includeInactive}`),
        api.get(`/products?stallId=${selectedStallId}&includeInactive=${includeInactive}`),
      ]);
      setCategories(catRes.data.categories || []);
      setProducts(prodRes.data.products || []);
    } catch (err) {
      console.error('Failed to load menu data:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStallId, showArchived]);

  useEffect(() => {
    setFilterCategoryId('all');
    fetchMenuData();
  }, [fetchMenuData]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [prodForm.imageUrl]);

  const categoriesForProductModal = useMemo(() => {
    if (!prodForm.stallId) return [];
    return categories.filter(
      (c) =>
        c.isActive &&
        (c.stallId?._id || c.stallId) === prodForm.stallId
    );
  }, [categories, prodForm.stallId]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory =
        filterCategoryId === 'all' ||
        (p.categoryId?._id || p.categoryId) === filterCategoryId;
      const matchesSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, filterCategoryId, searchQuery]);

  const openCreateCategory = (presetStallId = '') => {
    setEditingCat(null);
    setCatForm({
      ...initialCategoryForm,
      stallId:
        presetStallId ||
        (selectedStallId !== 'all' ? selectedStallId : stalls[0]?._id || ''),
    });
    setCatError('');
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCat(cat);
    setCatForm({
      stallId: cat.stallId?._id || '',
      name: cat.name || '',
      displayOrder: cat.displayOrder ?? 0,
    });
    setCatError('');
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setCatSubmitting(true);
    setCatError('');
    try {
      if (editingCat) {
        await api.put(`/categories/${editingCat._id}`, {
          name: catForm.name,
          displayOrder: Number(catForm.displayOrder) || 0,
        });
      } else {
        await api.post('/categories', {
          stallId: catForm.stallId,
          name: catForm.name,
          displayOrder: Number(catForm.displayOrder) || 0,
        });
      }
      await fetchMenuData();
      setCatModalOpen(false);
    } catch (err) {
      setCatError(err.response?.data?.message || 'Failed to save category.');
    } finally {
      setCatSubmitting(false);
    }
  };

  const openCreateProduct = () => {
    setEditingProd(null);
    const defaultStall =
      selectedStallId !== 'all' ? selectedStallId : stalls[0]?._id || '';
    const firstCat = categories.find(
      (c) => c.isActive && (c.stallId?._id || c.stallId) === defaultStall
    );

    setProdForm({
      ...initialProductForm,
      stallId: defaultStall,
      categoryId: firstCat?._id || '',
    });
    setProdError('');
    setPreviewFailed(false);
    setProdModalOpen(true);
  };

  const openEditProduct = (prod) => {
    setEditingProd(prod);
    setProdForm({
      stallId: prod.stallId?._id || '',
      categoryId: prod.categoryId?._id || '',
      name: prod.name || '',
      description: prod.description || '',
      price: prod.price ?? '',
      costPrice: prod.costPrice || '',
      imageUrl: prod.imageUrl || '',
      isVeg: prod.isVeg ?? true,
      isAvailable: prod.isAvailable ?? true,
      prepTimeMinutes: prod.prepTimeMinutes ?? 5,
    });
    setProdError('');
    setPreviewFailed(false);
    setProdModalOpen(true);
  };

  const handleProductStallChange = (newStallId) => {
    const firstCat = categories.find(
      (c) => c.isActive && (c.stallId?._id || c.stallId) === newStallId
    );
    setProdForm((prev) => ({
      ...prev,
      stallId: newStallId,
      categoryId: firstCat?._id || '',
    }));
  };

  const handleImageFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProdError('');
    try {
      const compressedDataUrl = await compressImageToDataUrl(file);
      setProdForm((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
    } catch (err) {
      setProdError('Could not process selected image. Try another JPG or PNG file.');
    }
    e.target.value = '';
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setProdSubmitting(true);
    setProdError('');

    const payload = {
      stallId: prodForm.stallId,
      categoryId: prodForm.categoryId,
      name: prodForm.name,
      description: prodForm.description,
      price: Number(prodForm.price),
      costPrice: Number(prodForm.costPrice) || 0,
      imageUrl: prodForm.imageUrl,
      isVeg: prodForm.isVeg,
      isAvailable: prodForm.isAvailable,
      prepTimeMinutes: Number(prodForm.prepTimeMinutes) || 5,
    };

    try {
      if (editingProd) {
        await api.put(`/products/${editingProd._id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      await fetchMenuData();
      setProdModalOpen(false);
    } catch (err) {
      setProdError(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setProdSubmitting(false);
    }
  };

  const handleQuickAvailability = async (prod) => {
    try {
      const res = await api.patch(`/products/${prod._id}/availability`);
      setProducts((prev) =>
        prev.map((p) =>
          p._id === prod._id ? { ...p, isAvailable: res.data.isAvailable } : p
        )
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update availability.');
    }
  };

  const handleConfirmArchiveToggle = async () => {
    if (!confirmTarget) return;
    setTogglingStatus(true);
    try {
      const endpoint =
        confirmTarget.type === 'category'
          ? `/categories/${confirmTarget.item._id}/status`
          : `/products/${confirmTarget.item._id}/status`;
      await api.patch(endpoint);
      await fetchMenuData();
      setConfirmTarget(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed.');
    } finally {
      setTogglingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Menu &amp; Category Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Set separate menus, prices, and stock availability for each street stall
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => openCreateCategory()}
            disabled={stalls.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-50"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
          <button
            onClick={openCreateProduct}
            disabled={stalls.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {stalls.length === 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          Please create at least one stall in <strong>Stalls &amp; QR URLs</strong> before
          building your menu.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('products')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === 'products'
                ? 'bg-amber-500 text-slate-950 shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Menu Products ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === 'categories'
                ? 'bg-amber-500 text-slate-950 shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
          />
          <span>Show archived items</span>
        </label>
      </div>

      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tea, coffee, samosa, ice cream..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <select
              value={filterCategoryId}
              onChange={(e) => setFilterCategoryId(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name} ({cat.stallId?.stallCode})
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <Coffee className="w-10 h-10 text-amber-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-slate-900">No Products Found</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {categories.length === 0
                  ? 'First add categories (like Tea, Coffee, Snacks, Ice Creams) for your stall, then add your menu products.'
                  : 'Add products to this stall or adjust your search/category filters.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((prod) => (
                <div
                  key={prod._id}
                  className={`bg-white rounded-2xl border p-5 shadow-2xs flex flex-col justify-between gap-4 ${
                    prod.isActive ? 'border-slate-200' : 'border-red-200 bg-red-50/30'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          title={prod.isVeg ? 'Veg' : 'Non-Veg'}
                          className={`w-4 h-4 rounded-xs border-2 flex items-center justify-center shrink-0 ${
                            prod.isVeg ? 'border-emerald-600' : 'border-red-600'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              prod.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                            }`}
                          />
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                          {prod.stallId?.stallCode}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          {prod.categoryId?.name || 'Uncategorized'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditProduct(prod)}
                          title="Edit Product"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            setConfirmTarget({ type: 'product', item: prod })
                          }
                          title={prod.isActive ? 'Archive Product' : 'Restore Product'}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            prod.isActive
                              ? 'border-red-200 text-red-600 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-3 items-start">
                      <ProductThumbnail src={prod.imageUrl} alt={prod.name} />

                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">
                          {prod.name}
                        </h3>
                        {prod.description && (
                          <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                            {prod.description}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {prod.prepTimeMinutes}m
                          </span>
                          <span>• {prod.stallId?.name}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-lg font-extrabold text-slate-900">
                        ₹{Number(prod.price).toLocaleString('en-IN')}
                      </p>
                      {prod.costPrice > 0 && (
                        <p className="text-[11px] text-slate-500">
                          Est. Cost: ₹{prod.costPrice} (Margin: ₹
                          {(prod.price - prod.costPrice).toFixed(0)})
                        </p>
                      )}
                    </div>

                    {prod.isActive ? (
                      <button
                        onClick={() => handleQuickAvailability(prod)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          prod.isAvailable
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                        }`}
                      >
                        {prod.isAvailable ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Available</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Sold Out</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-red-100 text-red-700">
                        Archived
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'categories' && (
        <div>
          {loading ? (
            <div className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <Tag className="w-10 h-10 text-amber-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-slate-900">No Categories Yet</h3>
              <p className="text-sm text-slate-500 mt-1">
                Create categories like Tea, Coffee, Snacks, and Ice Creams for each
                stall.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className={`bg-white rounded-2xl border p-5 shadow-2xs flex items-center justify-between gap-3 ${
                    cat.isActive ? 'border-slate-200' : 'border-red-200 bg-red-50/30'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                        {cat.stallId?.stallCode}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        Order: #{cat.displayOrder}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-2">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <Store className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {cat.stallId?.name} • {cat.productCount ?? 0} products
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditCategory(cat)}
                      title="Edit Category"
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() =>
                        setConfirmTarget({ type: 'category', item: cat })
                      }
                      title={cat.isActive ? 'Archive Category' : 'Restore Category'}
                      className={`p-2 rounded-xl border cursor-pointer ${
                        cat.isActive
                          ? 'border-red-200 text-red-600 hover:bg-red-50'
                          : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                      }`}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCat ? 'Edit Category' : 'Add Menu Category'}
              </h3>
              <button
                onClick={() => setCatModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
              {catError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {catError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Stall *
                </label>
                <select
                  required
                  disabled={Boolean(editingCat)}
                  value={catForm.stallId}
                  onChange={(e) =>
                    setCatForm({ ...catForm, stallId: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none disabled:bg-slate-100"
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
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="e.g., Tea, Coffee, Snacks"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {CATEGORY_SUGGESTIONS.map((sugg) => (
                    <button
                      type="button"
                      key={sugg}
                      onClick={() => setCatForm({ ...catForm, name: sugg })}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-700 font-medium cursor-pointer"
                    >
                      + {sugg}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Display Order (0 appears first)
                </label>
                <input
                  type="number"
                  min="0"
                  value={catForm.displayOrder}
                  onChange={(e) =>
                    setCatForm({ ...catForm, displayOrder: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={catSubmitting}
                  className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-600 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {catSubmitting
                    ? 'Saving...'
                    : editingCat
                    ? 'Update Category'
                    : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {prodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 my-8 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingProd ? `Edit ${editingProd.name}` : 'Add Menu Product'}
              </h3>
              <button
                onClick={() => setProdModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-3.5">
              {prodError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {prodError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stall *
                  </label>
                  <select
                    required
                    disabled={Boolean(editingProd)}
                    value={prodForm.stallId}
                    onChange={(e) => handleProductStallChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none disabled:bg-slate-100"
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
                    Category *
                  </label>
                  <select
                    required
                    value={prodForm.categoryId}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, categoryId: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="">Select Category</option>
                    {categoriesForProductModal.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {prodForm.stallId && categoriesForProductModal.length === 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                    No categories exist for this stall yet.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const targetStall = prodForm.stallId;
                      setProdModalOpen(false);
                      openCreateCategory(targetStall);
                    }}
                    className="font-bold underline cursor-pointer shrink-0"
                  >
                    + Add Category First
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  placeholder="e.g., Masala Chai, Cold Coffee, Bun Maska"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.5"
                    value={prodForm.price}
                    onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                    placeholder="20"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Est. Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={prodForm.costPrice}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, costPrice: e.target.value })
                    }
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prep (mins)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={prodForm.prepTimeMinutes}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, prepTimeMinutes: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Description
                </label>
                <input
                  type="text"
                  value={prodForm.description}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, description: e.target.value })
                  }
                  placeholder="Optional (e.g., Freshly brewed ginger cardamom tea)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Photo (Upload from Device or Paste Image URL)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={prodForm.imageUrl}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, imageUrl: e.target.value })
                    }
                    placeholder="Paste direct image link or click Upload ->"
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileSelect}
                      className="hidden"
                    />
                  </label>
                  {prodForm.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setProdForm({ ...prodForm, imageUrl: '' })}
                      title="Remove photo"
                      className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {prodForm.imageUrl && (
                  <div className="mt-2 flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    {!previewFailed ? (
                      <>
                        <img
                          src={prodForm.imageUrl}
                          alt="Preview"
                          referrerPolicy="no-referrer"
                          onError={() => setPreviewFailed(true)}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <span className="text-xs text-emerald-700 font-medium">
                          Image loaded and ready!
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-red-600 leading-snug">
                        This URL did not load as an image. Right-click the photo in
                        your browser and choose <strong>Copy image address</strong>, or
                        click the <strong>Upload</strong> button instead.
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.isVeg}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, isVeg: e.target.checked })
                    }
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Vegetarian Item</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.isAvailable}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, isAvailable: e.target.checked })
                    }
                    className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Currently Available</span>
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={prodSubmitting || categoriesForProductModal.length === 0}
                  className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-600 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {prodSubmitting
                    ? 'Saving...'
                    : editingProd
                    ? 'Update Product'
                    : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title={
          confirmTarget?.item?.isActive
            ? `Archive ${confirmTarget?.type === 'category' ? 'Category' : 'Product'}?`
            : `Restore ${confirmTarget?.type === 'category' ? 'Category' : 'Product'}?`
        }
        message={
          confirmTarget?.item?.isActive
            ? `Archiving "${confirmTarget?.item?.name}" hides it from the menu while preserving all past order history.`
            : `Restore "${confirmTarget?.item?.name}" back onto the active menu?`
        }
        confirmLabel={confirmTarget?.item?.isActive ? 'Archive' : 'Restore'}
        confirmVariant={confirmTarget?.item?.isActive ? 'danger' : 'warning'}
        onConfirm={handleConfirmArchiveToggle}
        onCancel={() => setConfirmTarget(null)}
        loading={togglingStatus}
      />
    </div>
  );
};

export default MenuManagementPage;