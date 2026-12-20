"use client";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { useStore } from "@/context/StoreContext";
import { money, imageUrl } from "@/lib/products";

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart } = useStore();
  const subtotal = cart.reduce((sum,item)=>sum+item.price*item.quantity,0);
  return <><SiteHeader/><main className="container min-h-[55vh] py-12"><div className="eyebrow">YOUR SELECTION</div><h1 className="mt-3 font-serif text-4xl">Shopping Bag</h1>
    {!cart.length ? <div className="mt-10 bg-white px-6 py-16 text-center"><div className="text-4xl">♡</div><h2 className="mt-4 font-serif text-2xl">Your bag is waiting for a little joy.</h2><p className="mt-2 text-sm text-[#806e77]">Explore our thoughtful gift collection and find something lovely.</p><Link href="/shop" className="mt-7 inline-block bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white">EXPLORE GIFTS</Link></div> :
    <div className="mt-9 grid gap-8 lg:grid-cols-[1fr_340px]"><div className="grid content-start gap-4">{cart.map((item)=><article key={item.key} className="flex gap-4 border-b border-[#f0dfe6] pb-5"><div className="relative size-28 shrink-0 bg-[#f7dce5]"><Image src={imageUrl(item.image,350)} alt={item.name} fill sizes="112px" className="object-cover"/></div><div className="min-w-0 flex-1"><Link href={`/product/${item.slug}`} className="font-serif text-lg">{item.name}</Link><p className="mt-1 text-sm">{money(item.price)}</p>{(item.customization?.name||item.customization?.message)&&<p className="mt-2 text-xs text-[#806e77]">Personalization: {[item.customization.name,item.customization.message].filter(Boolean).join(" — ")}</p>}<div className="mt-3 flex items-center justify-between"><div className="flex items-center border border-[#ead7df]"><button onClick={()=>updateQuantity(item.key,item.quantity-1)} className="p-2"><Minus size={13}/></button><span className="min-w-7 text-center text-xs">{item.quantity}</span><button onClick={()=>updateQuantity(item.key,item.quantity+1)} className="p-2"><Plus size={13}/></button></div><button onClick={()=>removeFromCart(item.key)} className="flex items-center gap-1 text-xs text-[#b85c7a]"><Trash2 size={14}/> Remove</button></div></div></article>)}</div>
    <aside className="h-fit border border-[#f0dfe6] bg-white p-6"><h2 className="font-serif text-2xl">Order summary</h2><div className="mt-6 flex justify-between text-sm"><span className="text-[#806e77]">Subtotal</span><span>{money(subtotal)}</span></div><div className="mt-3 flex justify-between text-sm"><span className="text-[#806e77]">Shipping</span><span>Calculated at checkout</span></div><div className="my-5 border-t border-[#f0dfe6]"/><div className="flex justify-between font-semibold"><span>Total</span><span>{money(subtotal)}</span></div><p className="mt-2 text-[11px] text-[#806e77]">Final shipping and applicable taxes are confirmed at checkout.</p><Link href="/checkout" className="mt-6 block bg-[#b85c7a] py-4 text-center text-xs tracking-widest text-white">PROCEED TO CHECKOUT</Link><Link href="/shop" className="mt-4 block text-center text-xs text-[#b85c7a] underline">Continue shopping</Link></aside></div>}
  </main><SiteFooter/></>;
}
