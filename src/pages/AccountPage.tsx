import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Package, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Address, Order } from '../types';

const EMPTY_ADDRESS = {
  fullName: '',
  phone: '',
  email: '',
  houseNumber: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
  isDefault: false,
};

export default function AccountPage() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'profile' | 'addresses' | 'orders'>('profile');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileMsg, setProfileMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDRESS);
  const [addrOpen, setAddrOpen] = useState(false);
  const [addrMsg, setAddrMsg] = useState('');

  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { state: { from: '/account' } });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone || '');
    api.get('/addresses').then(({ data }) => setAddresses(data.addresses || [])).catch(() => {});
    api.get('/orders').then(({ data }) => setOrders(data.orders || [])).catch(() => {});
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="bg-white text-black pt-32 pb-20 text-center text-xs uppercase tracking-[0.18em]">
        Loading Account...
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await api.put('/auth/profile', { name, phone });
      await refreshUser();
      setProfileMsg('Profile updated successfully.');
    } catch (err: any) {
      setProfileMsg(err?.response?.data?.error || 'Could not update profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Password updated successfully.');
    } catch (err: any) {
      setPwMsg(err?.response?.data?.error || 'Could not update password.');
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrMsg('');
    try {
      if (editingAddrId) {
        await api.put(`/addresses/${editingAddrId}`, addrForm);
      } else {
        await api.post('/addresses', addrForm);
      }
      const { data } = await api.get('/addresses');
      setAddresses(data.addresses || []);
      setAddrForm(EMPTY_ADDRESS);
      setEditingAddrId(null);
      setAddrOpen(false);
    } catch (err: any) {
      setAddrMsg(err?.response?.data?.error || 'Could not save address.');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await api.delete(`/addresses/${id}`);
    setAddresses((prev) => prev.filter((a) => a._id !== id));
  };

  const handleSetDefault = async (id: string) => {
    await api.put(`/addresses/${id}`, { isDefault: true });
    const { data } = await api.get('/addresses');
    setAddresses(data.addresses || []);
  };

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        {/* Header */}
        <div className="pb-6 border-b border-[#E5E5E5] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">
              {user.role === 'admin' ? 'Administrator Account' : 'Client Account'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-1">
              {user.name}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="px-4 py-2.5 border border-black text-xs font-semibold uppercase tracking-[0.14em] hover:bg-black hover:text-white"
              >
                Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="px-4 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E5E5E5] pb-4">
          {[
            { id: 'profile', label: 'Profile & Security', icon: UserIcon },
            { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
            { id: 'orders', label: `Order History (${orders.length})`, icon: Package },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as any)}
                className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] flex items-center gap-2 border cursor-pointer ${
                  tab === item.id
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-black border-[#E5E5E5] hover:border-black'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Profile & Security */}
        {tab === 'profile' && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <form onSubmit={handleSaveProfile} className="border border-[#E5E5E5] p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold uppercase">Personal Details</h2>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] bg-[#F2F2F2] text-[#808080]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
                />
              </div>
              {profileMsg && <p className="text-xs font-medium">{profileMsg}</p>}
              <button
                type="submit"
                className="px-6 py-3 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                Save Changes
              </button>
            </form>

            <form onSubmit={handleChangePassword} className="border border-[#E5E5E5] p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold uppercase">Change Password</h2>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">
                  New Password (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
                />
              </div>
              {pwMsg && <p className="text-xs font-medium">{pwMsg}</p>}
              <button
                type="submit"
                className="px-6 py-3 border border-black text-black text-xs font-semibold uppercase tracking-[0.14em] hover:bg-black hover:text-white cursor-pointer"
              >
                Update Password
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Saved Addresses */}
        {tab === 'addresses' && (
          <div className="mt-8 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="font-display text-2xl font-bold uppercase">Delivery Addresses</h2>
              <button
                type="button"
                onClick={() => {
                  setEditingAddrId(null);
                  setAddrForm({ ...EMPTY_ADDRESS, fullName: user.name, email: user.email, phone: user.phone || '' });
                  setAddrOpen((v) => !v);
                }}
                className="px-4 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {addrOpen ? 'Cancel' : 'Add Address'}
              </button>
            </div>

            {addrOpen && (
              <form onSubmit={handleSaveAddress} className="border border-black p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  ['fullName', 'Full Name'],
                  ['phone', 'Phone Number'],
                  ['email', 'Email'],
                  ['houseNumber', 'House / Apt Number'],
                  ['street', 'Street Address'],
                  ['city', 'City'],
                  ['state', 'State / Province'],
                  ['postalCode', 'Postal Code'],
                  ['country', 'Country'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">
                      {label}
                    </label>
                    <input
                      type={key === 'email' ? 'email' : 'text'}
                      required
                      value={(addrForm as any)[key]}
                      onChange={(e) => setAddrForm((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="w-full px-3 py-2 text-xs border border-[#E5E5E5] focus:border-black outline-none"
                    />
                  </div>
                ))}
                <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addrForm.isDefault}
                      onChange={(e) => setAddrForm((p) => ({ ...p, isDefault: e.target.checked }))}
                    />
                    Set as default shipping address
                  </label>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                  >
                    {editingAddrId ? 'Update Address' : 'Save Address'}
                  </button>
                </div>
                {addrMsg && <p className="text-xs sm:col-span-3">{addrMsg}</p>}
              </form>
            )}

            {addresses.length === 0 ? (
              <div className="border border-[#E5E5E5] p-10 text-center text-xs text-[#808080]">
                No saved addresses yet. Add a delivery address for faster checkout.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {addresses.map((addr) => (
                  <div
                    key={addr._id}
                    className={`border p-5 flex flex-col justify-between gap-4 ${
                      addr.isDefault ? 'border-black' : 'border-[#E5E5E5]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{addr.fullName}</span>
                        {addr.isDefault && (
                          <span className="text-[10px] uppercase tracking-[0.14em] font-semibold">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#222222] mt-2">
                        {addr.houseNumber} {addr.street}, {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="text-xs text-[#808080] mt-1">
                        {addr.country} · {addr.phone} · {addr.email}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 pt-3 border-t border-[#F2F2F2] text-xs">
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefault(addr._id)}
                          className="underline cursor-pointer"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddrId(addr._id);
                          setAddrForm({ ...addr });
                          setAddrOpen(true);
                        }}
                        className="underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr._id)}
                        className="text-[#808080] hover:text-black flex items-center gap-1 ml-auto cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Order History */}
        {tab === 'orders' && (
          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase">Order History</h2>
              <Link to="/orders" className="text-xs uppercase tracking-[0.14em] underline">
                Open Full Orders View
              </Link>
            </div>
            {orders.length === 0 ? (
              <div className="border border-[#E5E5E5] p-10 text-center text-xs text-[#808080]">
                You have not placed any orders yet.
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order._id}
                  className="border border-[#E5E5E5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono-num text-sm font-semibold">{order.orderNumber}</p>
                    <p className="text-xs text-[#808080] mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString()} · {order.items.length} item(s) ·{' '}
                      <span className="uppercase text-black font-medium">{order.orderStatus}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono-num text-sm font-semibold">
                      ${order.totalAmount.toFixed(2)}
                    </span>
                    <Link
                      to={`/orders/${order._id}`}
                      className="px-4 py-2 border border-black text-xs font-semibold uppercase tracking-[0.12em] hover:bg-black hover:text-white"
                    >
                      Track Order
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
