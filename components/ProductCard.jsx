"use client";
import Image from "next/image";
import Link from "next/link";
import { Heart, ArrowUpRight } from "lucide-react";
import { imageUrl, money } from "@/lib/products";
import { useStore } from "@/context/StoreContext";

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist } = useStore();
  const saved = wishlist.some((item) => item.id === product.id);
  return (
    <article className="group">
      <div className="relative aspect-[4/4.5] overflow-hidden bg-[#f7dce5]">
        <Link href={`/product/${product.slug}`} aria-label={`View ${product.name}`}>
          <Image src={imageUrl(product.image)} alt={product.name} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105" />
        </Link>
        <span className="absolute left-3 top-3 bg-[#fff9fb] px-3 py-2 text-[9px] tracking-[.12em]">{product.badge.toUpperCase()}</span>
        <button onClick={() => toggleWishlist(product)} aria-label={saved ? "Remove from wishlist" : "Add to wishlist"} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/95 text-[#b85c7a]">
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="flex items-start justify-between gap-3 pt-4">
        <div><Link href={`/product/${product.slug}`} className="font-serif text-sm md:text-xl hover:text-[#b85c7a]">{(product.name?.length ?? 0) > 70
          ? `${product.name.slice(0, 65)}...`
          : product.name}</Link><div className="mt-2 flex gap-2 text-sm"><span>{money(product.price)}</span>{product.compareAt > product.price && <span className="text-[#a18d96] line-through">{money(product.compareAt)}</span>}</div></div>
        <Link href={`/product/${product.slug}`} aria-label={`Explore ${product.name}`} className="mt-1 text-[#b85c7a]"><ArrowUpRight size={20} /></Link>
      </div>
    </article>
  );
}
