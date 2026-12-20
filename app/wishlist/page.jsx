"use client";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ProductCard from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";

export default function WishlistPage() {
  const { wishlist } = useStore();
  return <><SiteHeader/><main className="container min-h-[55vh] py-12"><div className="eyebrow">SAVED WITH LOVE</div><h1 className="mt-3 font-serif text-4xl">Your Wishlist</h1>{wishlist.length?<div className="mt-9 grid grid-cols-2 gap-5 md:grid-cols-3">{wishlist.map((p)=><ProductCard key={p.id} product={p}/>)}</div>:<div className="mt-10 bg-white px-6 py-16 text-center"><div className="text-4xl">♡</div><h2 className="mt-4 font-serif text-2xl">Nothing saved just yet.</h2><p className="mt-2 text-sm text-[#806e77]">Tap the heart on gifts you would love to come back to.</p><Link href="/shop" className="mt-7 inline-block bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white">DISCOVER GIFTS</Link></div>}</main><SiteFooter/></>;
}
