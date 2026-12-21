"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { Check, CreditCard, MapPin, PackageCheck, ShoppingBag, Sparkles, Tag, Wallet } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { useStore } from "@/context/StoreContext";
import { api } from "@/lib/catalog";
import { cartPayload, customerApi, json } from "@/lib/shopping";
import { money } from "@/lib/products";
import { paymentLabel } from "@/lib/orders";

const STEPS = [
  { id: 1, label: "Summary", icon: ShoppingBag },
  { id: 2, label: "Shipping", icon: MapPin },
  { id: 3, label: "Payment", icon: Wallet },
  { id: 4, label: "Order Placed", icon: PackageCheck }
];

const CONFETTI_COLORS = ["#b85c7a", "#c6a15b", "#e8a0b5", "#10b981", "#f59e0b"];
const CONFETTI_PIECES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 4.2 + (i % 3) * 1.3) % 98}%`,
  delay: `${(i % 6) * 0.14}s`,
  duration: `${2.2 + (i % 5) * 0.35}s`,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: i % 2 === 0 ? "w-2 h-3" : "w-2.5 h-2 rounded-full"
}));

function initialShipping(account) {
  const saved = account?.addresses?.[0] || {};
  return {
    name: saved.name || account?.name || "",
    phone: saved.phone || account?.phone || "",
    guestEmail: "",
    line1: saved.line1 || "",
    line2: saved.line2 || "",
    city: saved.city || "",
    state: saved.state || "",
    postalCode: saved.postalCode || ""
  };
}

export default function Checkout() {
  const { cart, account, ready, clearCart, syncError } = useStore();
  const [step, setStep] = useState(1);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [quote, setQuote] = useState(null);
  const [shippingOverride, setShippingOverride] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [cashfreeConfig, setCashfreeConfig] = useState({ enabled: false, mode: "sandbox" });
  const [error, setError] = useState("");
  const [couponNotice, setCouponNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(null);
  const request = useRef(null);

  const shipping = shippingOverride ?? initialShipping(account);
  const itemsPayload = cartPayload(cart);
  const quotePayload = { items: itemsPayload, coupon: appliedCoupon || undefined };
  const signature = JSON.stringify(quotePayload);
  const currentQuote = quote?.signature === signature ? quote.data : null;

  useEffect(() => {
    let live = true;
    api("/payments/cashfree/config")
      .then((r) => {
        if (live && r.data) {
          setCashfreeConfig(r.data);
          if (r.data.enabled) setPaymentMethod("cashfree");
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || order || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const cfOrderId = params.get("cf_order_id");
    if (!cfOrderId) return;
    let live = true;
    const finishUrl = () => window.history.replaceState(null, "", "/checkout");
    if (account) {
      customerApi("/customer/checkout/cashfree/verify", json("POST", { orderId: cfOrderId }))
        .then((res) => {
          if (live && res.data?.order) {
            setOrder(res.data.order);
            setStep(4);
            clearCart();
            finishUrl();
          }
        })
        .catch(async (e) => {
          try {
            await customerApi("/customer/checkout/cashfree/cancel", json("POST", { orderId: cfOrderId }));
          } catch {}
          if (live) {
            setError(e.message || "Payment could not be verified.");
            finishUrl();
          }
        });
    } else {
      let savedGuest = null;
      try {
        savedGuest = JSON.parse(sessionStorage.getItem("giftora-guest-cf") || "null");
      } catch {}
      if (!savedGuest || savedGuest.orderId !== cfOrderId || !savedGuest.phone) {
        Promise.resolve().then(() => {
          if (live) {
            setError("Could not verify guest payment session. Please contact support with order ID " + cfOrderId + ".");
            finishUrl();
          }
        });
      } else {
        api("/guest/checkout/cashfree/verify", json("POST", { orderId: cfOrderId, phone: savedGuest.phone }))
          .then((res) => {
            if (live && res.data?.order) {
              sessionStorage.removeItem("giftora-guest-cf");
              setOrder(res.data.order);
              setStep(4);
              clearCart();
              finishUrl();
            }
          })
          .catch(async (e) => {
            try {
              await api("/guest/checkout/cashfree/cancel", json("POST", { orderId: cfOrderId, phone: savedGuest.phone }));
            } catch {}
            sessionStorage.removeItem("giftora-guest-cf");
            if (live) {
              setError(e.message || "Payment could not be verified.");
              finishUrl();
            }
          });
      }
    }
    return () => {
      live = false;
    };
  }, [ready, account, order, clearCart]);

  useEffect(() => {
    if (!ready || !cart.length || order) return;
    let live = true;
    const reqBody = { items: cartPayload(cart), coupon: appliedCoupon || undefined };
    const reqSignature = JSON.stringify(reqBody);
    const callQuote = account
      ? customerApi("/customer/checkout/quote", json("POST", reqBody))
      : api("/guest/checkout/quote", json("POST", reqBody));
    callQuote
      .then((r) => {
        if (live) {
          setQuote({ signature: reqSignature, data: r.data });
          setError("");
        }
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [ready, account, cart, appliedCoupon, order]);

  async function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    setError("");
    setCouponNotice("");
    if (!code) {
      setAppliedCoupon("");
      return;
    }
    setBusy(true);
    try {
      const nextPayload = { items: cartPayload(cart), coupon: code };
      const r = account
        ? await customerApi("/customer/checkout/quote", json("POST", nextPayload))
        : await api("/guest/checkout/quote", json("POST", nextPayload));
      setAppliedCoupon(code);
      setQuote({ signature: JSON.stringify(nextPayload), data: r.data });
      setCouponNotice(`Coupon ${code} applied!`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function removeCoupon() {
    setCouponInput("");
    setAppliedCoupon("");
    setCouponNotice("");
    setError("");
  }

  function handleShippingSubmit(e) {
    e.preventDefault();
    setError("");
    if (!e.currentTarget.reportValidity()) return;
    setStep(3);
  }

  async function placeOrder() {
    if (!currentQuote || busy) return;
    const shippingAddress = {
      name: shipping.name.trim(),
      phone: shipping.phone.trim(),
      line1: shipping.line1.trim(),
      ...(shipping.line2.trim() ? { line2: shipping.line2.trim() } : {}),
      city: shipping.city.trim(),
      state: shipping.state.trim(),
      postalCode: shipping.postalCode.trim(),
      country: "IN"
    };
    const cleanGuestEmail = !account && shipping.guestEmail?.trim() ? shipping.guestEmail.trim().toLowerCase() : "";
    const body = {
      items: cartPayload(cart),
      ...(appliedCoupon ? { coupon: appliedCoupon } : {}),
      ...(cleanGuestEmail ? { guestEmail: cleanGuestEmail } : {}),
      shippingAddress,
      paymentMethod
    };
    if (paymentMethod === "cashfree" && (typeof window === "undefined" || typeof window.Cashfree !== "function")) {
      setError("Cashfree payment SDK is still loading. Please wait a moment and try again.");
      return;
    }
    const key = JSON.stringify(body);
    if (!request.current || request.current.key !== key) {
      request.current = { key, id: crypto.randomUUID() };
    }
    setBusy(true);
    setError("");
    try {
      const r = account
        ? await customerApi("/customer/checkout", json("POST", { ...body, requestId: request.current.id }))
        : await api("/guest/checkout", json("POST", { ...body, requestId: request.current.id }));
      if (paymentMethod === "cod") {
        setOrder(r.data);
        setStep(4);
        clearCart();
        return;
      }

      const cfSession = r.data?.cashfree;
      if (!cfSession?.paymentSessionId) {
        throw new Error("Could not initialize Cashfree payment session.");
      }

      if (!account && typeof window !== "undefined") {
        sessionStorage.setItem(
          "giftora-guest-cf",
          JSON.stringify({ orderId: r.data.orderNumber, phone: shippingAddress.phone })
        );
      }

      const cashfree = window.Cashfree({ mode: cfSession.mode || cashfreeConfig.mode || "sandbox" });
      const result = await cashfree.checkout({
        paymentSessionId: cfSession.paymentSessionId,
        redirectTarget: "_modal"
      });

      if (result?.error) {
        const cancelled = account
          ? await customerApi("/customer/checkout/cashfree/cancel", json("POST", { orderId: r.data.orderNumber }))
          : await api("/guest/checkout/cashfree/cancel", json("POST", { orderId: r.data.orderNumber, phone: shippingAddress.phone }));
        if (!account && typeof window !== "undefined") sessionStorage.removeItem("giftora-guest-cf");
        if (cancelled.data?.verified && cancelled.data?.order) {
          setOrder(cancelled.data.order);
          setStep(4);
          clearCart();
          return;
        }
        request.current = null;
        throw new Error(result.error.message || "Payment was cancelled. You can try again.");
      }

      if (result?.paymentDetails) {
        const verified = account
          ? await customerApi("/customer/checkout/cashfree/verify", json("POST", { orderId: r.data.orderNumber }))
          : await api("/guest/checkout/cashfree/verify", json("POST", { orderId: r.data.orderNumber, phone: shippingAddress.phone }));
        if (!account && typeof window !== "undefined") sessionStorage.removeItem("giftora-guest-cf");
        setOrder(verified.data.order);
        setStep(4);
        clearCart();
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const activeStep = order ? 4 : step;

  return (
    <>
      <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="afterInteractive" />
      <SiteHeader />
      <main className="container min-h-[65vh] py-12">
        <div className="eyebrow">SECURE CHECKOUT</div>
        <h1 className="mt-2 font-serif text-4xl">Checkout</h1>

        <nav aria-label="Checkout progress" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const completed = activeStep > s.id || (s.id === 4 && Boolean(order));
            const current = activeStep === s.id;
            const clickable = !order && s.id < activeStep;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && setStep(s.id)}
                className={`flex items-center gap-3 border p-3 text-left transition ${
                  current
                    ? "border-[#b85c7a] bg-white text-[#30232a]"
                    : completed
                      ? "border-[#d9b8c4] bg-[#f7dce5]/50 text-[#493841] hover:bg-[#f7dce5]"
                      : "border-[#f0dfe6] bg-white/60 text-[#806e77]"
                }`}
              >
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs ${current || completed ? "bg-[#b85c7a] text-white" : "bg-[#f0dfe6] text-[#57464f]"}`}>
                  {completed && !current ? <Check size={14} /> : s.id}
                </span>
                <span className="flex items-center gap-1.5 text-xs font-medium tracking-wide">
                  <Icon size={14} />
                  {s.label}
                </span>
              </button>
            );
          })}
        </nav>

        {order ? (
          <section className="animate-celebrate-up relative mt-8 overflow-hidden border border-[#f0dfe6] bg-white p-8">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden">
              {CONFETTI_PIECES.map((piece) => (
                <span
                  key={piece.id}
                  className={`animate-confetti absolute -top-4 block ${piece.size}`}
                  style={{
                    left: piece.left,
                    backgroundColor: piece.color,
                    "--fall-delay": piece.delay,
                    "--fall-duration": piece.duration
                  }}
                />
              ))}
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-4">
              <div className="relative grid size-16 shrink-0 place-items-center">
                <span aria-hidden="true" className="animate-celebrate-ring absolute inset-0 rounded-full border-2 border-[#b85c7a]" />
                <span className="animate-celebrate-pop grid size-16 place-items-center rounded-full bg-[#f7dce5] text-[#b85c7a]">
                  <Check size={28} strokeWidth={2.5} />
                </span>
              </div>
              <div>
                <div className="eyebrow flex items-center gap-1.5">
                  <Sparkles size={13} /> CONGRATULATIONS · ORDER PLACED
                </div>
                <h2 className="mt-1 font-serif text-3xl text-[#30232a]">Thank you! Your order is confirmed.</h2>
                <p className="mt-1 text-sm text-[#806e77]">We are preparing your thoughtful gift with care.</p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 border-y border-[#f0dfe6] py-6 md:grid-cols-2">
              <div className="space-y-2 text-sm">
                <p><span className="text-[#806e77]">Order number:</span> <strong>{order.orderNumber}</strong></p>
                <p><span className="text-[#806e77]">Status:</span> <span className="capitalize">{order.status}</span></p>
                <p><span className="text-[#806e77]">Payment:</span> {paymentLabel(order.paymentMethod)} ({money(order.total / 100)})</p>
              </div>
              <div className="text-sm">
                <p className="font-medium text-[#30232a]">Shipping to</p>
                <p className="mt-1 text-[#806e77]">
                  {order.shippingAddress?.name} · {order.shippingAddress?.phone}
                </p>
                <p className="text-[#806e77]">
                  {order.shippingAddress?.line1}
                  {order.shippingAddress?.line2 ? `, ${order.shippingAddress.line2}` : ""}, {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.postalCode}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2 text-sm">
              {order.items?.map((x, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>{x.name} × {x.item?.quantity}</span>
                    <span>{money((x.unitPrice * (x.item?.quantity || 1)) / 100)}</span>
                  </div>
                  {x.item?.customization?.occasion && (
                    <p className="text-xs text-[#806e77]">Occasion: {x.item.customization.occasion}</p>
                  )}
                  {x.item?.customization?.selections?.length > 0 && (
                    <ul className="pl-3 text-xs text-[#806e77]">
                      {x.item.customization.selections.map((s, sIdx) => (
                        <li key={sIdx}>• {s.quantity}× {s.name || "Gift item"}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              <div className="border-t border-[#f0dfe6] pt-3 space-y-1 text-sm">
                <div className="flex justify-between text-[#806e77]"><span>Subtotal</span><span>{money(order.subtotal / 100)}</span></div>
                {order.discount > 0 && <div className="flex justify-between text-emerald-700"><span>Coupon discount</span><span>-{money(order.discount / 100)}</span></div>}
                <div className="flex justify-between text-[#806e77]"><span>Shipping</span><span>{order.shippingFee ? money(order.shippingFee / 100) : "Free"}</span></div>
                <div className="flex justify-between pt-2 text-base font-semibold"><span>Total</span><span>{money(order.total / 100)}</span></div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              {!order.isGuest && order._id && <Link href={`/orders/${order._id}`} className="bg-[#b85c7a] px-6 py-3 text-xs tracking-widest text-white hover:bg-[#984762]">VIEW ORDER DETAILS</Link>}
              {!order.isGuest && <Link href="/orders" className="border border-[#b85c7a] px-6 py-3 text-xs tracking-widest text-[#b85c7a] hover:bg-[#f7dce5]">VIEW MY ORDERS</Link>}
              {order.isGuest && <Link href="/account" className="bg-[#b85c7a] px-6 py-3 text-xs tracking-widest text-white hover:bg-[#984762]">CREATE AN ACCOUNT</Link>}
              <Link href="/shop" className="border border-[#d9b8c4] px-6 py-3 text-xs tracking-widest text-[#493841] hover:bg-[#f7dce5]">CONTINUE SHOPPING</Link>
            </div>
            {order.isGuest && (
              <p className="mt-4 text-xs text-[#806e77]">
                Please save your order number <strong>{order.orderNumber}</strong> for reference with your mobile number ({order.shippingAddress?.phone}).
              </p>
            )}
          </section>
        ) : !ready ? (
          <p className="mt-8 text-sm text-[#806e77]">Loading checkout…</p>
        ) : !cart.length ? (
          <div className="mt-8 border border-[#f0dfe6] bg-white p-8">
            <p className="text-sm">Your bag is empty. <Link className="text-[#b85c7a] underline" href="/shop">Shop gifts</Link></p>
          </div>
        ) : (
          <>
            {!account && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-[#ead7df] bg-[#fff9fb] px-5 py-3 text-xs text-[#57464f]">
                <span>Checking out as a <strong>Guest</strong> — no account required.</span>
                <Link href="/account?next=/checkout" className="font-medium text-[#b85c7a] underline">
                  Have an account? Sign in
                </Link>
              </div>
            )}
            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
            <div>
              {step === 1 && (
                <section className="border border-[#f0dfe6] bg-white p-6">
                  <h2 className="font-serif text-2xl">1. Order Summary</h2>
                  <div className="mt-5 divide-y divide-[#f0dfe6]">
                    {cart.map((item) => (
                      <div key={item.key} className="flex items-start justify-between gap-4 py-4 text-sm">
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="mt-1 text-xs text-[#806e77]">Qty: {item.quantity}</p>
                          {item.customization?.occasion && (
                            <p className="mt-1 text-xs text-[#806e77]">Occasion: {item.customization.occasion}</p>
                          )}
                          {item.customization?.selections?.length > 0 && (
                            <ul className="mt-1 space-y-0.5 text-xs text-[#57464f]">
                              {item.customization.selections.map((s, sIdx) => (
                                <li key={`${s.product}-${s.variant || sIdx}`}>• {s.quantity}× {s.name || "Gift item"}</li>
                              ))}
                            </ul>
                          )}
                          {(item.customization?.name || item.customization?.message) && (
                            <p className="mt-1 text-xs text-[#806e77]">
                              Note: {[item.customization.name, item.customization.message].filter(Boolean).join(" — ")}
                            </p>
                          )}
                        </div>
                        <span className="font-medium">{money(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 border-t border-[#f0dfe6] pt-5">
                    <label className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#493841]">
                      <Tag size={14} /> COUPON CODE (OPTIONAL)
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code if you have one"
                        className="min-w-52 flex-1 border border-[#ead7df] p-3 text-sm uppercase outline-none focus:border-[#b85c7a]"
                      />
                      <button
                        type="button"
                        disabled={busy || !couponInput.trim()}
                        onClick={applyCoupon}
                        className="border border-[#b85c7a] px-5 py-3 text-xs tracking-widest text-[#b85c7a] hover:bg-[#f7dce5] disabled:opacity-50"
                      >
                        APPLY
                      </button>
                      {appliedCoupon && (
                        <button
                          type="button"
                          onClick={removeCoupon}
                          className="border border-[#ead7df] px-4 py-3 text-xs text-[#806e77] hover:bg-[#fff9fb]"
                        >
                          REMOVE
                        </button>
                      )}
                    </div>
                    {couponNotice && <p className="mt-2 text-xs text-emerald-700">{couponNotice}</p>}
                  </div>

                  <div className="mt-7 flex justify-end">
                    <button
                      type="button"
                      disabled={!currentQuote || busy}
                      onClick={() => {
                        setError("");
                        setStep(2);
                      }}
                      className="bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white hover:bg-[#984762] disabled:opacity-50"
                    >
                      CONTINUE TO SHIPPING
                    </button>
                  </div>
                </section>
              )}

              {step === 2 && (
                <form onSubmit={handleShippingSubmit} className="border border-[#f0dfe6] bg-white p-6">
                  <h2 className="font-serif text-2xl">2. Shipping Address</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs">
                      FULL NAME
                      <input
                        required
                        minLength={2}
                        maxLength={100}
                        value={shipping.name}
                        onChange={(e) => setShippingOverride({ ...shipping, name: e.target.value })}
                        className="mt-1 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                      />
                    </label>
                    <label className="block text-xs">
                      MOBILE NUMBER (10 DIGITS)
                      <input
                        required
                        pattern="[0-9]{10}"
                        value={shipping.phone}
                        onChange={(e) => setShippingOverride({ ...shipping, phone: e.target.value })}
                        placeholder="9876543210"
                        className="mt-1 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                      />
                    </label>
                    {!account && (
                      <label className="block text-xs sm:col-span-2">
                        EMAIL ADDRESS (OPTIONAL)
                        <input
                          type="email"
                          maxLength={200}
                          value={shipping.guestEmail || ""}
                          onChange={(e) => setShippingOverride({ ...shipping, guestEmail: e.target.value })}
                          placeholder="you@example.com (for order receipt)"
                          className="mt-1 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                        />
                      </label>
                    )}
                    <label className="block text-xs sm:col-span-2">
                      ADDRESS LINE 1
                      <input
                        required
                        minLength={5}
                        maxLength={300}
                        value={shipping.line1}
                        onChange={(e) => setShippingOverride({ ...shipping, line1: e.target.value })}
                        className="mt-1 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                      />
                    </label>
                    <label className="block text-xs sm:col-span-2">
                      ADDRESS LINE 2 / LANDMARK (OPTIONAL)
                      <input
                        maxLength={200}
                        value={shipping.line2}
                        onChange={(e) => setShippingOverride({ ...shipping, line2: e.target.value })}
                        className="mt-1 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                      />
                    </label>
                    <label className="block text-xs">
                      CITY
                      <input
                        required
                        minLength={2}
                        maxLength={100}
                        value={shipping.city}
                        onChange={(e) => setShippingOverride({ ...shipping, city: e.target.value })}
                        className="mt-1 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                      />
                    </label>
                    <label className="block text-xs">
                      STATE
                      <input
                        required
                        minLength={2}
                        maxLength={100}
                        value={shipping.state}
                        onChange={(e) => setShippingOverride({ ...shipping, state: e.target.value })}
                        className="mt-1 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                      />
                    </label>
                    <label className="block text-xs">
                      PIN CODE (6 DIGITS)
                      <input
                        required
                        pattern="[0-9]{6}"
                        value={shipping.postalCode}
                        onChange={(e) => setShippingOverride({ ...shipping, postalCode: e.target.value })}
                        placeholder="400001"
                        className="mt-1 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                      />
                    </label>
                  </div>

                  <div className="mt-7 flex flex-wrap justify-between gap-3">
                    <button type="button" onClick={() => setStep(1)} className="border border-[#ead7df] px-6 py-3 text-xs tracking-widest text-[#493841]">
                      BACK TO SUMMARY
                    </button>
                    <button type="submit" className="bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white hover:bg-[#984762]">
                      CONTINUE TO PAYMENT
                    </button>
                  </div>
                </form>
              )}

              {step === 3 && (
                <section className="border border-[#f0dfe6] bg-white p-6">
                  <h2 className="font-serif text-2xl">3. Payment</h2>
                  <div className="mt-5 rounded border border-[#f0dfe6] bg-[#fff9fb] p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Delivering to {shipping.name}</span>
                      <button type="button" onClick={() => setStep(2)} className="text-xs text-[#b85c7a] underline">Edit</button>
                    </div>
                    <p className="mt-1 text-xs text-[#806e77]">
                      {shipping.line1}{shipping.line2 ? `, ${shipping.line2}` : ""}, {shipping.city}, {shipping.state} - {shipping.postalCode} · {shipping.phone}
                    </p>
                  </div>

                  <div className="mt-6 space-y-3">
                    <p className="text-xs font-semibold tracking-wide text-[#493841]">SELECT PAYMENT METHOD</p>
                    <label
                      className={`flex items-start gap-3 border p-4 ${
                        !cashfreeConfig.enabled
                          ? "cursor-not-allowed border-[#f0dfe6] bg-gray-50 opacity-70"
                          : paymentMethod === "cashfree"
                            ? "cursor-pointer border-[#b85c7a] bg-[#fff9fb]"
                            : "cursor-pointer border-[#ead7df] bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        disabled={!cashfreeConfig.enabled}
                        checked={paymentMethod === "cashfree"}
                        onChange={() => setPaymentMethod("cashfree")}
                        className="mt-1 accent-[#b85c7a]"
                      />
                      <div>
                        <p className="flex items-center gap-2 text-sm font-medium">
                          <CreditCard size={15} className="text-[#b85c7a]" /> Pay Online with Cashfree (UPI / Cards / NetBanking)
                        </p>
                        <p className="mt-1 text-xs text-[#806e77]">
                          {cashfreeConfig.enabled
                            ? `Instant secure payment via Cashfree (${cashfreeConfig.mode} mode).`
                            : "Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY in backend/.env to enable online payments."}
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex cursor-pointer items-start gap-3 border p-4 ${
                        paymentMethod === "cod" ? "border-[#b85c7a] bg-[#fff9fb]" : "border-[#ead7df] bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="mt-1 accent-[#b85c7a]"
                      />
                      <div>
                        <p className="text-sm font-medium">Cash on Delivery (COD)</p>
                        <p className="mt-1 text-xs text-[#806e77]">Pay in cash when your gift hamper arrives (India only).</p>
                      </div>
                    </label>
                  </div>

                  <div className="mt-7 flex flex-wrap justify-between gap-3">
                    <button type="button" onClick={() => setStep(2)} className="border border-[#ead7df] px-6 py-3 text-xs tracking-widest text-[#493841]">
                      BACK TO SHIPPING
                    </button>
                    <button
                      type="button"
                      disabled={!currentQuote || busy}
                      onClick={placeOrder}
                      className="bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white hover:bg-[#984762] disabled:opacity-50"
                    >
                      {busy ? "PLEASE WAIT…" : paymentMethod === "cashfree" ? "PAY & PLACE ORDER" : "PLACE ORDER"}
                    </button>
                  </div>
                </section>
              )}
            </div>

            <aside className="h-fit border border-[#f0dfe6] bg-white p-6">
              <h2 className="font-serif text-2xl">Price breakdown</h2>
              <p className="mt-1 text-xs text-[#806e77]">{cart.reduce((sum, i) => sum + i.quantity, 0)} item(s)</p>
              {currentQuote ? (
                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between text-[#806e77]"><span>Subtotal</span><span>{money(currentQuote.subtotal / 100)}</span></div>
                  <div className="flex justify-between text-[#806e77]">
                    <span>Discount{appliedCoupon ? ` (${appliedCoupon})` : ""}</span>
                    <span className={currentQuote.discount > 0 ? "text-emerald-700" : ""}>
                      {currentQuote.discount > 0 ? `-${money(currentQuote.discount / 100)}` : money(0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#806e77]"><span>Shipping</span><span>{currentQuote.shippingFee ? money(currentQuote.shippingFee / 100) : "Free"}</span></div>
                  <div className="flex justify-between text-[#806e77]"><span>Tax</span><span>{money(currentQuote.tax / 100)}</span></div>
                  <div className="border-t border-[#f0dfe6] pt-3 flex justify-between text-base font-semibold">
                    <span>Total</span>
                    <span>{money(currentQuote.total / 100)}</span>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-[#806e77]">Calculating total…</p>
              )}
              {(error || syncError) && <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-xs text-red-700">{error || syncError}</p>}
            </aside>
          </div>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
