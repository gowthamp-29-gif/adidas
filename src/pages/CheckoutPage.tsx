import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, CreditCard, Lock, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../services/api';
import type { Address, CartItem } from '../types';

export default function CheckoutPage() {
  const { user, loading: authLoading } = useAuth();
  const { items: cartItems, clearCartAfterOrder } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const buyNowItem = (location.state as any)?.buyNowItem as CartItem | undefined;
  const checkoutItems = useMemo(
    () => (buyNowItem ? [buyNowItem] : cartItems),
    [buyNowItem, cartItems]
  );

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [addrForm, setAddrForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    houseNumber: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  });
  const [saveNewAddress, setSaveNewAddress] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'cod'>('stripe');
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [demoAuthorized, setDemoAuthorized] = useState(false);

  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  // Load payment config and saved addresses
  useEffect(() => {
    api
      .get('/orders/payment-config')
      .then(({ data }) => setStripeConfigured(Boolean(data.stripeConfigured)))
      .catch(() => setStripeConfigured(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    setAddrForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name,
      email: prev.email || user.email,
      phone: prev.phone || user.phone || '',
    }));
    api
      .get('/addresses')
      .then(({ data }) => {
        const list: Address[] = data.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def._id);
        }
      })
      .catch(() => {});
  }, [user]);

  // Handle Stripe redirect return if ?stripe_session_id= is present
  useEffect(() => {
    const sid = searchParams.get('stripe_session_id');
    const savedDraft = sessionStorage.getItem('stride_pending_checkout');
    if (sid && user && savedDraft) {
      const parsed = JSON.parse(savedDraft);
      setPlacing(true);
      api
        .post('/orders', {
          items: parsed.items,
          shippingAddress: parsed.shippingAddress,
          paymentMethod: 'stripe',
          stripeSessionId: sid,
          buyNow: parsed.buyNow,
        })
        .then(({ data }) => {
          sessionStorage.removeItem('stride_pending_checkout');
          if (!parsed.buyNow) clearCartAfterOrder();
          navigate(`/orders/${data.order._id}?confirmed=1`, { replace: true });
        })
        .catch((err) => {
          setError(err?.response?.data?.error || 'Could not finalize Stripe order.');
          setPlacing(false);
        });
    }
  }, [searchParams, user, clearCartAfterOrder, navigate]);

  const totals = useMemo(() => {
    let originalSum = 0;
    let subtotal = 0;
    for (const it of checkoutItems) {
      const unit = it.product.discountPrice ?? it.product.price;
      originalSum += it.product.price * it.quantity;
      subtotal += unit * it.quantity;
    }
    const discount = Math.max(0, originalSum - subtotal);
    const shipping = subtotal === 0 || subtotal >= 200 ? 0 : 15;
    return { subtotal, discount, shipping, total: subtotal + shipping };
  }, [checkoutItems]);

  if (!authLoading && !user) {
    return (
      <div className="bg-white text-black pt-32 pb-20 max-w-lg mx-auto px-4 text-center space-y-5">
        <Lock className="w-10 h-10 mx-auto" strokeWidth={1.3} />
        <h1 className="font-display text-4xl font-bold uppercase">Sign In to Checkout</h1>
        <p className="text-xs text-[#808080]">
          Your shopping bag is preserved and will automatically merge once you sign in.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            to="/login"
            state={{ from: '/checkout' }}
            className="px-6 py-3 bg-black text-white text-xs font-semibold uppercase tracking-[0.16em]"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            state={{ from: '/checkout' }}
            className="px-6 py-3 border border-black text-xs font-semibold uppercase tracking-[0.16em]"
          >
            Register
          </Link>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0 && !placing) {
    return (
      <div className="bg-white text-black pt-32 pb-20 max-w-lg mx-auto px-4 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold uppercase">No Items in Checkout</h1>
        <Link to="/shop" className="inline-block px-6 py-3 bg-black text-white text-xs font-semibold uppercase tracking-[0.16em]">
          Explore Catalog
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let shippingAddress = addrForm;
    if (selectedAddressId !== 'new') {
      const chosen = addresses.find((a) => a._id === selectedAddressId);
      if (!chosen) {
        setError('Select a valid delivery address.');
        return;
      }
      shippingAddress = {
        fullName: chosen.fullName,
        phone: chosen.phone,
        email: chosen.email,
        houseNumber: chosen.houseNumber,
        street: chosen.street,
        city: chosen.city,
        state: chosen.state,
        postalCode: chosen.postalCode,
        country: chosen.country,
      };
    } else {
      const missing = Object.values(shippingAddress).some((v) => !v.trim());
      if (missing) {
        setError('Please complete all required shipping address fields.');
        return;
      }
    }

    if (paymentMethod === 'stripe' && !stripeConfigured && !demoAuthorized) {
      setError('Confirm Demo Mode payment authorization checkbox before placing the order.');
      return;
    }

    setPlacing(true);
    try {
      if (selectedAddressId === 'new' && saveNewAddress) {
        await api.post('/addresses', { ...shippingAddress, isDefault: addresses.length === 0 }).catch(() => {});
      }

      const payloadItems = checkoutItems.map((it) => ({
        productId: it.productId,
        size: it.size,
        color: it.color,
        quantity: it.quantity,
      }));

      if (paymentMethod === 'stripe' && stripeConfigured) {
        const { data: sessionRes } = await api.post('/orders/checkout-session', { items: payloadItems });
        if (sessionRes.mode === 'stripe' && sessionRes.url) {
          sessionStorage.setItem(
            'stride_pending_checkout',
            JSON.stringify({ items: payloadItems, shippingAddress, buyNow: Boolean(buyNowItem) })
          );
          window.location.href = sessionRes.url;
          return;
        }
      }

      const { data } = await api.post('/orders', {
        items: payloadItems,
        shippingAddress,
        paymentMethod,
        demoConfirmed: paymentMethod === 'stripe' ? demoAuthorized : undefined,
        buyNow: Boolean(buyNowItem),
      });

      if (!buyNowItem) clearCartAfterOrder();
      navigate(`/orders/${data.order._id}?confirmed=1`, { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not complete order.');
      setPlacing(false);
    }
  };

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="pb-6 border-b border-[#E5E5E5]">
          <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">Secure Order Placement</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-1">
            Checkout
          </h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Shipping Address & Payment Method */}
          <div className="lg:col-span-7 space-y-8">
            {/* Step 1: Delivery Address */}
            <section className="border border-[#E5E5E5] p-6 space-y-5">
              <h2 className="font-display text-2xl font-bold uppercase">1. Delivery Address</h2>

              {addresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr._id)}
                      className={`p-4 border text-left transition-colors cursor-pointer ${
                        selectedAddressId === addr._id
                          ? 'border-black bg-[#F2F2F2]'
                          : 'border-[#E5E5E5] hover:border-black'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">{addr.fullName}</span>
                        {selectedAddressId === addr._id && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <p className="text-xs text-[#222222] mt-1.5">
                        {addr.houseNumber} {addr.street}, {addr.city}
                      </p>
                      <p className="text-[11px] text-[#808080] mt-0.5">
                        {addr.state} {addr.postalCode}, {addr.country}
                      </p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedAddressId('new')}
                    className={`p-4 border text-left text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer ${
                      selectedAddressId === 'new'
                        ? 'border-black bg-[#F2F2F2]'
                        : 'border-[#E5E5E5] hover:border-black'
                    }`}
                  >
                    + Use a New Delivery Address
                  </button>
                </div>
              )}

              {selectedAddressId === 'new' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {[
                    ['fullName', 'Full Name'],
                    ['phone', 'Phone Number'],
                    ['email', 'Email Address'],
                    ['houseNumber', 'House / Apt Number'],
                    ['street', 'Street'],
                    ['city', 'City'],
                    ['state', 'State / Region'],
                    ['postalCode', 'Postal Code'],
                    ['country', 'Country'],
                  ].map(([key, label]) => (
                    <div key={key} className={key === 'street' ? 'sm:col-span-2' : ''}>
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">
                        {label}
                      </label>
                      <input
                        type={key === 'email' ? 'email' : 'text'}
                        required
                        value={(addrForm as any)[key]}
                        onChange={(e) => setAddrForm((prev) => ({ ...prev, [key]: e.target.value }))}
                        className="w-full px-3 py-2.5 text-xs border border-[#E5E5E5] focus:border-black outline-none"
                      />
                    </div>
                  ))}
                  <label className="sm:col-span-2 flex items-center gap-2 text-xs cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={saveNewAddress}
                      onChange={(e) => setSaveNewAddress(e.target.checked)}
                    />
                    Save this address to my account book
                  </label>
                </div>
              )}
            </section>

            {/* Step 2: Payment Method */}
            <section className="border border-[#E5E5E5] p-6 space-y-5">
              <h2 className="font-display text-2xl font-bold uppercase">2. Payment Method</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('stripe')}
                  className={`p-4 border text-left cursor-pointer ${
                    paymentMethod === 'stripe' ? 'border-black bg-[#F2F2F2]' : 'border-[#E5E5E5]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] flex items-center gap-2">
                      <CreditCard className="w-4 h-4" /> Card Payment (Stripe)
                    </span>
                    {paymentMethod === 'stripe' && <Check className="w-4 h-4" />}
                  </div>
                  <p className="text-[11px] text-[#808080] mt-1.5">
                    {stripeConfigured ? 'Stripe Test Mode Active' : 'Demo Mode (No Stripe key configured)'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 border text-left cursor-pointer ${
                    paymentMethod === 'cod' ? 'border-black bg-[#F2F2F2]' : 'border-[#E5E5E5]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] flex items-center gap-2">
                      <Truck className="w-4 h-4" /> Cash on Delivery
                    </span>
                    {paymentMethod === 'cod' && <Check className="w-4 h-4" />}
                  </div>
                  <p className="text-[11px] text-[#808080] mt-1.5">
                    Pay in cash when your courier arrives
                  </p>
                </button>
              </div>

              {paymentMethod === 'stripe' && !stripeConfigured && (
                <div className="border border-black bg-[#F2F2F2] p-4 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em]">
                    Payment Demo Mode Notice
                  </p>
                  <p className="text-xs text-[#222222] leading-relaxed">
                    STRIPE_SECRET_KEY is not configured in server environment variables, so card payment is operating in transparent Demo Verification Mode rather than processing a live Stripe charge.
                  </p>
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={demoAuthorized}
                      onChange={(e) => setDemoAuthorized(e.target.checked)}
                    />
                    I understand this order will be recorded under Demo Payment Mode
                  </label>
                </div>
              )}
            </section>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5 border border-black p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-bold uppercase">Order Summary</h2>

            <div className="divide-y divide-[#E5E5E5] max-h-80 overflow-y-auto pr-1">
              {checkoutItems.map((item) => {
                const unit = item.product.discountPrice ?? item.product.price;
                return (
                  <div key={`${item.productId}-${item.size}`} className="py-3 flex gap-3 items-center">
                    <img
                      src={item.product.images[0]}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-14 bg-[#F2F2F2] object-contain p-1 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{item.product.name}</p>
                      <p className="text-[11px] text-[#808080]">
                        UK {item.size} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="text-xs font-mono-num font-semibold">
                      ${(unit * item.quantity).toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-3 border-t border-[#E5E5E5] text-xs">
              <div className="flex justify-between">
                <span className="text-[#808080]">Subtotal</span>
                <span className="font-mono-num">${totals.subtotal.toFixed(2)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#808080]">Discounts</span>
                  <span className="font-mono-num">-${totals.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#808080]">Shipping</span>
                <span className="font-mono-num">
                  {totals.shipping === 0 ? 'Complimentary' : `$${totals.shipping.toFixed(2)}`}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-black flex justify-between text-lg font-semibold">
              <span>Final Amount</span>
              <span className="font-mono-num">${totals.total.toFixed(2)}</span>
            </div>

            {error && <p className="text-xs border border-black bg-[#F2F2F2] p-3 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={placing}
              className="w-full py-4 bg-black text-white text-xs font-semibold tracking-[0.18em] uppercase hover:bg-[#222222] disabled:bg-[#808080] cursor-pointer"
            >
              {placing
                ? 'Processing Order...'
                : paymentMethod === 'stripe' && stripeConfigured
                ? 'Continue to Stripe Test Checkout'
                : 'Confirm & Place Order'}
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
