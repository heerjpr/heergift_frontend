'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { api } from '@/lib/catalog';
import { admin, adminApi, json } from '@/lib/shopping';
import { ORDER_STATUS_STYLE, paymentLabel } from '@/lib/orders';

const money = (n) => '₹' + ((n || 0) / 100).toFixed(2);
const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const nextTransitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered']
};

export default function OrderManager({ section }) {
  const [data, setData] = useState(null);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const buildQuery = useCallback(
    () =>
      '/admin/' +
      section +
      '?' +
      new URLSearchParams({
        page,
        ...(section === 'orders' && search ? { search } : {}),
        ...(section === 'orders' && status ? { status } : {})
      }),
    [section, page, search, status]
  );

  const load = useCallback(
    async (authenticatedAccount = null) => {
      try {
        const current = authenticatedAccount || (await admin());
        if (!current) {
          setAccount(null);
          setData(null);
          setError('Please sign in to continue');
          return;
        }
        setAccount(current);
        const r = await adminApi(buildQuery());
        setData(r.data);
        setPages(r.pagination?.pages || 1);
        setError('');
      } catch (e) {
        if (e.status === 401) {
          setAccount(null);
          setData(null);
        }
        setError(e.message);
      }
    },
    [buildQuery]
  );

  useEffect(() => {
    let live = true;
    (async () => {
      const current = await admin();
      if (!current) {
        if (live) {
          setAccount(null);
          setData(null);
          setError('Please sign in to continue');
        }
        return;
      }
      try {
        const r = await adminApi(buildQuery());
        if (live) {
          setAccount(current);
          setData(r.data);
          setPages(r.pagination?.pages || 1);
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
  }, [buildQuery]);

  async function action(path, body) {
    setBusy(true);
    setError('');
    try {
      await adminApi(path, json('PATCH', body));
      await load(account);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await api('/auth/admin/logout', { method: 'POST', body: '{}' });
    } finally {
      setAccount(null);
      setData(null);
      setError('Signed out. Please sign in to continue');
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-serif capitalize">{section === 'analytics' ? 'Sales dashboard' : section}</h1>

      {account ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-pink-100 bg-white px-4 py-3 text-sm">
          <span>
            Signed in as <strong>{account.email}</strong> ({account.role})
          </span>
          <button type="button" onClick={logout} className="rounded border border-gray-300 px-3 py-1 text-xs">
            Sign out
          </button>
        </div>
      ) : (
        <form
          className="flex flex-wrap gap-2 rounded-lg border border-pink-100 bg-white p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              const res = await api('/auth/admin/login', json('POST', { email: f.get('email'), password: f.get('password') }));
              await load(res.data);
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

      {error && (
        <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {section === 'analytics' && data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ['Orders', data.orders],
              ['Customers', data.customers],
              ['Collected revenue', money(data.revenue)]
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-pink-100 bg-white p-5">
                <p className="text-sm text-gray-500">{k}</p>
                <strong className="mt-1 block text-2xl">{v}</strong>
              </div>
            ))}
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-pink-100 bg-white p-5">
              <h2 className="font-serif text-xl">Delivered bestsellers</h2>
              <div className="mt-3 space-y-2 text-sm">
                {data.bestsellers?.length ? (
                  data.bestsellers.map((p) => (
                    <p key={p._id} className="flex justify-between">
                      <span>{p.name}</span>
                      <span className="font-medium">{p.quantity} units</span>
                    </p>
                  ))
                ) : (
                  <p className="text-gray-500">No delivered orders yet.</p>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-pink-100 bg-white p-5">
              <h2 className="font-serif text-xl">Order statuses</h2>
              <div className="mt-3 space-y-2 text-sm">
                {data.statuses?.length ? (
                  data.statuses.map((s) => (
                    <p key={s._id} className="flex justify-between capitalize">
                      <span>{s._id}</span>
                      <span className="font-medium">{s.count}</span>
                    </p>
                  ))
                ) : (
                  <p className="text-gray-500">No orders yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : account ? (
        <>
          {section === 'orders' && (
            <div className="flex flex-wrap gap-3">
              <input
                className="rounded border border-gray-300 bg-white px-3 py-2 text-sm"
                placeholder="Search order number"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              <select
                className="rounded border border-gray-300 bg-white px-3 py-2 text-sm capitalize"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="overflow-auto rounded-xl border border-pink-100 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-pink-50">
                <tr>
                  <th className="p-3">{section === 'orders' ? 'Order' : section === 'customers' ? 'Customer' : 'Payment'}</th>
                  {section === 'orders' && <th className="p-3">Customer Info</th>}
                  <th className="p-3">Details</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(data) &&
                  data.map((r) => {
                    if (section === 'orders') {
                      const customerName = r.user?.name || r.shippingAddress?.name || 'Customer';
                      const customerEmail = r.user?.email || '—';
                      const customerPhone = r.user?.phone || r.shippingAddress?.phone || '—';
                      const itemCount = (r.items || []).reduce((sum, x) => sum + (x.item?.quantity || 1), 0);
                      const badgeClass = ORDER_STATUS_STYLE[r.status] || 'bg-gray-50 text-gray-700 border-gray-200';
                      return (
                        <tr key={r._id} className="border-b border-pink-50 align-top">
                          <td className="p-3">
                            <Link href={`/admin/orders/${r._id}`} className="font-medium text-[#30232a] hover:text-[#b85c7a]">
                              {r.orderNumber}
                            </Link>
                            <div className="mt-0.5 text-xs text-gray-500">
                              {r.createdAt ? new Date(r.createdAt).toLocaleString() : '—'}
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="font-medium text-[#30232a]">{customerName}</div>
                            <div className="text-xs text-gray-500">{customerEmail}</div>
                            <div className="text-xs text-gray-500">{customerPhone}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-medium">{money(r.total)}</div>
                            <div className="text-xs text-gray-500">
                              {itemCount} {itemCount === 1 ? 'item' : 'items'} · {paymentLabel(r.paymentMethod)}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${badgeClass}`}>
                              {r.status}
                            </span>
                          </td>
                          <td className="space-y-2 p-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/admin/orders/${r._id}`}
                                className="inline-flex items-center gap-1 rounded border border-[#b85c7a] px-2.5 py-1 text-xs text-[#b85c7a] hover:bg-pink-50"
                              >
                                Details <ArrowUpRight size={13} />
                              </Link>
                              {(nextTransitions[r.status] || []).map((s) => (
                                <button
                                  type="button"
                                  disabled={busy}
                                  key={s}
                                  onClick={() => {
                                    if (confirm(`Change order ${r.orderNumber} to ${s}?`)) {
                                      action(`/admin/orders/${r._id}/status`, { status: s });
                                    }
                                  }}
                                  className="rounded border border-gray-300 px-2.5 py-1 text-xs capitalize hover:bg-gray-50 disabled:opacity-50"
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    if (section === 'customers') {
                      return (
                        <tr key={r._id} className="border-b border-pink-50">
                          <td className="p-3 font-medium">{r.name}</td>
                          <td className="p-3 text-gray-600">
                            <div>{r.email}</div>
                            <div className="text-xs text-gray-500">{r.phone || 'No phone'}</div>
                          </td>
                          <td className="p-3">{r.active ? 'Active' : 'Inactive'}</td>
                          <td className="p-3 text-xs text-gray-500">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={r._id} className="border-b border-pink-50">
                        <td className="p-3 font-medium">{r.order}</td>
                        <td className="p-3">
                          {money(r.amount)} · <span className="uppercase">{r.provider}</span>
                        </td>
                        <td className="p-3 capitalize">{r.status}</td>
                        <td className="p-3">
                          {r.provider === 'cod' && r.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                if (confirm('Confirm cash received?')) action(`/admin/payments/${r._id}/collect`, {});
                              }}
                              className="rounded border border-[#b85c7a] px-2.5 py-1 text-xs text-[#b85c7a] hover:bg-pink-50"
                            >
                              Mark collected
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                {(!Array.isArray(data) || !data.length) && (
                  <tr>
                    <td colSpan={section === 'orders' ? 5 : 4} className="p-8 text-center text-gray-500">
                      No records found.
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
        </>
      ) : null}
    </div>
  );
}
