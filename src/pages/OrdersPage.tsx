import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Order } from '../types';

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { state: { from: '/orders' } });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    api
      .get('/orders')
      .then(({ data }) => setOrders(data.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="bg-white text-black pt-24 pb-20 min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="pb-6 border-b border-[#E5E5E5] flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">Order Tracking</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight mt-1">
              My Orders
            </h1>
          </div>
          <Link to="/shop" className="text-xs uppercase tracking-[0.14em] underline">
            Continue Shopping
          </Link>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs uppercase tracking-[0.16em] text-[#808080]">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-24 text-center border border-[#E5E5E5] mt-8 space-y-4">
            <Package className="w-10 h-10 mx-auto text-[#808080]" strokeWidth={1.3} />
            <h2 className="font-display text-2xl font-bold uppercase">No Orders Yet</h2>
            <p className="text-xs text-[#808080]">Once you place an order, tracking updates appear here.</p>
            <Link
              to="/shop"
              className="inline-block px-6 py-3 bg-black text-white text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Shop Sneakers
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {orders.map((order) => (
              <div key={order._id} className="border border-[#E5E5E5] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F2F2F2]">
                  <div>
                    <p className="font-mono-num text-sm font-semibold">{order.orderNumber}</p>
                    <p className="text-xs text-[#808080]">
                      Placed {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="uppercase tracking-[0.12em] font-semibold">
                      Status: {order.orderStatus}
                    </span>
                    <span className="font-mono-num text-base font-semibold">
                      ${order.totalAmount.toFixed(2)}
                    </span>
                    <Link
                      to={`/orders/${order._id}`}
                      className="px-4 py-2 bg-black text-white text-xs font-semibold uppercase tracking-[0.12em]"
                    >
                      Details
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-12 bg-[#F2F2F2] object-contain p-1"
                      />
                      <div className="text-xs">
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-[#808080]">
                          UK {item.size} · Qty {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
