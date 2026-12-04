import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Plus, Shield, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Order, Product } from '../types';

const CATEGORIES = [
  'Running shoes',
  'Lifestyle sneakers',
  'Originals',
  'Basketball shoes',
  'Training shoes',
  'Casual sneakers',
  'Performance shoes',
  'Premium collections',
];

export default function AdminDashboardPage() {
  const { user, loading: authLoading, claimAdmin, login } = useAuth();

  const [adminStatus, setAdminStatus] = useState<{ hasAdmin: boolean; envPasscodeSet: boolean } | null>(null);
  const [setupName, setSetupName] = useState('Store Administrator');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPasscode, setSetupPasscode] = useState('');
  const [setupError, setSetupError] = useState('');

  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'customers'>('overview');
  const [stats, setStats] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomerOrders, setSelectedCustomerOrders] = useState<{ name: string; orders: Order[] } | null>(null);

  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [productSizesStr, setProductSizesStr] = useState('7, 8, 9, 10, 11, 12');
  const [productImagesStr, setProductImagesStr] = useState('/images/products/shoe-01.webp');
  const [uploading, setUploading] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    const [dashRes, prodRes, ordRes, custRes] = await Promise.all([
      api.get('/admin/dashboard'),
      api.get('/products', { params: { limit: 60 } }),
      api.get('/admin/orders'),
      api.get('/admin/customers'),
    ]);
    setStats(dashRes.data.stats);
    setProducts(prodRes.data.products || []);
    setOrders(ordRes.data.orders || []);
    setCustomers(custRes.data.customers || []);
  }, [user]);

  useEffect(() => {
    api.get('/auth/admin/status').then(({ data }) => setAdminStatus(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user, loadAdminData]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    try {
      if (adminStatus && (!adminStatus.hasAdmin || adminStatus.envPasscodeSet)) {
        await claimAdmin({
          name: setupName,
          email: setupEmail,
          password: setupPassword,
          passcode: setupPasscode || undefined,
        });
      } else {
        await login(setupEmail, setupPassword);
      }
    } catch (err: any) {
      setSetupError(err?.response?.data?.error || 'Authentication failed');
    }
  };

  if (authLoading) {
    return (
      <div className="bg-white text-black pt-32 pb-20 text-center text-xs uppercase tracking-[0.16em]">
        Verifying Access...
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    const canClaim = adminStatus && (!adminStatus.hasAdmin || adminStatus.envPasscodeSet);
    return (
      <div className="bg-white text-black pt-28 pb-24 min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-md border border-black p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5" />
            <h1 className="font-display text-3xl font-bold uppercase tracking-tight">
              {canClaim ? 'First-Run Admin Setup' : 'Admin Sign In'}
            </h1>
          </div>
          <p className="text-xs text-[#808080] leading-relaxed">
            {canClaim
              ? 'No administrator has been configured yet. Create your protected admin credentials below.'
              : user
              ? 'Signed in as a customer account. Sign in with an administrator account to access this portal.'
              : 'Enter your administrator credentials to manage products, 3D models, orders, and customers.'}
          </p>

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            {canClaim && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">
                  Admin Name
                </label>
                <input
                  type="text"
                  required
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={setupEmail}
                onChange={(e) => setSetupEmail(e.target.value)}
                placeholder="admin@stride.studio"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={setupPassword}
                onChange={(e) => setSetupPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
              />
            </div>

            {adminStatus?.envPasscodeSet && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">
                  Setup Passcode
                </label>
                <input
                  type="password"
                  required
                  value={setupPasscode}
                  onChange={(e) => setSetupPasscode(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
                />
              </div>
            )}

            {setupError && <p className="text-xs border border-black bg-[#F2F2F2] p-2.5">{setupError}</p>}

            <button
              type="submit"
              className="w-full py-3.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
            >
              {canClaim ? 'Claim Administrator Access' : 'Sign In as Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const openNewProductForm = () => {
    setEditingProduct({
      name: '',
      category: 'Originals',
      gender: 'unisex',
      collectionTag: 'Monochrome Atelier',
      description: '',
      price: 180,
      discountPrice: null,
      stock: 25,
      modelUrl: '/models/hero-sneaker.glb',
      featured: false,
      bestseller: false,
    });
    setProductSizesStr('7, 8, 9, 10, 11, 12');
    setProductImagesStr('/images/products/shoe-01.webp');
  };

  const openEditProductForm = (p: Product) => {
    setEditingProduct({ ...p });
    setProductSizesStr(p.sizes.join(', '));
    setProductImagesStr(p.images.join(', '));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'image' | 'model') => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/products/upload', formData);
      if (target === 'model') {
        setEditingProduct((prev) => ({ ...prev, modelUrl: data.url }));
      } else {
        setProductImagesStr((prev) => (prev.trim() ? `${prev}, ${data.url}` : data.url));
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const sizes = productSizesStr
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const images = productImagesStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      ...editingProduct,
      sizes: sizes.length ? sizes : [8, 9, 10, 11],
      images: images.length ? images : ['/images/products/shoe-01.webp'],
    };

    if (editingProduct._id) {
      await api.put(`/products/${editingProduct._id}`, payload);
    } else {
      await api.post('/products', payload);
    }
    setEditingProduct(null);
    await loadAdminData();
  };

  const handleDeleteProduct = async (id: string) => {
    await api.delete(`/products/${id}`);
    await loadAdminData();
  };

  const handleUpdateOrderStatus = async (orderId: string, orderStatus: string) => {
    await api.put(`/admin/orders/${orderId}/status`, { orderStatus });
    await loadAdminData();
  };

  const handleInspectCustomer = async (cust: any) => {
    const { data } = await api.get(`/admin/customers/${cust._id}/orders`);
    setSelectedCustomerOrders({ name: cust.name, orders: data.orders || [] });
  };

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
        {/* Header */}
        <div className="pb-6 border-b border-[#E5E5E5] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">Store Management</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-1">
              Admin Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['overview', 'products', 'orders', 'customers'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] border cursor-pointer ${
                  tab === t ? 'bg-black text-white border-black' : 'bg-white text-black border-[#E5E5E5]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && stats && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { label: 'Total Products', value: stats.totalProducts },
                { label: 'Total Orders', value: stats.totalOrders },
                { label: 'Customers', value: stats.totalCustomers },
                { label: 'Total Sales', value: `$${Number(stats.totalSales).toLocaleString()}` },
              ].map((kpi) => (
                <div key={kpi.label} className="border border-black p-6">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#808080]">{kpi.label}</p>
                  <p className="font-mono-num text-3xl font-semibold mt-2">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="border border-[#E5E5E5] p-6">
              <h2 className="font-display text-2xl font-bold uppercase mb-4">Recent Orders</h2>
              {orders.length === 0 ? (
                <p className="text-xs text-[#808080]">No orders placed yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-black uppercase tracking-[0.12em]">
                        <th className="py-3 pr-4">Order ID</th>
                        <th className="py-3 pr-4">Customer</th>
                        <th className="py-3 pr-4">Total</th>
                        <th className="py-3 pr-4">Payment</th>
                        <th className="py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5E5]">
                      {orders.slice(0, 8).map((o) => (
                        <tr key={o._id}>
                          <td className="py-3 pr-4 font-mono-num font-semibold">
                            <Link to={`/orders/${o._id}`} className="underline">
                              {o.orderNumber}
                            </Link>
                          </td>
                          <td className="py-3 pr-4">{o.customerName}</td>
                          <td className="py-3 pr-4 font-mono-num">${o.totalAmount.toFixed(2)}</td>
                          <td className="py-3 pr-4 uppercase">{o.paymentStatus}</td>
                          <td className="py-3 uppercase font-semibold">{o.orderStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {tab === 'products' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <p className="text-xs text-[#808080] font-mono-num">{products.length} products in catalog</p>
              <button
                type="button"
                onClick={openNewProductForm}
                className="px-5 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>

            {editingProduct && (
              <form onSubmit={handleSaveProduct} className="border border-black p-6 space-y-4 bg-[#F2F2F2]/40">
                <h2 className="font-display text-2xl font-bold uppercase">
                  {editingProduct._id ? `Edit: ${editingProduct.name}` : 'Create New Product'}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">Name</label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name || ''}
                      onChange={(e) => setEditingProduct((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3 py-2 text-xs border border-[#E5E5E5] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">Category</label>
                    <select
                      value={editingProduct.category || 'Originals'}
                      onChange={(e) => setEditingProduct((p) => ({ ...p, category: e.target.value }))}
                      className="w-full px-3 py-2 text-xs border border-[#E5E5E5] bg-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">Price ($)</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={editingProduct.price || 0}
                      onChange={(e) => setEditingProduct((p) => ({ ...p, price: Number(e.target.value) }))}
                      className="w-full px-3 py-2 text-xs border border-[#E5E5E5] bg-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">Discount Price ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={editingProduct.discountPrice ?? ''}
                      onChange={(e) =>
                        setEditingProduct((p) => ({
                          ...p,
                          discountPrice: e.target.value ? Number(e.target.value) : null,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs border border-[#E5E5E5] bg-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">Stock</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={editingProduct.stock ?? 0}
                      onChange={(e) => setEditingProduct((p) => ({ ...p, stock: Number(e.target.value) }))}
                      className="w-full px-3 py-2 text-xs border border-[#E5E5E5] bg-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">UK Sizes (comma separated)</label>
                    <input
                      type="text"
                      value={productSizesStr}
                      onChange={(e) => setProductSizesStr(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#E5E5E5] bg-white font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">
                      Product Image Paths (comma separated)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={productImagesStr}
                        onChange={(e) => setProductImagesStr(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs border border-[#E5E5E5] bg-white"
                      />
                      <label className="px-3 py-2 border border-black text-xs uppercase tracking-[0.1em] cursor-pointer flex items-center gap-1 bg-white">
                        <Upload className="w-3.5 h-3.5" />
                        {uploading ? '...' : 'Upload'}
                        <input
                          type="file"
                          accept=".webp,.png,.jpg,.jpeg"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'image')}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">
                      3D GLB/GLTF Model URL
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editingProduct.modelUrl || ''}
                        onChange={(e) => setEditingProduct((p) => ({ ...p, modelUrl: e.target.value || null }))}
                        placeholder="/models/hero-sneaker.glb"
                        className="flex-1 px-3 py-2 text-xs border border-[#E5E5E5] bg-white"
                      />
                      <label className="px-3 py-2 border border-black text-xs uppercase tracking-[0.1em] cursor-pointer flex items-center gap-1 bg-white">
                        <Upload className="w-3.5 h-3.5" />
                        GLB
                        <input
                          type="file"
                          accept=".glb,.gltf"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'model')}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">Description</label>
                  <textarea
                    required
                    rows={2}
                    value={editingProduct.description || ''}
                    onChange={(e) => setEditingProduct((p) => ({ ...p, description: e.target.value }))}
                    className="w-full px-3 py-2 text-xs border border-[#E5E5E5] bg-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="px-5 py-2.5 border border-[#E5E5E5] text-xs uppercase tracking-[0.12em] cursor-pointer bg-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                  >
                    Save Product
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto border border-[#E5E5E5]">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-black bg-[#F2F2F2] uppercase tracking-[0.12em]">
                    <th className="p-3">SKU</th>
                    <th className="p-3">Product</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">3D</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td className="p-3 font-mono-num text-[#808080]">{p.productId}</td>
                      <td className="p-3 font-semibold flex items-center gap-2.5">
                        <img src={p.images[0]} alt={p.name} className="w-10 h-8 object-contain bg-[#F2F2F2] p-0.5" />
                        {p.name}
                      </td>
                      <td className="p-3">{p.category}</td>
                      <td className="p-3 font-mono-num">${p.discountPrice ?? p.price}</td>
                      <td className="p-3 font-mono-num">{p.stock}</td>
                      <td className="p-3">{p.modelUrl ? 'GLB' : '2D'}</td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditProductForm(p)}
                          className="p-1.5 border border-[#E5E5E5] hover:border-black cursor-pointer"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p._id)}
                          className="p-1.5 border border-[#E5E5E5] hover:border-black cursor-pointer"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <div className="border border-[#E5E5E5] overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-black bg-[#F2F2F2] uppercase tracking-[0.12em]">
                  <th className="p-3">Order</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Items</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Payment</th>
                  <th className="p-3">Fulfillment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E5]">
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td className="p-3 font-mono-num font-semibold">
                      <Link to={`/orders/${o._id}`} className="underline">{o.orderNumber}</Link>
                    </td>
                    <td className="p-3">
                      <p className="font-semibold">{o.customerName}</p>
                      <p className="text-[#808080]">{o.customerEmail}</p>
                    </td>
                    <td className="p-3 font-mono-num">{o.items.length}</td>
                    <td className="p-3 font-mono-num font-semibold">${o.totalAmount.toFixed(2)}</td>
                    <td className="p-3 uppercase">{o.paymentMethod} · {o.paymentStatus}</td>
                    <td className="p-3">
                      <select
                        value={o.orderStatus}
                        onChange={(e) => handleUpdateOrderStatus(o._id, e.target.value)}
                        className="border border-black px-2.5 py-1.5 text-xs bg-white uppercase cursor-pointer"
                      >
                        {['placed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === 'customers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 border border-[#E5E5E5] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-black bg-[#F2F2F2] uppercase tracking-[0.12em]">
                    <th className="p-3">Customer</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Orders</th>
                    <th className="p-3">Total Spent</th>
                    <th className="p-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {customers.map((c) => (
                    <tr key={c._id}>
                      <td className="p-3">
                        <p className="font-semibold">{c.name}</p>
                        <p className="text-[#808080]">{c.email}</p>
                      </td>
                      <td className="p-3 uppercase">{c.role}</td>
                      <td className="p-3 font-mono-num">{c.orderCount}</td>
                      <td className="p-3 font-mono-num">${Number(c.totalSpent || 0).toFixed(2)}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleInspectCustomer(c)}
                          className="px-3 py-1.5 border border-black text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                        >
                          Orders
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-5 border border-[#E5E5E5] p-6">
              <h2 className="font-display text-2xl font-bold uppercase mb-4">
                {selectedCustomerOrders ? `${selectedCustomerOrders.name} Orders` : 'Customer Orders'}
              </h2>
              {!selectedCustomerOrders ? (
                <p className="text-xs text-[#808080]">Select a customer to view their order history.</p>
              ) : selectedCustomerOrders.orders.length === 0 ? (
                <p className="text-xs text-[#808080]">No orders placed by this customer.</p>
              ) : (
                <div className="space-y-3">
                  {selectedCustomerOrders.orders.map((o) => (
                    <div key={o._id} className="border border-[#E5E5E5] p-3 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-mono-num font-semibold">{o.orderNumber}</p>
                        <p className="text-[#808080] uppercase">{o.orderStatus}</p>
                      </div>
                      <span className="font-mono-num font-semibold">${o.totalAmount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
