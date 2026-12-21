"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, MapPin, Package, XCircle } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { customer, customerApi, json } from "@/lib/shopping";
import { money } from "@/lib/products";
import { ORDER_STATUS_STYLE, paymentLabel } from "@/lib/orders";

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [signedIn, setSignedIn] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const account = await customer();
        if (!account) {
          if (live) {
            setSignedIn(false);
            setOrder(null);
            setError("");
          }
          return;
        }
        const r = await customerApi(`/customer/orders/${encodeURIComponent(id)}`);
        if (live) {
          setSignedIn(true);
          setOrder(r.data);
          setError("");
        }
      } catch (e) {
        if (live) {
          setSignedIn(true);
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

  async function cancelOrder() {
    if (!order || !confirm("Cancel this order?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await customerApi(`/customer/orders/${order._id}/cancel`, json("POST", {}));
      setOrder(r.data);
      setNotice(`Order ${r.data.orderNumber} has been cancelled.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const badgeClass = order ? (ORDER_STATUS_STYLE[order.status] || "bg-gray-50 text-gray-700 border-gray-200") : "";
  const canCancel = order && ["pending", "confirmed"].includes(order.status);

  return (
    <>
      <SiteHeader />
      <main className="container min-h-[65vh] py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#806e77]">
            <Link href="/">Home</Link> / <Link href="/orders">My Orders</Link> / {order?.orderNumber || "Order Details"}
          </div>
          <Link href="/orders" className="inline-flex items-center gap-1.5 text-xs tracking-widest text-[#b85c7a] hover:underline">
            <ArrowLeft size={14} /> BACK TO MY ORDERS
          </Link>
        </div>

        {error && <p role="alert" className="mb-6 rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mb-6 rounded bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

        {loading ? (
          <div className="border border-[#f0dfe6] bg-white p-12 text-center text-sm text-[#806e77]">
            Loading order details…
          </div>
        ) : signedIn === false ? (
          <div className="border border-[#f0dfe6] bg-white px-6 py-16 text-center">
            <Package size={36} className="mx-auto text-[#b85c7a]" />
            <h1 className="mt-4 font-serif text-2xl">Sign in to view this order</h1>
            <p className="mt-2 text-sm text-[#806e77]">Please sign in with the account that placed this order.</p>
            <Link href="/account" className="mt-7 inline-block bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white hover:bg-[#984762]">SIGN IN</Link>
          </div>
        ) : !order ? (
          <div className="border border-[#f0dfe6] bg-white px-6 py-16 text-center">
            <h1 className="font-serif text-2xl">Order not found</h1>
            <Link href="/orders" className="mt-6 inline-block bg-[#b85c7a] px-6 py-3 text-xs tracking-widest text-white">BACK TO MY ORDERS</Link>
          </div>
        ) : (
          <article className="border border-[#f0dfe6] bg-white">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f0dfe6] bg-[#fff9fb] px-6 py-5">
              <div>
                <div className="eyebrow">ORDER DETAILS</div>
                <h1 className="mt-1 font-serif text-3xl text-[#30232a]">{order.orderNumber}</h1>
                <p className="mt-1 text-xs text-[#806e77]">
                  Placed on {order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"} · {paymentLabel(order.paymentMethod)}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${badgeClass}`}>
                  {order.status}
                </span>
                <span className="font-serif text-2xl text-[#30232a]">{money((order.total || 0) / 100)}</span>
              </div>
            </header>

            <div className="divide-y divide-[#f0dfe6] px-6">
              {(order.items || []).map((x, idx) => (
                <div key={idx} className="flex flex-wrap items-start justify-between gap-4 py-5 text-sm">
                  <div>
                    <p className="font-medium text-[#30232a]">{x.name}</p>
                    <p className="mt-1 text-xs text-[#806e77]">
                      Qty: {x.item?.quantity || 1} × {money((x.unitPrice || 0) / 100)} · SKU: {x.sku}
                    </p>
                    {x.item?.customization?.occasion && (
                      <p className="mt-1 text-xs text-[#806e77]">Occasion: {x.item.customization.occasion}</p>
                    )}
                    {x.item?.customization?.selections?.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-xs text-[#57464f]">
                        {x.item.customization.selections.map((s, sIdx) => (
                          <li key={sIdx}>• {s.quantity}× {s.name || "Gift item"}</li>
                        ))}
                      </ul>
                    )}
                    {(x.item?.customization?.recipientName || x.item?.customization?.message) && (
                      <p className="mt-1 text-xs text-[#806e77]">
                        Personalization: {[x.item.customization.recipientName, x.item.customization.message].filter(Boolean).join(" — ")}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-[#30232a]">
                    {money(((x.unitPrice || 0) * (x.item?.quantity || 1)) / 100)}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid gap-6 border-t border-[#f0dfe6] bg-[#fff9fb]/60 px-6 py-6 md:grid-cols-[1fr_300px]">
              <div className="grid gap-6 sm:grid-cols-2">
                {order.shippingAddress && (
                  <div className="text-xs leading-5 text-[#806e77]">
                    <p className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#493841]">
                      <MapPin size={13} /> Shipping Address
                    </p>
                    <p className="mt-2 font-medium text-[#30232a]">{order.shippingAddress.name}</p>
                    <p>{order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}</p>
                    <p>{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.postalCode}</p>
                    <p>Mobile: {order.shippingAddress.phone}</p>
                  </div>
                )}

                {order.statusHistory?.length > 0 && (
                  <div className="text-xs leading-5 text-[#806e77]">
                    <p className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#493841]">
                      <Clock size={13} /> Order Timeline
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {order.statusHistory.map((s, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-2">
                          <span className="capitalize text-[#30232a]">{s.status}</span>
                          <span>{s.at ? new Date(s.at).toLocaleString() : ""}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-[#f0dfe6] pt-4 text-sm md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <div className="flex justify-between text-xs text-[#806e77]">
                  <span>Subtotal</span>
                  <span>{money((order.subtotal || 0) / 100)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-xs text-emerald-700">
                    <span>Coupon discount</span>
                    <span>-{money(order.discount / 100)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-[#806e77]">
                  <span>Shipping</span>
                  <span>{order.shippingFee ? money(order.shippingFee / 100) : "Free"}</span>
                </div>
                {order.tax > 0 && (
                  <div className="flex justify-between text-xs text-[#806e77]">
                    <span>Tax</span>
                    <span>{money(order.tax / 100)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#f0dfe6] pt-2 font-semibold text-[#30232a]">
                  <span>Total</span>
                  <span>{money((order.total || 0) / 100)}</span>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={cancelOrder}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 border border-red-200 bg-white px-4 py-2.5 text-xs tracking-wider text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <XCircle size={14} />
                    {busy ? "CANCELLING…" : "CANCEL ORDER"}
                  </button>
                )}
              </div>
            </div>
          </article>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
