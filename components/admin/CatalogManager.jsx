'use client';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/catalog';
import { admin, adminApi } from '@/lib/shopping';
import CloudinaryUploader from './CloudinaryUploader';

const toSlug = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const paiseToRupees = (paise) => (paise == null ? '' : String(paise / 100));
const rupeesToPaise = (rupees) => Math.round(Number(rupees) * 100);
const formatMoney = (paise) => `₹${((paise || 0) / 100).toFixed(2)}`;
const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function cleanImages(images) {
  return (images || [])
    .filter((img) => img?.url)
    .map((img) => ({
      url: img.url.trim(),
      ...(img.alt?.trim() ? { alt: img.alt.trim() } : {}),
      ...(img.publicId?.trim() ? { publicId: img.publicId.trim() } : {})
    }));
}

function emptyForm(section, lookups) {
  const firstCat = lookups.categories[0]?._id || '';
  const firstProd = lookups.products[0]?._id || '';
  if (section === 'categories') {
    return { name: '', slug: '', description: '', images: [], active: true };
  }
  if (section === 'subcategories') {
    return { category: firstCat, name: '', slug: '', active: true };
  }
  if (section === 'products') {
    return {
      name: '',
      slug: '',
      sku: '',
      category: firstCat,
      subcategory: '',
      type: 'standard',
      price: '',
      salePrice: '',
      initialStock: '10',
      description: '',
      images: [],
      active: true,
      featured: false,
      seoTitle: '',
      seoDescription: '',
      seoKeywords: ''
    };
  }
  if (section === 'variants') {
    return { product: firstProd, name: '', sku: '', price: '', attributes: [{ key: '', value: '' }], active: true };
  }
  if (section === 'coupons') {
    return { code: '', type: 'percentage', value: '', minOrder: '0', maxDiscount: '', startsAt: '', expiresAt: '', usageLimit: '', active: true };
  }
  if (section === 'banners') {
    return { title: '', subtitle: '', link: '/shop', position: '0', images: [], mobileImages: [], active: true };
  }
  return { product: firstProd, variant: '', available: '0', lowStockThreshold: '5' };
}

function rowToForm(section, row) {
  if (section === 'categories') {
    return {
      name: row.name || '',
      slug: row.slug || '',
      description: row.description || '',
      images: row.image?.url ? [row.image] : [],
      active: row.active ?? true
    };
  }
  if (section === 'subcategories') {
    return {
      category: row.category || '',
      name: row.name || '',
      slug: row.slug || '',
      active: row.active ?? true
    };
  }
  if (section === 'products') {
    return {
      name: row.name || '',
      slug: row.slug || '',
      sku: row.sku || '',
      category: row.category || '',
      subcategory: row.subcategory || '',
      type: row.type || 'standard',
      price: paiseToRupees(row.price),
      salePrice: row.salePrice != null ? paiseToRupees(row.salePrice) : '',
      initialStock: '',
      description: row.description || '',
      images: row.images || [],
      active: row.active ?? true,
      featured: row.featured ?? false,
      seoTitle: row.seo?.title || '',
      seoDescription: row.seo?.description || '',
      seoKeywords: (row.seo?.keywords || []).join(', ')
    };
  }
  if (section === 'variants') {
    const entries = Object.entries(row.attributes || {});
    return {
      product: row.product || '',
      name: row.name || '',
      sku: row.sku || '',
      price: paiseToRupees(row.price),
      attributes: entries.length ? entries.map(([key, value]) => ({ key, value })) : [{ key: '', value: '' }],
      active: row.active ?? true
    };
  }
  if (section === 'coupons') {
    return {
      code: row.code || '',
      type: row.type || 'fixed',
      value: row.type === 'percentage' ? String(row.value ?? '') : paiseToRupees(row.value),
      minOrder: paiseToRupees(row.minOrder ?? 0),
      maxDiscount: row.maxDiscount != null ? paiseToRupees(row.maxDiscount) : '',
      startsAt: toLocalInput(row.startsAt),
      expiresAt: toLocalInput(row.expiresAt),
      usageLimit: row.usageLimit != null ? String(row.usageLimit) : '',
      active: row.active ?? true
    };
  }
  if (section === 'banners') {
    return {
      title: row.title || '',
      subtitle: row.subtitle || '',
      link: row.link || '',
      position: String(row.position ?? 0),
      images: row.image?.url ? [row.image] : [],
      mobileImages: row.mobileImage?.url ? [row.mobileImage] : [],
      active: row.active ?? true
    };
  }
  return {
    product: row.product || '',
    variant: row.variant || '',
    available: String(row.available ?? 0),
    lowStockThreshold: String(row.lowStockThreshold ?? 5)
  };
}

