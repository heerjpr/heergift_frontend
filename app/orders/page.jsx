"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Package, ShoppingBag } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { customer, customerApi } from "@/lib/shopping";
import { money } from "@/lib/products";
import { ORDER_STATUS_STYLE, paymentLabel } from "@/lib/orders";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [signedIn, setSignedIn] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const account = await customer();
        if (!account) {
          if (live) {
            setSignedIn(false);
            setOrders([]);
            setError("");
          }
          return;
        }
        const r = await customerApi("/customer/orders");
        if (live) {
          setSignedIn(true);
          setOrders(r.data || []);
          setError("");
        }
      } catch (e) {
        if (live) setError(e.message);
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="container min-h-[65vh] py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow">YOUR ACCOUNT</div>
            <h1 className="mt-2 font-serif text-4xl">My Orders</h1>
            <p className="mt-2 text-sm text-[#806e77]">Select an order to view full details, tracking timeline, and shipping info.</p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs tracking-widest">
            <Link href="/shop" className="border border-[#d9b8c4] px-5 py-3 text-[#493841] hover:bg-[#f7dce5]">SHOP GIFTS</Link>
            <Link href="/account" className="border border-[#ead7df] bg-white px-5 py-3 text-[#493841] hover:bg-[#fff9fb]">ACCOUNT</Link>
          </div>
        </div>

        {error && <p role="alert" className="mt-6 rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {loading ? (
          <div className="mt-8 border border-[#f0dfe6] bg-white p-12 text-center text-sm text-[#806e77]">
            Loading your orders…
          </div>
        ) : signedIn === false ? (
          <div className="mt-8 border border-[#f0dfe6] bg-white px-6 py-16 text-center">
            <Package size={36} className="mx-auto text-[#b85c7a]" />
            <h2 className="mt-4 font-serif text-2xl">Sign in to view your orders</h2>
            <p className="mt-2 text-sm text-[#806e77]">Access your order history and view individual order details.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/account" className="bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white hover:bg-[#984762]">SIGN IN</Link>
              <Link href="/shop" className="border border-[#d9b8c4] px-7 py-4 text-xs tracking-widest text-[#493841] hover:bg-[#f7dce5]">CONTINUE SHOPPING</Link>
            </div>
          </div>
        ) : !orders.length ? (
          <div className="mt-8 border border-[#f0dfe6] bg-white px-6 py-16 text-center">
            <ShoppingBag size={36} className="mx-auto text-[#b85c7a]" />
            <h2 className="mt-4 font-serif text-2xl">No orders placed yet</h2>
            <p className="mt-2 text-sm text-[#806e77]">Explore our curated hampers and thoughtful gifts to place your first order.</p>
            <Link href="/shop" className="mt-7 inline-block bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white hover:bg-[#984762]">EXPLORE GIFTS</Link>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {orders.map((o) => {
              const badgeClass = ORDER_STATUS_STYLE[o.status] || "bg-gray-50 text-gray-700 border-gray-200";
              const itemCount = (o.items || []).reduce((sum, x) => sum + (x.item?.quantity || 1), 0);
              return (
                <article key={o._id} className="flex flex-wrap items-center justify-between gap-4 border border-[#f0dfe6] bg-white px-6 py-5 transition hover:border-[#d9b8c4]">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <Link href={`/orders/${o._id}`} className="font-serif text-xl text-[#30232a] hover:text-[#b85c7a]">
                        {o.orderNumber}
                      </Link>
                      <span className={`rounded-full border px-3 py-0.5 text-xs font-medium capitalize ${badgeClass}`}>
                        {o.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#806e77]">
                      Placed {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "—"} · {itemCount} {itemCount === 1 ? "item" : "items"} · {paymentLabel(o.paymentMethod)}
                    </p>
                  </div>

                  <div className="flex items-center gap-5">
                    <span className="font-serif text-xl text-[#30232a]">{money((o.total || 0) / 100)}</span>
                    <Link
                      href={`/orders/${o._id}`}
                      className="inline-flex items-center gap-1.5 border border-[#b85c7a] px-4 py-2.5 text-xs tracking-widest text-[#b85c7a] hover:bg-[#f7dce5]"
                    >
                      VIEW DETAILS <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
