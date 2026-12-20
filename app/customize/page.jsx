"use client";
import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const choices = ["Sweet treats","Self-care essentials","Keepsake accessories","Stationery","Personal note card"];
export default function CustomizePage() {
  const [selected,setSelected] = useState([]);
  const [note,setNote] = useState("");
  const [occasion,setOccasion] = useState("Birthday");
  const toggle = (v)=>setSelected((s)=>s.includes(v)?s.filter((x)=>x!==v):[...s,v]);
  return <><SiteHeader/><main className="container min-h-[60vh] py-14"><div className="mx-auto max-w-3xl text-center"><div className="eyebrow">A GIFT THAT FEELS LIKE YOU</div><h1 className="mt-3 font-serif text-5xl">Build your own gift box.</h1><p className="mt-4 text-sm leading-7 text-[#806e77]">Choose the little details that make your surprise feel personal.</p></div><div className="mx-auto mt-10 max-w-3xl bg-white p-6 sm:p-9"><label className="block text-xs">WHAT ARE WE CELEBRATING?<select value={occasion} onChange={(e)=>setOccasion(e.target.value)} className="mt-2 w-full border border-[#ead7df] bg-white p-3 text-sm"><option>Birthday</option><option>Anniversary</option><option>Thank You</option><option>Just Because</option><option>Festive</option></select></label><h2 className="mt-8 font-serif text-2xl">Pick your box ingredients</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{choices.map((v)=><label key={v} className="flex cursor-pointer items-center gap-3 border border-[#ead7df] p-4 text-sm"><input type="checkbox" checked={selected.includes(v)} onChange={()=>toggle(v)} className="size-4 accent-[#b85c7a]"/>{v}</label>)}</div><label className="mt-8 block text-xs">A MESSAGE TO INCLUDE<textarea value={note} onChange={(e)=>setNote(e.target.value)} rows={3} maxLength={180} placeholder="Write something thoughtful..." className="mt-2 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"/></label><div className="mt-7 border-t border-[#f0dfe6] pt-5"><p className="text-sm text-[#806e77]">Your selection: {selected.length} items · Occasion: {occasion}</p><p className="mt-2 text-xs text-[#806e77]">This is a customization preview. Pricing, inventory and saving a custom hamper will be enabled when the product builder API is connected.</p><button type="button" onClick={()=>alert("Your gift box selection is previewed. Backend integration is required to save or purchase it.")} className="mt-5 bg-[#b85c7a] px-7 py-4 text-xs tracking-widest text-white">PREVIEW MY GIFT BOX</button></div></div></main><SiteFooter/></>;
}
