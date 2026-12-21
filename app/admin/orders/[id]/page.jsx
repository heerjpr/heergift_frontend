'use client';
import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, MapPin, Printer, User } from 'lucide-react';
import { api } from '@/lib/catalog';
import { admin, adminApi, json } from '@/lib/shopping';
import { imageUrl } from '@/lib/products';
import { ORDER_STATUS_STYLE, paymentLabel } from '@/lib/orders';

const money = (n) => '₹' + ((n || 0) / 100).toFixed(2);
const ALL_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const [account, setAccount] = useState(null);
  const [order, setOrder] = useState(null);
  const [targetStatus, setTargetStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadOrder = useCallback(
    async (authenticatedAccount = null) => {
      try {
        const current = authenticatedAccount || (await admin());
        if (!current) {
          setAccount(null);
          setOrder(null);
          setError('Please sign in to continue');
          return;
        }
        setAccount(current);
        const r = await adminApi(`/admin/orders/${encodeURIComponent(id)}`);
        setOrder(r.data);
        setTargetStatus(TRANSITIONS[r.data.status]?.[0] || r.data.status);
        setError('');
      } catch (e) {
        if (e.status === 401) {
          setAccount(null);
          setOrder(null);
        }
        setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const current = await admin();
        if (!current) {
          if (live) {
            setAccount(null);
            setOrder(null);
            setError('Please sign in to continue');
          }
          return;
        }
        const r = await adminApi(`/admin/orders/${encodeURIComponent(id)}`);
        if (live) {
          setAccount(current);
          setOrder(r.data);
          setTargetStatus(TRANSITIONS[r.data.status]?.[0] || r.data.status);
          setError('');
        }
      } catch (e) {
        if (live) {
          if (e.status === 401) setAccount(null);
          setError(e.message);
        }
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [id]);

  async function updateStatus(e) {
    e.preventDefault();
    if (!order || !targetStatus || targetStatus === order.status) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const r = await adminApi(`/admin/orders/${order._id}/status`, json('PATCH', { status: targetStatus }));
      setOrder(r.data);
      setTargetStatus(TRANSITIONS[r.data.status]?.[0] || r.data.status);
      setNotice(`Order status updated to "${r.data.status}".`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const allowedNext = order ? TRANSITIONS[order.status] || [] : [];
  const badgeClass = order ? ORDER_STATUS_STYLE[order.status] || 'bg-gray-50 text-gray-700 border-gray-200' : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm text-[#b85c7a] hover:underline">
            <ArrowLeft size={15} /> Back to orders
          </Link>
          <h1 className="mt-2 font-serif text-3xl">{order?.orderNumber || 'Order Details'}</h1>
        </div>
        {order && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            <Printer size={15} /> Print order summary
          </button>
        )}
      </div>

      {!account && !loading && (
        <form
          className="flex flex-wrap gap-2 rounded-lg border border-pink-100 bg-white p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              const res = await api('/auth/admin/login', json('POST', { email: f.get('email'), password: f.get('password') }));
              await loadOrder(res.data);
            } catch (err) {
              setError(err.message);
            }
          }}
        >
          <input name="email" type="email" required placeholder="Admin email" className="rounded border p-2 text-sm" />
          <input name="password" type="password" required placeholder="Password" className="rounded border p-2 text-sm" />
          <button className="rounded bg-[#b85c7a] px-4 py-2 text-sm text-white">Sign in</button>
        </form>
      )}

      {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      {loading ? (
        <div className="rounded-xl border border-pink-100 bg-white p-10 text-center text-sm text-gray-500">Loading order details…</div>
      ) : order ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <section className="rounded-xl border border-pink-100 bg-white p-5 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-[#30232a]">
                  <User size={16} className="text-[#b85c7a]" /> Customer Details
                </div>
                {order.isGuest && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-medium text-amber-800">
                    Guest
                  </span>
                )}
              </div>
              <p className="font-medium">{order.user?.name || order.shippingAddress?.name || 'Customer'}</p>
              <p className="text-gray-600">{order.user?.email || order.guestEmail || 'No email on file'}</p>
              <p className="text-gray-600">{order.user?.phone || order.guestPhone || order.shippingAddress?.phone || 'No phone'}</p>
            </section>

            <section className="rounded-xl border border-pink-100 bg-white p-5 space-y-2 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#30232a]">
                <MapPin size={16} className="text-[#b85c7a]" /> Shipping Address
              </div>
              <p className="font-medium">{order.shippingAddress?.name}</p>
              <p className="text-gray-600">
                {order.shippingAddress?.line1}
                {order.shippingAddress?.line2 ? `, ${order.shippingAddress.line2}` : ''}
              </p>
              <p className="text-gray-600">
                {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.postalCode}
              </p>
              <p className="text-gray-600">Mobile: {order.shippingAddress?.phone}</p>
            </section>

            <section className="rounded-xl border border-pink-100 bg-white p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#30232a]">Order Status</span>
                <span className={`rounded-full border px-3 py-0.5 text-xs font-medium capitalize ${badgeClass}`}>
                  {order.status}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Placed: {order.createdAt ? new Date(order.createdAt).toLocaleString() : '—'} · {paymentLabel(order.paymentMethod)}
              </p>
              <form onSubmit={updateStatus} className="space-y-2 pt-1">
                <label className="block text-xs text-gray-600">
                  Update status
                  <select
                    value={targetStatus}
                    disabled={!allowedNext.length || busy}
                    onChange={(e) => setTargetStatus(e.target.value)}
                    className="mt-1 w-full rounded border border-gray-300 bg-white p-2 text-sm capitalize disabled:bg-gray-100"
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s} disabled={s !== order.status && !allowedNext.includes(s)}>
                        {s}
                        {s === order.status ? ' (current)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  disabled={!allowedNext.length || !targetStatus || targetStatus === order.status || busy}
                  className="w-full rounded bg-[#b85c7a] px-4 py-2 text-xs tracking-wider text-white hover:bg-[#984762] disabled:opacity-50"
                >
                  {busy ? 'Updating…' : allowedNext.length ? 'UPDATE STATUS' : 'NO FURTHER TRANSITIONS'}
                </button>
              </form>
            </section>
          </div>

          <section className="overflow-auto rounded-xl border border-pink-100 bg-white">
            <div className="border-b border-pink-100 px-5 py-4">
              <h2 className="font-serif text-xl">Products in this order</h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-pink-50">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Unit Price</th>
                  <th className="p-3">Qty</th>
                  <th className="p-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((x, idx) => {
                  const prod = x.item?.product && typeof x.item.product === 'object' ? x.item.product : null;
                  const imgUrl = prod?.images?.[0]?.url;
                  const qty = x.item?.quantity || 1;
                  return (
                    <tr key={idx} className="border-b border-pink-50">
                      <td className="flex items-center gap-3 p-3">
                        {imgUrl && (
                          <Image src={imageUrl(imgUrl, 200)} alt={x.name} width={48} height={48} className="size-12 rounded bg-pink-50 object-cover" />
                        )}
                        <div>
                          {prod?.slug ? (
                            <Link href={`/product/${prod.slug}`} className="font-medium text-[#30232a] hover:text-[#b85c7a]">
                              {x.name}
                            </Link>
                          ) : (
                            <span className="font-medium">{x.name}</span>
                          )}
                          {x.item?.customization?.occasion && (
                            <div className="mt-0.5 text-xs text-gray-500">Occasion: {x.item.customization.occasion}</div>
                          )}
                          {x.item?.customization?.selections?.length > 0 && (
                            <ul className="mt-0.5 space-y-0.5 text-xs text-gray-600">
                              {x.item.customization.selections.map((s, sIdx) => (
                                <li key={sIdx}>• {s.quantity}× {s.name || 'Gift item'}</li>
                              ))}
                            </ul>
                          )}
                          {(x.item?.customization?.recipientName || x.item?.customization?.message) && (
                            <div className="mt-0.5 text-xs text-gray-500">
                              Note: {[x.item.customization.recipientName, x.item.customization.message].filter(Boolean).join(' — ')}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-gray-600">{x.sku}</td>
                      <td className="p-3">{money(x.unitPrice)}</td>
                      <td className="p-3">{qty}</td>
                      <td className="p-3 text-right font-medium">{money(x.unitPrice * qty)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="grid gap-6 border-t border-pink-100 bg-[#fff9fb] p-5 md:grid-cols-2">
              <div className="text-xs text-gray-600">
                <p className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#30232a]">
                  <Clock size={13} /> Status History
                </p>
                <ul className="mt-2 space-y-1.5">
                  {(order.statusHistory || []).map((s, idx) => (
                    <li key={idx} className="flex justify-between gap-4">
                      <span className="capitalize text-[#30232a]">{s.status}</span>
                      <span>{s.at ? new Date(s.at).toLocaleString() : '—'}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5 text-sm md:ml-auto md:w-72">
                <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount{order.coupon?.code ? ` (${order.coupon.code})` : ''}</span>
                    <span>-{money(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600"><span>Shipping</span><span>{order.shippingFee ? money(order.shippingFee) : 'Free'}</span></div>
                {order.tax > 0 && <div className="flex justify-between text-gray-600"><span>Tax</span><span>{money(order.tax)}</span></div>}
                <div className="flex justify-between border-t border-pink-100 pt-2 text-base font-semibold">
                  <span>Total</span>
                  <span>{money(order.total)}</span>
                </div>
              </div>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