export default function CatalogManager({ section }) {
  const [rows, setRows] = useState([]);
  const [account, setAccount] = useState(null);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [lookups, setLookups] = useState({ categories: [], subcategories: [], products: [], variants: [] });

  const path = '/admin/' + section;

  const loadLookups = useCallback(async () => {
    try {
      const [c, s, p, v] = await Promise.all([
        adminApi('/admin/categories?limit=100'),
        adminApi('/admin/subcategories?limit=100'),
        adminApi('/admin/products?limit=100'),
        adminApi('/admin/variants?limit=100')
      ]);
      setLookups({
        categories: c.data || [],
        subcategories: s.data || [],
        products: p.data || [],
        variants: v.data || []
      });
    } catch {
      // Handled by main load error state
    }
  }, []);

  const load = useCallback(async (authenticatedAccount = null) => {
    try {
      const current = authenticatedAccount || (await admin());
      if (!current) {
        setAccount(null);
        setRows([]);
        setForm(null);
        setError('Please sign in to continue');
        return;
      }
      setAccount(current);
      const [r] = await Promise.all([adminApi(`${path}?page=${page}`), loadLookups()]);
      setRows(r.data || []);
      setPages(r.pagination?.pages || 1);
      setError('');
    } catch (e) {
      if (e.status === 401) {
        setAccount(null);
        setRows([]);
      }
      setError(e.message);
    }
  }, [path, page, loadLookups]);

  useEffect(() => {
    let live = true;
    (async () => {
      const current = await admin();
      if (!current) {
        if (live) {
          setAccount(null);
          setRows([]);
          setError('Please sign in to continue');
        }
        return;
      }
      try {
        const [r, c, s, p, v] = await Promise.all([
          adminApi(`${path}?page=${page}`),
          adminApi('/admin/categories?limit=100'),
          adminApi('/admin/subcategories?limit=100'),
          adminApi('/admin/products?limit=100'),
          adminApi('/admin/variants?limit=100')
        ]);
        if (live) {
          setAccount(current);
          setRows(r.data || []);
          setPages(r.pagination?.pages || 1);
          setLookups({
            categories: c.data || [],
            subcategories: s.data || [],
            products: p.data || [],
            variants: v.data || []
          });
          setError('');
        }
      } catch (e) {
        if (live) {
          if (e.status === 401) setAccount(null);
          setError(e.message);
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [path, page]);

  async function login(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await api('/auth/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setPassword('');
      await load(res.data);
    } catch (e) {
      setError(e.message);
    }
  }

  async function logout() {
    setError('');
    setNotice('');
    try {
      await api('/auth/admin/logout', { method: 'POST', body: '{}' });
    } finally {
      setAccount(null);
      setRows([]);
      setForm(null);
      setError('Signed out. Please sign in to continue');
    }
  }

  function openAdd() {
    setError('');
    setNotice('');
    setEditing(null);
    setSlugLocked(false);
    setForm(emptyForm(section, lookups));
  }

  function openEdit(row) {
    setError('');
    setNotice('');
    setEditing(row._id);
    setSlugLocked(true);
    setForm(rowToForm(section, row));
  }

  function buildPayload() {
    if (section === 'categories') {
      const images = cleanImages(form.images);
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        active: Boolean(form.active),
        ...(form.description.trim() ? { description: form.description.trim() } : {})
      };
      if (images[0]) payload.image = images[0];
      else if (editing) payload.image = null;
      return payload;
    }
    if (section === 'subcategories') {
      return {
        category: form.category,
        name: form.name.trim(),
        slug: form.slug.trim(),
        active: Boolean(form.active)
      };
    }
    if (section === 'products') {
      const price = rupeesToPaise(form.price);
      const salePrice = form.salePrice !== '' ? rupeesToPaise(form.salePrice) : null;
      if (!Number.isSafeInteger(price) || price < 0) throw new Error('Enter a valid price');
      if (salePrice !== null && (!Number.isSafeInteger(salePrice) || salePrice < 0 || salePrice > price)) {
        throw new Error('Sale price must be between 0 and regular price');
      }
      const keywords = form.seoKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const seo = {};
      if (form.seoTitle.trim()) seo.title = form.seoTitle.trim();
      if (form.seoDescription.trim()) seo.description = form.seoDescription.trim();
      if (keywords.length) seo.keywords = keywords;

      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        sku: form.sku.trim(),
        category: form.category,
        subcategory: form.subcategory || null,
        type: form.type,
        price,
        salePrice,
        description: form.description.trim(),
        images: cleanImages(form.images),
        active: Boolean(form.active),
        featured: Boolean(form.featured)
      };
      if (Object.keys(seo).length) payload.seo = seo;
      return payload;
    }
    if (section === 'variants') {
      const price = rupeesToPaise(form.price);
      if (!Number.isSafeInteger(price) || price < 0) throw new Error('Enter a valid variant price');
      const attributes = {};
      for (const pair of form.attributes || []) {
        if (pair.key.trim() && pair.value.trim()) attributes[pair.key.trim()] = pair.value.trim();
      }
      return {
        product: form.product,
        name: form.name.trim(),
        sku: form.sku.trim(),
        price,
        active: Boolean(form.active),
        ...(Object.keys(attributes).length ? { attributes } : {})
      };
    }
    if (section === 'coupons') {
      const isPct = form.type === 'percentage';
      const value = isPct ? Math.round(Number(form.value)) : rupeesToPaise(form.value);
      if (!Number.isSafeInteger(value) || value < 0 || (isPct && value > 100)) {
        throw new Error(isPct ? 'Percentage discount must be between 0 and 100' : 'Enter a valid discount amount');
      }
      const minOrder = form.minOrder !== '' ? rupeesToPaise(form.minOrder) : 0;
      const maxDiscount = form.maxDiscount !== '' ? rupeesToPaise(form.maxDiscount) : null;
      const usageLimit = form.usageLimit !== '' ? Number(form.usageLimit) : null;
      if (!Number.isSafeInteger(minOrder) || minOrder < 0) throw new Error('Enter a valid minimum order amount');
      if (maxDiscount !== null && (!Number.isSafeInteger(maxDiscount) || maxDiscount < 0)) throw new Error('Enter a valid maximum discount');
      if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) throw new Error('Usage limit must be at least 1');
      return {
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value,
        minOrder,
        maxDiscount,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        usageLimit,
        active: Boolean(form.active)
      };
    }
    if (section === 'banners') {
      const desktop = cleanImages(form.images);
      const mobile = cleanImages(form.mobileImages);
      if (!desktop[0]) throw new Error('Upload or add a desktop banner image');
      const position = Number(form.position || 0);
      if (!Number.isInteger(position) || position < 0) throw new Error('Position must be 0 or greater');
      return {
        ...(form.title.trim() ? { title: form.title.trim() } : {}),
        ...(form.subtitle.trim() ? { subtitle: form.subtitle.trim() } : {}),
        image: desktop[0],
        mobileImage: mobile[0] ?? null,
        ...(form.link.trim() ? { link: form.link.trim() } : {}),
        position,
        active: Boolean(form.active)
      };
    }
    return {
      product: form.product,
      variant: form.variant || null,
      available: Number(form.available),
      lowStockThreshold: Number(form.lowStockThreshold || 5)
    };
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = buildPayload();
      const target = path + (editing && section !== 'inventory' ? '/' + editing : '');
      const method = editing || section === 'inventory' ? 'PUT' : 'POST';
      const saved = await adminApi(target, { method, body: JSON.stringify(payload) });

      if (section === 'products' && !editing && form.initialStock !== '') {
        const available = Number(form.initialStock);
        if (Number.isInteger(available) && available >= 0) {
          await adminApi('/admin/inventory', {
            method: 'PUT',
            body: JSON.stringify({ product: saved.data._id, variant: null, available, lowStockThreshold: 5 })
          });
        }
      }

      setForm(null);
      setEditing(null);
      setNotice(editing ? 'Record updated successfully.' : 'Record saved successfully.');
      await load(account);
    } catch (err) {
      if (err.status === 401) {
        setAccount(null);
        setError('Session expired. Please sign in again before saving.');
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const nameById = (list, id) => list.find((x) => x._id === id)?.name || id;
  const filteredSubcategories = form ? lookups.subcategories.filter((s) => s.category === form.category) : [];
  const filteredVariants = form ? lookups.variants.filter((v) => v.product === form.product) : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-serif capitalize">{section}</h1>
        {account && (
          <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 rounded bg-[#b85c7a] px-4 py-2 text-sm text-white hover:bg-[#984762]">
            <Plus size={16} /> Add {section === 'categories' ? 'category' : section === 'subcategories' ? 'subcategory' : section === 'inventory' ? 'stock entry' : section.slice(0, -1)}
          </button>
        )}
      </div>

      {account ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-pink-100 bg-white px-4 py-3 text-sm">
          <span>Signed in as <strong>{account.email}</strong> ({account.role})</span>
          <button type="button" onClick={logout} className="rounded border border-gray-300 px-3 py-1 text-xs">Sign out</button>
        </div>
      ) : (
        <form onSubmit={login} className="flex flex-wrap gap-2 rounded-lg border border-pink-100 bg-white p-3">
          <input aria-label="Admin email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Admin email" className="rounded border p-2 text-sm" />
          <input aria-label="Admin password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="rounded border p-2 text-sm" />
          <button className="rounded bg-[#b85c7a] px-4 py-2 text-sm text-white">Sign in</button>
          <button
            type="button"
            className="rounded border border-gray-300 px-3 py-2 text-sm"
            onClick={async () => {
              try {
                const res = await api('/auth/admin/refresh', { method: 'POST', body: '{}' });
                await load(res.data);
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            Refresh session
          </button>
        </form>
      )}

      {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      {form && (
        <form onSubmit={save} className="space-y-4 rounded-xl border border-pink-100 bg-white p-6">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3">
            <h2 className="text-xl font-serif">{editing ? 'Edit' : 'Add'} {section}</h2>
            <button type="button" onClick={() => setForm(null)} className="text-sm text-gray-500">Close</button>
          </div>

          {section === 'categories' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                Category name
                <input
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((f) => ({ ...f, name, slug: slugLocked ? f.slug : toSlug(name) }));
                  }}
                  className="mt-1 w-full rounded border border-gray-300 p-2"
                />
              </label>
              <label className="block text-sm">
                Slug
                <input
                  required
                  pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setForm((f) => ({ ...f, slug: e.target.value }));
                  }}
                  className="mt-1 w-full rounded border border-gray-300 p-2"
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                Description
                <textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <div className="sm:col-span-2">
                <CloudinaryUploader label="Category image" multiple={false} images={form.images} onChange={(images) => setForm((f) => ({ ...f, images }))} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                Active
              </label>
            </div>
          )}

          {section === 'subcategories' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm sm:col-span-2">
                Parent category
                <select required value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2">
                  <option value="">Select category</option>
                  {lookups.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </label>
              <label className="block text-sm">
                Subcategory name
                <input
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((f) => ({ ...f, name, slug: slugLocked ? f.slug : toSlug(name) }));
                  }}
                  className="mt-1 w-full rounded border border-gray-300 p-2"
                />
              </label>
              <label className="block text-sm">
                Slug
                <input
                  required
                  pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setForm((f) => ({ ...f, slug: e.target.value }));
                  }}
                  className="mt-1 w-full rounded border border-gray-300 p-2"
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                Active
              </label>
            </div>
          )}

          {section === 'products' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                Product name
                <input
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((f) => ({ ...f, name, slug: slugLocked ? f.slug : toSlug(name) }));
                  }}
                  className="mt-1 w-full rounded border border-gray-300 p-2"
                />
              </label>
              <label className="block text-sm">
                Slug
                <input
                  required
                  pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setForm((f) => ({ ...f, slug: e.target.value }));
                  }}
                  className="mt-1 w-full rounded border border-gray-300 p-2"
                />
              </label>
              <label className="block text-sm">
                SKU
                <input required value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Product type
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2">
                  <option value="standard">Standard</option>
                  <option value="hamper">Hamper</option>
                  <option value="customizable">Customizable</option>
                </select>
              </label>
              <label className="block text-sm">
                Category
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value, subcategory: '' }))}
                  className="mt-1 w-full rounded border border-gray-300 p-2"
                >
                  <option value="">Select category</option>
                  {lookups.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </label>
              <label className="block text-sm">
                Subcategory (optional)
                <select value={form.subcategory} onChange={(e) => setForm((f) => ({ ...f, subcategory: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2">
                  <option value="">None</option>
                  {filteredSubcategories.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </label>
              <label className="block text-sm">
                Regular price (₹)
                <input type="number" step="0.01" min="0" required value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Sale price (₹, optional)
                <input type="number" step="0.01" min="0" value={form.salePrice} onChange={(e) => setForm((f) => ({ ...f, salePrice: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              {!editing && (
                <label className="block text-sm">
                  Initial stock (optional)
                  <input type="number" step="1" min="0" value={form.initialStock} onChange={(e) => setForm((f) => ({ ...f, initialStock: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
                </label>
              )}
              <div className="flex items-center gap-6 pt-5">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                  Active (visible on /shop)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))} />
                  Featured
                </label>
              </div>
              <label className="block text-sm sm:col-span-2">
                Description
                <textarea required rows={4} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <div className="sm:col-span-2">
                <CloudinaryUploader label="Product images (up to 5)" multiple maxImages={5} images={form.images} onChange={(images) => setForm((f) => ({ ...f, images }))} />
              </div>
              <label className="block text-sm">
                SEO title (optional)
                <input value={form.seoTitle} onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                SEO keywords (comma separated)
                <input value={form.seoKeywords} onChange={(e) => setForm((f) => ({ ...f, seoKeywords: e.target.value }))} placeholder="birthday, gift hamper, luxury" className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm sm:col-span-2">
                SEO description (optional)
                <textarea rows={2} value={form.seoDescription} onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
            </div>
          )}

          {section === 'variants' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm sm:col-span-2">
                Product
                <select required disabled={Boolean(editing)} value={form.product} onChange={(e) => setForm((f) => ({ ...f, product: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2 disabled:bg-gray-100">
                  <option value="">Select product</option>
                  {lookups.products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
              </label>
              <label className="block text-sm">
                Variant name
                <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                SKU
                <input required value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Price (₹)
                <input type="number" step="0.01" min="0" required value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="flex items-center gap-2 pt-6 text-sm">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                Active
              </label>
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Attributes (optional)</span>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, attributes: [...f.attributes, { key: '', value: '' }] }))}
                    className="text-xs text-[#b85c7a] underline"
                  >
                    + Add attribute
                  </button>
                </div>
                {form.attributes.map((pair, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      placeholder="Name (e.g. Size)"
                      value={pair.key}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          attributes: f.attributes.map((a, i) => (i === idx ? { ...a, key: e.target.value } : a))
                        }))
                      }
                      className="flex-1 rounded border border-gray-300 p-2 text-sm"
                    />
                    <input
                      placeholder="Value (e.g. Large)"
                      value={pair.value}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          attributes: f.attributes.map((a, i) => (i === idx ? { ...a, value: e.target.value } : a))
                        }))
                      }
                      className="flex-1 rounded border border-gray-300 p-2 text-sm"
                    />
                    <button
                      type="button"
                      aria-label="Remove attribute"
                      onClick={() => setForm((f) => ({ ...f, attributes: f.attributes.filter((_, i) => i !== idx) }))}
                      className="p-2 text-red-700"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'coupons' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                Coupon code
                <input required value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="WELCOME10" className="mt-1 w-full rounded border border-gray-300 p-2 uppercase" />
              </label>
              <label className="block text-sm">
                Discount type
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2">
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed amount (₹)</option>
                </select>
              </label>
              <label className="block text-sm">
                {form.type === 'percentage' ? 'Discount (%)' : 'Discount amount (₹)'}
                <input type="number" step={form.type === 'percentage' ? '1' : '0.01'} min="0" max={form.type === 'percentage' ? '100' : undefined} required value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Minimum order (₹)
                <input type="number" step="0.01" min="0" value={form.minOrder} onChange={(e) => setForm((f) => ({ ...f, minOrder: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Maximum discount cap (₹, optional)
                <input type="number" step="0.01" min="0" value={form.maxDiscount} onChange={(e) => setForm((f) => ({ ...f, maxDiscount: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Usage limit (optional)
                <input type="number" step="1" min="1" value={form.usageLimit} onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))} placeholder="Unlimited" className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Starts at (optional)
                <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Expires at (optional)
                <input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                Active
              </label>
            </div>
          )}

          {section === 'banners' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                Banner title (optional)
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Festive Gifting Collection" className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Slide order (position)
                <input type="number" step="1" min="0" required value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Subtitle (optional)
                <input value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} placeholder="Thoughtful hampers crafted with love" className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Link path or URL (optional)
                <input value={form.link} onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))} placeholder="/shop" className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <div className="sm:col-span-2">
                <CloudinaryUploader label="Desktop banner image (recommended wide landscape)" multiple={false} images={form.images} onChange={(images) => setForm((f) => ({ ...f, images }))} />
              </div>
              <div className="sm:col-span-2">
                <CloudinaryUploader label="Mobile banner image (optional; falls back to desktop banner if empty)" multiple={false} images={form.mobileImages} onChange={(mobileImages) => setForm((f) => ({ ...f, mobileImages }))} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                Active (visible on home page slider)
              </label>
            </div>
          )}

          {section === 'inventory' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                Product
                <select required value={form.product} onChange={(e) => setForm((f) => ({ ...f, product: e.target.value, variant: '' }))} className="mt-1 w-full rounded border border-gray-300 p-2">
                  <option value="">Select product</option>
                  {lookups.products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
              </label>
              <label className="block text-sm">
                Variant (optional)
                <select value={form.variant} onChange={(e) => setForm((f) => ({ ...f, variant: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2">
                  <option value="">Default (no variant)</option>
                  {filteredVariants.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
                </select>
              </label>
              <label className="block text-sm">
                Available stock
                <input type="number" step="1" min="0" required value={form.available} onChange={(e) => setForm((f) => ({ ...f, available: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
              <label className="block text-sm">
                Low stock threshold
                <input type="number" step="1" min="0" required value={form.lowStockThreshold} onChange={(e) => setForm((f) => ({ ...f, lowStockThreshold: e.target.value }))} className="mt-1 w-full rounded border border-gray-300 p-2" />
              </label>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-pink-100 pt-4">
            <button type="button" onClick={() => setForm(null)} className="rounded border border-gray-300 px-4 py-2 text-sm">
              Cancel
            </button>
            <button disabled={busy} className="rounded bg-[#b85c7a] px-5 py-2 text-sm text-white hover:bg-[#984762] disabled:opacity-50">
              {busy ? 'Saving…' : editing ? 'Update record' : 'Save record'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-auto rounded-xl border border-pink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-pink-50">
            <tr>
              <th className="p-3">Name / product</th>
              <th className="p-3">Details</th>
              <th className="p-3">Status / stock</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._id} className="border-b border-pink-50">
                <td className="flex items-center gap-3 p-3">
                  {(r.images?.[0]?.url || r.image?.url) && (
                    <Image src={r.images?.[0]?.url || r.image?.url} alt={r.name || 'Preview'} width={40} height={40} className="size-10 rounded bg-pink-50 object-cover" />
                  )}
                  <div>
                    <div className="font-medium">{section === 'inventory' ? nameById(lookups.products, r.product) : section === 'coupons' ? r.code : section === 'banners' ? r.title || `Banner #${r.position ?? 0}` : r.name}</div>
                    <div className="text-xs text-gray-500">
                      {section === 'coupons'
                        ? `${r.used || 0}${r.usageLimit ? ` / ${r.usageLimit}` : ''} used`
                        : section === 'banners'
                          ? `Order #${r.position ?? 0}${r.mobileImage?.url ? ' · Desktop + Mobile' : ' · Desktop only'}`
                          : r.slug || r.sku || r._id}
                    </div>
                  </div>
                </td>
                <td className="p-3 text-gray-600">
                  {section === 'products' && `${nameById(lookups.categories, r.category)} · ${formatMoney(r.salePrice ?? r.price)}`}
                  {section === 'subcategories' && nameById(lookups.categories, r.category)}
                  {section === 'variants' && `${nameById(lookups.products, r.product)} · ${formatMoney(r.price)}`}
                  {section === 'coupons' && `${r.type === 'percentage' ? `${r.value}% off` : `${formatMoney(r.value)} off`}${r.minOrder ? ` · Min ${formatMoney(r.minOrder)}` : ''}`}
                  {section === 'banners' && `${r.subtitle || '—'}${r.link ? ` · ${r.link}` : ''}`}
                  {section === 'inventory' && (r.variant ? nameById(lookups.variants, r.variant) : 'Default')}
                  {section === 'categories' && (r.description || '—')}
                </td>
                <td className="p-3">{section === 'inventory' ? `${r.available} available` : r.active ? 'Active' : 'Inactive'}</td>
                <td className="space-x-3 whitespace-nowrap p-3">
                  <button type="button" className="inline-flex items-center gap-1 text-[#b85c7a]" onClick={() => openEdit(r)}>
                    <Pencil size={14} /> Edit
                  </button>
                  {section !== 'inventory' && (
                    <button
                      type="button"
                      className="text-gray-600 hover:text-red-700"
                      onClick={async () => {
                        if (!confirm('Deactivate record?')) return;
                        try {
                          await adminApi(path + '/' + r._id, { method: 'DELETE', body: '{}' });
                          await load(account);
                        } catch (e) {
                          setError(e.message);
                        }
                      }}
                    >
                      Deactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-gray-500">
                  No records to show.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3 text-sm">
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-50">
          Previous
        </button>
        <span>
          {page} / {Math.max(1, pages)}
        </span>
        <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-50">
          Next
        </button>
      </div>
    </div>
  );
}
