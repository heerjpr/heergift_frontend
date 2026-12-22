"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Gift,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  RotateCcw,
  Send,
  Truck
} from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { api } from "@/lib/catalog";
import { json } from "@/lib/shopping";
import { useStore } from "@/context/StoreContext";

const DEFAULT_STORE = {
  name: "Heergift Collection",
  email: "hello@heergiftcollection.com",
  phone: "+91 00000 00000",
  location: "New Delhi, Delhi – 110024, India",
  hours: "Mon – Sat, 10:00 AM – 7:00 PM IST"
};

const SUBJECTS = [
  "General Inquiry",
  "Order Support",
  "Custom Gift Box",
  "Bulk / Corporate Gifting",
  "Returns & Refunds",
  "Payment Help"
];

const FAQS = [
  {
    q: "How long does delivery take?",
    a: "Standard orders are carefully packed within 1–2 business days and typically delivered within 3–7 business days across India."
  },
  {
    q: "Can I build a custom or bulk gift hamper?",
    a: "Yes! Use our Customize a Box page for individual hampers, or message us here for corporate, wedding, and event orders."
  },
  {
    q: "Do I need an account to place an order?",
    a: "No, you can checkout as a guest anytime. Signing in lets you track orders and save custom gift boxes."
  },
  {
    q: "How can I cancel or modify an order?",
    a: "Signed-in customers can cancel pending or confirmed orders from My Orders. Guests can send their order number and mobile number using this form."
  }
];

