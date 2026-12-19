import { useState } from 'react';
import toast from 'react-hot-toast';
import { Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import api from '../../services/api.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

export default function AdminProductsTab({ products, categories, onReload }) {
  const [form, setForm] = useState({
    name: '',
    category: categories[0]?._id || '',
    subcategorySlug: categories[0]?.subcategories?.[0]?.slug || '',
    basePrice: '1499',
    stock: '20',
    shortDescription: '',
    description: '',
    isFeatured: false,
    isNewArrival: false,
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [editFiles, setEditFiles] = useState([]);
  const [editing, setEditing] = useState(null);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/products', {
        ...form,
        category: form.category || categories[0]?._id,
        subcategorySlug: form.subcategorySlug,
        basePrice: Number(form.basePrice),
        stock: Number(form.stock),
        isFeatured: form.isFeatured,
        isNewArrival: form.isNewArrival,
      });
      const createdId = res.data.product?._id;
      if (createdId && selectedFiles.length > 0) {
        const fd = new FormData();
        selectedFiles.slice(0, 6).forEach((file) => fd.append('images', file));
        await api.post(`/products/${createdId}/images`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      toast.success('Product created');
      setForm({
        name: '',
        category: categories[0]?._id || '',
        subcategorySlug: categories[0]?.subcategories?.[0]?.slug || '',
        basePrice: '1499',
        stock: '20',
        shortDescription: '',
        description: '',
        isFeatured: false,
        isNewArrival: false,
      });
      setSelectedFiles([]);
      onReload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await api.put(`/products/${editing._id}`, {
        name: editing.name,
        category: editing.category?._id || editing.category,
        subcategorySlug: editing.subcategorySlug || '',
        basePrice: Number(editing.basePrice),
        shortDescription: editing.shortDescription,
        description: editing.description,
        isFeatured: Boolean(editing.isFeatured),
        isNewArrival: Boolean(editing.isNewArrival),
      });
      const originalProduct = products.find((product) => product._id === editing._id);
      const changedVariants = (editing.variants || []).filter((variant) => {
        const original = originalProduct?.variants?.find((item) => item._id === variant._id);
        return original && Number(original.stock) !== Number(variant.stock);
      });
      await Promise.all(changedVariants.map((variant) =>
        api.patch(`/inventory/${variant._id}`, { stock: Number(variant.stock) })
      ));
      if (editFiles.length > 0) {
        const fd = new FormData();
        editFiles.forEach((file) => fd.append('images', file));
        await api.post(`/products/${editing._id}/images?replace=true`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      toast.success(
        editFiles.length
          ? 'Product, stock, and images updated'
          : changedVariants.length
            ? 'Product and stock updated'
            : 'Product updated'
      );
      setEditing(null);
      setEditFiles([]);
      onReload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted');
      onReload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUploadMoreToProduct = async (productId, files) => {
    if (!files || files.length === 0) return;
    if (files.length > 6) {
      toast.error('Choose up to 6 images at a time.');
      return;
    }
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('images', f));
      await api.post(`/products/${productId}/images`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Images uploaded');
      onReload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Plus className="h-4 w-4 text-emerald-900" /> Add New Product (Multi-Image)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Product name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
          <select
            value={form.category}
            onChange={(e) => {
              const selected = categories.find((category) => category._id === e.target.value);
              setForm({
                ...form,
                category: e.target.value,
                subcategorySlug: selected?.subcategories?.[0]?.slug || '',
              });
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
          >
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
          <select
            value={form.subcategorySlug}
            onChange={(e) => setForm({ ...form, subcategorySlug: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
          >
            <option value="">No subcategory</option>
            {(categories.find((category) => category._id === form.category)?.subcategories || []).map((subcategory) => (
              <option key={subcategory.slug} value={subcategory.slug}>{subcategory.name}</option>
            ))}
          </select>
          <input
            type="number"
            required
            min="0"
            step="1"
            placeholder="Base price"
            value={form.basePrice}
            onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
          <label className="space-y-1 text-xs font-medium text-slate-600">
            Initial stock
            <input
              type="number"
              required
              min="0"
              step="1"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
          </label>
        </div>
        <input
          type="text"
          placeholder="Short description"
          value={form.shortDescription}
          onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
        />
        <div className="flex flex-wrap gap-5 text-xs text-slate-700">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              className="accent-emerald-900"
            />
            Featured product
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isNewArrival}
              onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
              className="accent-emerald-900"
            />
            New arrival
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" />
            <span>Select Multiple Images ({selectedFiles.length} selected)</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 6) toast.error('Choose up to 6 images at a time.');
                setSelectedFiles(files.slice(0, 6));
                e.target.value = '';
              }}
            />
          </label>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white">
            <Plus className="h-3.5 w-3.5" /> Create Product
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold text-right">Price</th>
              <th className="px-4 py-3 font-semibold text-right">Stock</th>
              <th className="px-4 py-3 font-semibold text-right">Images</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(p.basePrice)}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {(p.variants || []).reduce((total, variant) => total + Number(variant.stock || 0), 0)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{p.images?.length || 0}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                  <label className="inline-flex items-center gap-1 text-slate-700 hover:text-emerald-900 cursor-pointer font-semibold">
                    <Upload className="h-3.5 w-3.5" />
                    <span>+Imgs</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        handleUploadMoreToProduct(p._id, e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    onClick={() => {
                      setEditing({ ...p });
                      setEditFiles([]);
                    }}
                    className="text-emerald-900 font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button onClick={() => handleDelete(p._id)} className="text-slate-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Edit Product</h3>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setEditFiles([]);
                }}
                aria-label="Close edit product"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={editing.category?._id || editing.category || ''}
                  onChange={(e) => {
                    const selected = categories.find((category) => category._id === e.target.value);
                    setEditing({
                      ...editing,
                      category: e.target.value,
                      subcategorySlug: selected?.subcategories?.[0]?.slug || '',
                    });
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2"
                >
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>{category.name}</option>
                  ))}
                </select>
                <select
                  value={editing.subcategorySlug || ''}
                  onChange={(e) => setEditing({ ...editing, subcategorySlug: e.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="">No subcategory</option>
                  {(categories.find((category) => category._id === (editing.category?._id || editing.category))?.subcategories || []).map((subcategory) => (
                    <option key={subcategory.slug} value={subcategory.slug}>{subcategory.name}</option>
                  ))}
                </select>
              </div>
              <input
                type="number"
                required
                value={editing.basePrice}
                onChange={(e) => setEditing({ ...editing, basePrice: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
              <textarea
                rows={3}
                value={editing.shortDescription || ''}
                onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
              <div className="space-y-2">
                <p className="font-semibold text-slate-700">Inventory by size and color</p>
                {(editing.variants || []).length === 0 ? (
                  <p className="text-slate-500">No inventory variants are configured for this product.</p>
                ) : (
                  <div className="max-h-40 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-2">
                    {editing.variants.map((variant) => (
                      <label key={variant._id} className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-slate-700">
                          {variant.size} · {variant.color} <span className="text-slate-400">({variant.sku})</span>
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          aria-label={`Stock for ${variant.size} ${variant.color}`}
                          value={variant.stock}
                          onChange={(e) => setEditing((current) => ({
                            ...current,
                            variants: current.variants.map((item) =>
                              item._id === variant._id ? { ...item, stock: e.target.value } : item
                            ),
                          }))}
                          className="w-24 rounded-lg border border-slate-200 px-2 py-1.5 text-right tabular-nums"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-slate-700">Product images ({editing.images?.length || 0})</p>
                {editing.images?.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {editing.images.map((image) => (
                      <img
                        key={image._id || image.url}
                        src={image.url}
                        alt=""
                        className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                    ))}
                  </div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  Replace Images (up to 6)
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length > 6) {
                        toast.error('Choose up to 6 images at a time.');
                        setEditFiles([]);
                      } else {
                        setEditFiles(files);
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
                {editFiles.length > 0 && (
                  <p className="text-slate-500">{editFiles.length} new image(s) selected</p>
                )}
              </div>
              <div className="flex flex-wrap gap-5 text-slate-700">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isFeatured)}
                    onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                    className="accent-emerald-900"
                  />
                  Featured product
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isNewArrival)}
                    onChange={(e) => setEditing({ ...editing, isNewArrival: e.target.checked })}
                    className="accent-emerald-900"
                  />
                  New arrival
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setEditFiles([]);
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
