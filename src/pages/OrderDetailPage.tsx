import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { api } from '../services/api';
import type { Order } from '../types';

const STEPS = ['placed', 'processing', 'shipped', 'delivered'] as const;

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isConfirmed = searchParams.get('confirmed') === '1';

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.order))
      .catch(() => setError('Order not found or access denied'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="bg-white text-black pt-32 pb-20 text-center text-xs uppercase tracking-[0.16em]">
        Loading Order...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="bg-white text-black pt-32 pb-20 text-center space-y-4">
        <p className="text-sm font-semibold">{error || 'Order not found'}</p>
        <Link to="/orders" className="inline-block px-6 py-3 bg-black text-white text-xs uppercase tracking-[0.14em]">
          Back to Orders
        </Link>
      </div>
    );
  }

  const currentStepIdx = STEPS.indexOf(order.orderStatus as any);

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-8 space-y-8">
        {isConfirmed && (
          <div className="border border-black bg-[#F2F2F2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 bg-black text-white flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold uppercase">
                  Order {order.orderNumber} Confirmed
                </h2>
                <p className="text-xs text-[#222222] mt-0.5">
                  Thank you, {order.customerName}. Your order has been persisted and queued for dispatch.
                </p>
              </div>
            </div>
            <Link
              to="/shop"
              className="px-5 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] self-start"
            >
              Continue Shopping
            </Link>
          </div>
        )}

        <div className="pb-6 border-b border-[#E5E5E5] flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">Order Receipt & Tracking</p>
            <h1 className="font-display text-4xl font-bold uppercase mt-1 font-mono-num">
              {order.orderNumber}
            </h1>
          </div>
          <Link to="/orders" className="text-xs uppercase tracking-[0.14em] underline">
            All My Orders
          </Link>
        </div>

        {/* Visual Order Status Tracking */}
        {order.orderStatus === 'cancelled' ? (
          <div className="border border-black p-5 text-xs uppercase tracking-[0.14em] font-semibold">
            Order Status: Cancelled
          </div>
        ) : (
          <div className="border border-[#E5E5E5] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] mb-5">Fulfillment Progress</p>
            <div className="grid grid-cols-4 gap-3">
              {STEPS.map((step, idx) => {
                const active = idx <= currentStepIdx;
                return (
                  <div key={step} className="space-y-2">
                    <div className={`h-1.5 ${active ? 'bg-black' : 'bg-[#E5E5E5]'}`} />
                    <p
                      className={`text-[11px] uppercase tracking-[0.14em] ${
                        active ? 'text-black font-semibold' : 'text-[#808080]'
                      }`}
                    >
                      0{idx + 1}. {step}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Items & Totals */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 border border-[#E5E5E5] p-6 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em]">Items Ordered</h2>
            <div className="divide-y divide-[#E5E5E5]">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-4 flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 bg-[#F2F2F2] object-contain p-1.5 shrink-0"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-[#808080]">
                      {item.productCode} · UK {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="font-mono-num text-sm font-semibold">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="border border-[#E5E5E5] p-6 space-y-2 text-xs">
              <h2 className="font-semibold uppercase tracking-[0.16em] mb-3">Shipping Destination</h2>
              <p className="font-semibold text-sm">{order.shippingAddress.fullName}</p>
              <p>
                {order.shippingAddress.houseNumber} {order.shippingAddress.street}
              </p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
              </p>
              <p>{order.shippingAddress.country}</p>
              <p className="text-[#808080] pt-1">
                {order.shippingAddress.phone} · {order.shippingAddress.email}
              </p>
            </div>

            <div className="border border-black p-6 space-y-2.5 text-xs">
              <h2 className="font-semibold uppercase tracking-[0.16em] mb-3">Payment Summary</h2>
              <div className="flex justify-between">
                <span className="text-[#808080]">Method</span>
                <span className="uppercase font-medium">
                  {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card (Stripe)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#808080]">Payment Status</span>
                <span className="uppercase font-medium">
                  {order.paymentStatus === 'demo_paid' ? 'Verified (Demo Mode)' : order.paymentStatus}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E5E5]">
                <span className="text-[#808080]">Subtotal</span>
                <span className="font-mono-num">${order.subtotal.toFixed(2)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#808080]">Discounts</span>
                  <span className="font-mono-num">-${order.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#808080]">Shipping</span>
                <span className="font-mono-num">
                  {order.shippingCost === 0 ? 'Complimentary' : `$${order.shippingCost.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-black text-base font-semibold">
                <span>Total Paid</span>
                <span className="font-mono-num">${order.totalAmount.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