export default function ContactPage() {
  const { account } = useStore();
  const [store, setStore] = useState(DEFAULT_STORE);
  const [formOverride, setFormOverride] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(null);

  const form = formOverride ?? {
    name: account?.name || "",
    email: account?.email || "",
    phone: account?.phone || "",
    subject: "General Inquiry",
    orderNumber: "",
    message: ""
  };

  useEffect(() => {
    let live = true;
    api("/store/contact")
      .then((res) => {
        if (live && res.data) {
          setStore((prev) => ({ ...prev, ...res.data }));
        }
      })
      .catch(() => { });
    return () => {
      live = false;
    };
  }, []);

  function updateField(field, value) {
    setFormOverride({ ...form, [field]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const email = form.email.trim();
    const phone = form.phone.trim();
    if (!email && !phone) {
      setError("Please provide either your email address or a 10-digit mobile number.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        ...(email ? { email } : {}),
        ...(phone ? { phone } : {}),
        subject: form.subject,
        ...(form.orderNumber.trim() ? { orderNumber: form.orderNumber.trim() } : {}),
        message: form.message.trim()
      };
      const res = await api("/contact", json("POST", payload));
      setSubmitted({
        id: res.data?.id || "",
        message: res.message || "Thank you for reaching out! We will reply soon."
      });
      setFormOverride({
        name: account?.name || "",
        email: account?.email || "",
        phone: account?.phone || "",
        subject: "General Inquiry",
        orderNumber: "",
        message: ""
      });
    } catch (err) {
      setError(err.message || "Could not send your message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const showOrderField =
    form.subject === "Order Support" ||
    form.subject === "Returns & Refunds" ||
    form.subject === "Payment Help" ||
    Boolean(form.orderNumber);

  return (
    <>
      <SiteHeader />
      <main className="container min-h-[65vh] py-14">
        <div className="mx-auto max-w-3xl text-center">
          <div className="eyebrow inline-flex items-center gap-2">
            <MessageSquare size={14} /> GET IN TOUCH
          </div>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl">
            We&apos;d love to hear from <span className="italic text-[#b85c7a]">you.</span>
          </h1>
          <p className="mt-4 text-sm leading-7 text-[#806e77]">
            Questions about an order, custom hampers, bulk gifting, or a thoughtful surprise? Send us a note and our team will gladly help.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[360px_1fr]">
          {/* Contact Details Sidebar */}
          <div className="space-y-5">
            <section className="border border-[#f0dfe6] bg-white p-6 space-y-5">
              <h2 className="font-serif text-2xl text-[#30232a]">Contact details</h2>

              <div className="flex items-start gap-3.5 text-sm">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f7dce5] text-[#b85c7a]">
                  <Mail size={17} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806e77]">
                    Email us
                  </p>
                  <a
                    href={`mailto:${store.email}`}
                    className="mt-0.5 block font-medium text-[#30232a] hover:text-[#b85c7a]"
                  >
                    {store.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5 text-sm">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f7dce5] text-[#b85c7a]">
                  <Phone size={17} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806e77]">
                    Call us
                  </p>
                  <a
                    href={`tel:${store.phone.replace(/\s+/g, "")}`}
                    className="mt-0.5 block font-medium text-[#30232a] hover:text-[#b85c7a]"
                  >
                    {store.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5 text-sm">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f7dce5] text-[#b85c7a]">
                  <MapPin size={17} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806e77]">
                    Studio location
                  </p>
                  <p className="mt-0.5 font-medium text-[#30232a]">{store.location}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 text-sm">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f7dce5] text-[#b85c7a]">
                  <Clock size={17} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806e77]">
                    Support hours
                  </p>
                  <p className="mt-0.5 text-[#30232a]">{store.hours}</p>
                  <p className="mt-1 text-xs text-[#806e77]">Typical reply within 24 hours.</p>
                </div>
              </div>
            </section>

            <section className="border border-[#f0dfe6] bg-[#fff9fb] p-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#493841]">
                Quick help links
              </h3>
              <div className="mt-4 grid gap-3 text-sm text-[#57464f]">
                <Link href="/orders" className="flex items-center gap-2.5 hover:text-[#b85c7a]">
                  <Package size={15} className="text-[#b85c7a]" /> Track my orders
                </Link>
                <Link href="/customize" className="flex items-center gap-2.5 hover:text-[#b85c7a]">
                  <Gift size={15} className="text-[#b85c7a]" /> Build a custom gift box
                </Link>
                <Link href="/shipping-policy" className="flex items-center gap-2.5 hover:text-[#b85c7a]">
                  <Truck size={15} className="text-[#b85c7a]" /> Shipping policy
                </Link>
                <Link href="/return-refund-policy" className="flex items-center gap-2.5 hover:text-[#b85c7a]">
                  <RotateCcw size={15} className="text-[#b85c7a]" /> Returns &amp; refunds
                </Link>
              </div>
            </section>
          </div>

          {/* Contact Form */}
          <section className="border border-[#f0dfe6] bg-white p-6 sm:p-9">
            {submitted ? (
              <div className="py-10 text-center">
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#f7dce5] text-[#b85c7a]">
                  <CheckCircle2 size={30} />
                </span>
                <div className="eyebrow mt-5">MESSAGE RECEIVED</div>
                <h2 className="mt-2 font-serif text-3xl text-[#30232a]">Thank you for writing to us!</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#806e77]">
                  {submitted.message}
                </p>
                {submitted.id && (
                  <p className="mt-3 text-xs text-[#806e77]">
                    Reference ID: <strong className="text-[#30232a]">{submitted.id}</strong>
                  </p>
                )}
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="border border-[#b85c7a] px-6 py-3 text-xs tracking-widest text-[#b85c7a] hover:bg-[#f7dce5]"
                  >
                    SEND ANOTHER MESSAGE
                  </button>
                  <Link
                    href="/shop"
                    className="bg-[#b85c7a] px-6 py-3 text-xs tracking-widest text-white hover:bg-[#984762]"
                  >
                    CONTINUE SHOPPING
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <h2 className="font-serif text-3xl text-[#30232a]">Send us a message</h2>
                <p className="mt-2 text-xs text-[#806e77]">
                  Share either your email address or mobile number so we can reach back to you.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
                  <label className="block text-xs font-medium tracking-wide text-[#493841] sm:col-span-2">
                    FULL NAME *
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="Your full name"
                      className="mt-1.5 w-full border border-[#ead7df] p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    />
                  </label>

                  <label className="block text-xs font-medium tracking-wide text-[#493841]">
                    EMAIL ADDRESS
                    <input
                      type="email"
                      maxLength={200}
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full border border-[#ead7df] p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    />
                  </label>

                  <label className="block text-xs font-medium tracking-wide text-[#493841]">
                    MOBILE NUMBER
                    <input
                      type="tel"
                      maxLength={20}
                      value={form.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      placeholder="9876543210"
                      className="mt-1.5 w-full border border-[#ead7df] p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    />
                  </label>

                  <label className={`block text-xs font-medium tracking-wide text-[#493841] ${showOrderField ? "" : "sm:col-span-2"}`}>
                    HOW CAN WE HELP? *
                    <select
                      value={form.subject}
                      onChange={(e) => updateField("subject", e.target.value)}
                      className="mt-1.5 w-full border border-[#ead7df] bg-white p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    >
                      {SUBJECTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>

                  {showOrderField && (
                    <label className="block text-xs font-medium tracking-wide text-[#493841]">
                      ORDER NUMBER (OPTIONAL)
                      <input
                        maxLength={100}
                        value={form.orderNumber}
                        onChange={(e) => updateField("orderNumber", e.target.value)}
                        placeholder="e.g. GFT-..."
                        className="mt-1.5 w-full border border-[#ead7df] p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                      />
                    </label>
                  )}

                  <label className="block text-xs font-medium tracking-wide text-[#493841] sm:col-span-2">
                    YOUR MESSAGE * ({form.message.length}/2000)
                    <textarea
                      required
                      minLength={10}
                      maxLength={2000}
                      rows={5}
                      value={form.message}
                      onChange={(e) => updateField("message", e.target.value)}
                      placeholder="Tell us how we can make your gift experience wonderful..."
                      className="mt-1.5 w-full resize-y border border-[#ead7df] p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    />
                  </label>

                  {error && (
                    <p role="alert" className="rounded bg-red-50 p-3 text-xs text-red-700 sm:col-span-2">
                      {error}
                    </p>
                  )}

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex w-full items-center justify-center gap-2 bg-[#b85c7a] px-8 py-4 text-xs tracking-widest text-white transition hover:bg-[#984762] disabled:opacity-50 sm:w-auto"
                    >
                      <Send size={14} />
                      {busy ? "SENDING…" : "SEND MESSAGE"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>

        {/* Frequently Asked Questions */}
        <section className="mt-20 border-t border-[#f0dfe6] pt-12">
          <div className="text-center">
            <div className="eyebrow">COMMON QUESTIONS</div>
            <h2 className="mt-2 font-serif text-3xl">Quick answers</h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {FAQS.map((item) => (
              <article key={item.q} className="border border-[#f0dfe6] bg-white p-6">
                <h3 className="font-serif text-xl text-[#30232a]">{item.q}</h3>
                <p className="mt-2 text-sm leading-6 text-[#806e77]">{item.a}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
