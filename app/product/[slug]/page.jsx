"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Heart, Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Star, Truck, Wallet } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ProductCard from "@/components/ProductCard";
import { money, imageUrl } from "@/lib/products";
import { api, productView } from "@/lib/catalog";
import { customerApi, json } from "@/lib/shopping";
import { useStore } from "@/context/StoreContext";

function Stars({ value = 0, size = 15 }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-[#c6a15b]" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          fill={n <= Math.round(value) ? "currentColor" : "none"}
          className={n <= Math.round(value) ? "text-[#c6a15b]" : "text-[#d9b8c4]"}
        />
      ))}
    </span>
  );
}

const GUARANTEES = [
  { label: "Free delivery above ₹500", icon: Truck },
  { label: "Secure Checkout", icon: ShieldCheck },
  { label: "COD Available", icon: Wallet },
  { label: "Easy Return", icon: RotateCcw }
];

export default function ProductPage() {
  const { slug } = useParams();
  const router = useRouter();
  const [state, setState] = useState({ slug: "", data: null, error: "" });
  const [selectedImage, setSelectedImage] = useState({ slug: "", index: 0 });
  const { account, addToCart, wishlist, toggleWishlist } = useStore();
  const [variant, setVariant] = useState("");
  const [qty, setQty] = useState(1);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");

  useEffect(() => {
    let live = true;
    api("/products/" + encodeURIComponent(slug))
      .then((r) => {
        if (live) setState({ slug, data: productView(r.data), error: "" });
      })
      .catch((e) => {
        if (live) setState({ slug, data: null, error: e.message });
      });
    return () => {
      live = false;
    };
  }, [slug]);

  const product = state.slug === slug ? state.data : null;
  const error = state.slug === slug ? state.error : "";

  if (!product) {
    return (
      <>
        <SiteHeader />
        <main className="container py-24 text-center">
          <h1 className="font-serif text-4xl">{error || "Loading gift…"}</h1>
          <Link className="mt-5 inline-block text-[#b85c7a] underline" href="/shop">
            Back to shop
          </Link>
        </main>
        <SiteFooter />
      </>
    );
  }

  const saved = wishlist.some((p) => p.id === product.id);
  const related = (product.similar || []).slice(0, 5);
  const selected = product.variants.find((v) => v._id === variant);
  const stock = selected ? product.stockRows.find((s) => s.variant === variant)?.available ?? 0 : product.stock;
  const putInCart = () => {
    addToCart({ ...product, variant: selected?._id, price: selected ? selected.price / 100 : product.price }, qty, { name, message });
    router.push("/cart");
  };

  const gallery = (product.images?.length ? product.images : [{ url: product.image, alt: product.name }]).slice(0, 5);
  const activeImage = selectedImage.slug === slug ? selectedImage.index : 0;
  const currentImg = gallery[activeImage] ?? gallery[0];
  const reviews = product.reviews || [];
  const ratingCount = product.ratingCount || reviews.length;
  const ratingAverage = product.ratingAverage || 0;

  async function submitReview(e) {
    e.preventDefault();
    setReviewBusy(true);
    setReviewError("");
    setReviewNotice("");
    try {
      const r = await customerApi(`/customer/products/${encodeURIComponent(slug)}/reviews`, json("POST", { rating, comment }));
      setState((prev) => ({
        ...prev,
        data: prev.data
          ? {
              ...prev.data,
              reviews: r.data.reviews,
              ratingAverage: r.data.ratingAverage,
              ratingCount: r.data.ratingCount
            }
          : prev.data
      }));
      setComment("");
      setReviewNotice("Thank you! Your review has been submitted.");
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="container py-10">
        <div className="mb-7 text-xs text-[#806e77]">
          <Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / {product.name}
        </div>

        <div className="grid gap-10 md:grid-cols-2">
          <div className="space-y-3">
            <div className="relative aspect-square overflow-hidden bg-[#f7dce5]">
              <Image src={imageUrl(currentImg.url, 1200)} alt={currentImg.alt || product.name} fill priority sizes="(max-width:768px) 100vw,50vw" className="object-cover" />
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {gallery.map((img, i) => (
                  <button
                    key={`${img.url}-${i}`}
                    type="button"
                    onClick={() => setSelectedImage({ slug, index: i })}
                    aria-label={`View image ${i + 1} of ${product.name}`}
                    aria-pressed={activeImage === i}
                    className={`relative aspect-square overflow-hidden border-2 bg-[#f7dce5] transition ${activeImage === i ? "border-[#b85c7a]" : "border-transparent opacity-75 hover:opacity-100"}`}
                  >
                    <Image src={imageUrl(img.url, 300)} alt={img.alt || `${product.name} thumbnail ${i + 1}`} fill sizes="120px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="py-2">
            <div className="eyebrow">{product.category} COLLECTION</div>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl">{product.name}</h1>

            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-xs text-[#806e77] hover:text-[#b85c7a]">
              <Stars value={ratingAverage} size={14} />
              <span>
                {ratingCount > 0 ? `${ratingAverage.toFixed(1)} (${ratingCount} ${ratingCount === 1 ? "review" : "reviews"})` : "No reviews yet · Be the first to review"}
              </span>
            </a>

            <div className="mt-5 flex flex-wrap items-center gap-3 text-lg">
              <strong>{money(selected ? selected.price / 100 : product.price)}</strong>
              {product.compareAt > product.price && <span className="text-sm text-[#a18d96] line-through">{money(product.compareAt)}</span>}
              <span className={`ml-auto rounded-full px-3 py-1 text-xs ${stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                {stock > 5 ? "In stock" : stock > 0 ? `Only ${stock} left` : "Out of stock"}
              </span>
            </div>

            <p className="mt-6 text-sm leading-7 text-[#806e77]">{product.description}</p>
            <ul className="mt-5 grid gap-2 text-sm text-[#57464f]">
              {product.details.map((d) => (
                <li key={d}>✦ &nbsp;{d}</li>
              ))}
            </ul>

            {product.personalized && (
              <div className="mt-7 border-y border-[#f0dfe6] py-6">
                <h2 className="font-serif text-xl">Make it personal</h2>
                <label className="mt-4 block text-xs">
                  NAME (OPTIONAL)
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Enter a name" className="mt-2 w-full border border-[#ead7df] bg-white p-3 text-sm outline-none focus:border-[#b85c7a]" />
                </label>
                <label className="mt-4 block text-xs">
                  GIFT MESSAGE (OPTIONAL)
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={180} rows={3} placeholder="Write a little note..." className="mt-2 w-full resize-none border border-[#ead7df] bg-white p-3 text-sm outline-none focus:border-[#b85c7a]" />
                </label>
              </div>
            )}

            {product.variants.length > 0 && (
              <select
                className="mt-4 w-full border border-[#ead7df] bg-white p-3 text-sm"
                value={variant}
                onChange={(e) => {
                  setVariant(e.target.value);
                  setQty(1);
                }}
              >
                <option value="">Select variant</option>
                {product.variants.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} — {money(v.price / 100)}
                  </option>
                ))}
              </select>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <div className="flex items-center border border-[#ead7df] bg-white">
                <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} className="p-3">
                  <Minus size={14} />
                </button>
                <span className="min-w-8 text-center text-sm">{qty}</span>
                <button type="button" onClick={() => setQty(Math.max(1, Math.min(stock, qty + 1)))} className="p-3">
                  <Plus size={14} />
                </button>
              </div>
              <button
                type="button"
                disabled={stock < 1 || qty > stock || (product.variants.length > 0 && !selected)}
                onClick={putInCart}
                className="flex flex-1 items-center justify-center gap-2 bg-[#b85c7a] px-5 py-4 text-xs tracking-[.12em] text-white hover:bg-[#984762] disabled:opacity-50"
              >
                <ShoppingBag size={16} /> ADD TO BAG
              </button>
              <button type="button" onClick={() => toggleWishlist(product)} aria-label="Toggle wishlist" className="border border-[#ead7df] bg-white p-4 text-[#b85c7a]">
                <Heart size={17} fill={saved ? "currentColor" : "none"} />
              </button>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3 border border-[#f0dfe6] bg-white p-4">
              {GUARANTEES.map(({ label, icon: Icon }) => (
                <div key={label} className="flex items-center gap-2.5 text-xs text-[#493841]">
                  <Icon size={16} className="shrink-0 text-[#b85c7a]" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <section id="reviews" className="mt-20 border-t border-[#f0dfe6] pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="eyebrow">CUSTOMER FEEDBACK</div>
              <h2 className="mt-2 font-serif text-3xl">Ratings & Reviews</h2>
            </div>
            {ratingCount > 0 && (
              <div className="flex items-center gap-3">
                <Stars value={ratingAverage} size={18} />
                <span className="text-sm font-medium">
                  {ratingAverage.toFixed(1)} out of 5 ({ratingCount} {ratingCount === 1 ? "review" : "reviews"})
                </span>
              </div>
            )}
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[360px_1fr]">
            <div className="space-y-6">
              {ratingCount > 0 && (
                <div className="border border-[#f0dfe6] bg-white p-5 space-y-2.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviews.filter((r) => r.rating === star).length;
                    const pct = ratingCount ? Math.round((count / ratingCount) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-3 text-xs text-[#57464f]">
                        <span className="w-8">{star} ★</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#f7dce5]">
                          <div className="h-full bg-[#c6a15b]" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-8 text-right text-[#806e77]">{count}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border border-[#f0dfe6] bg-white p-6">
                <h3 className="font-serif text-2xl">Write a review</h3>
                {account ? (
                  <form onSubmit={submitReview} className="mt-4 space-y-4">
                    <div>
                      <span className="block text-xs font-semibold tracking-wide text-[#493841]">YOUR RATING</span>
                      <div className="mt-2 flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setRating(n)}
                            aria-label={`Rate ${n} star${n > 1 ? "s" : ""}`}
                            className="p-1"
                          >
                            <Star size={22} fill={n <= rating ? "currentColor" : "none"} className={n <= rating ? "text-[#c6a15b]" : "text-[#d9b8c4]"} />
                          </button>
                        ))}
                        <span className="ml-2 text-xs text-[#806e77]">{rating} / 5</span>
                      </div>
                    </div>

                    <label className="block text-xs font-semibold tracking-wide text-[#493841]">
                      YOUR REVIEW
                      <textarea
                        rows={4}
                        maxLength={2000}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share what you loved about this gift..."
                        className="mt-2 w-full border border-[#ead7df] p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                      />
                    </label>

                    {reviewError && <p role="alert" className="text-xs text-red-700">{reviewError}</p>}
                    {reviewNotice && <p role="status" className="text-xs text-emerald-700">{reviewNotice}</p>}

                    <button
                      type="submit"
                      disabled={reviewBusy}
                      className="w-full bg-[#b85c7a] px-5 py-3 text-xs tracking-widest text-white hover:bg-[#984762] disabled:opacity-50"
                    >
                      {reviewBusy ? "SUBMITTING…" : "SUBMIT REVIEW"}
                    </button>
                  </form>
                ) : (
                  <div className="mt-4 space-y-3 text-sm text-[#806e77]">
                    <p>Please sign in to share your rating and review.</p>
                    <Link href="/account" className="inline-block bg-[#b85c7a] px-5 py-3 text-xs tracking-widest text-white hover:bg-[#984762]">
                      SIGN IN TO REVIEW
                    </Link>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {reviews.length ? (
                reviews.map((r) => (
                  <article key={r._id} className="border border-[#f0dfe6] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-[#30232a]">{r.user?.name || "Verified Customer"}</p>
                        <div className="mt-1">
                          <Stars value={r.rating} size={14} />
                        </div>
                      </div>
                      <span className="text-xs text-[#806e77]">
                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}
                      </span>
                    </div>
                    {r.comment && <p className="mt-3 text-sm leading-6 text-[#57464f]">{r.comment}</p>}
                  </article>
                ))
              ) : (
                <div className="border border-[#f0dfe6] bg-white p-10 text-center text-sm text-[#806e77]">
                  No reviews yet. Be the first to review {product.name}!
                </div>
              )}
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-20 border-t border-[#f0dfe6] pt-12">
            <div className="eyebrow">SIMILAR GIFTS</div>
            <h2 className="mt-2 font-serif text-3xl">You may also love</h2>
            <div className="mt-7 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-5">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
