"use client";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ProductCard from "@/components/ProductCard";
import {api,productView} from "@/lib/catalog";
import { Search, SlidersHorizontal } from "lucide-react";

export default function ShopPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [maxPrice, setMaxPrice] = useState("3000");
  const [cats,setCats]=useState([]),[filtered,setFiltered]=useState([]),[error,setError]=useState(''),[page,setPage]=useState(1),[pages,setPages]=useState(1);
  useEffect(()=>{api('/categories?limit=100').then(r=>setCats(r.data)).catch(e=>setError(e.message));},[]);
  useEffect(()=>{let live=true;setError('');const q=new URLSearchParams({page:String(page),sort:({low:'price-asc',high:'price-desc',name:'name',featured:'featured'})[sort]});if(search)q.set('search',search);if(category!=='All')q.set('category',category);if(maxPrice!=='3000')q.set('maxPrice',String(Number(maxPrice)*100));api('/products?'+q).then(r=>{if(live){setFiltered(r.data.map(p=>productView(p,cats)));setPages(r.pagination.pages);}}).catch(e=>{if(live){setError(e.message);setFiltered([]);}});return()=>{live=false};},[search,category,sort,maxPrice,page,cats]);
  useEffect(()=>setPage(1),[search,category,sort,maxPrice]);
  return <><SiteHeader /><main className="container py-12">
    <div className="text-center"><div className="eyebrow">THE HEERGIFT COLLECTION</div><h1 className="mt-3 font-serif text-5xl">Find their kind of lovely.</h1><p className="mt-4 text-sm text-[#806e77]">Thoughtful hampers for every person, moment and reason.</p></div>
    <div className="mt-10 grid gap-8 lg:grid-cols-[220px_1fr]">
      <aside className="h-fit border border-[#f0dfe6] bg-white p-5">
        <div className="flex items-center gap-2 font-serif text-xl"><SlidersHorizontal size={17}/> Refine your search</div>
        <label className="mt-6 block text-xs font-semibold tracking-wide">OCCASION</label>
        <div className="mt-3 grid gap-3 text-sm text-[#806e77]">{[{_id:"All",name:"All"},...cats].map((item) => <label key={item._id} className="flex items-center gap-2"><input type="radio" name="category" checked={category===item._id} onChange={() => setCategory(item._id)} className="accent-[#b85c7a]"/>{item.name}</label>)}</div>
        <label className="mt-7 block text-xs font-semibold tracking-wide" htmlFor="maxPrice">MAXIMUM PRICE</label>
        <select id="maxPrice" value={maxPrice} onChange={(e)=>setMaxPrice(e.target.value)} className="mt-3 w-full border border-[#ead7df] bg-white p-3 text-sm"><option value="1000">Under ₹1,000</option><option value="1500">Under ₹1,500</option><option value="2000">Under ₹2,000</option><option value="3000">Any price</option></select>
        <button onClick={()=>{setCategory("All");setMaxPrice("3000");setSearch("");setSort("featured");}} className="mt-5 text-xs text-[#b85c7a] underline">Clear all filters</button>
      </aside>
      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#806e77]">{filtered.length} thoughtful finds</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex items-center gap-2 border border-[#ead7df] bg-white px-3"><Search size={16} className="text-[#806e77]"/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search gifts..." className="w-full py-3 text-sm outline-none sm:w-44"/></div>
            <select value={sort} onChange={(e)=>setSort(e.target.value)} className="border border-[#ead7df] bg-white px-3 py-3 text-sm"><option value="featured">Sort: Featured</option><option value="low">Price: Low to high</option><option value="high">Price: High to low</option><option value="name">Name</option></select>
          </div>
        </div>
        {filtered.length ? <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6">{filtered.map((p)=><ProductCard key={p.id} product={p}/>)}</div> : <div className="mt-12 bg-white p-12 text-center"><h2 className="font-serif text-2xl">No gifts found</h2><p className="mt-2 text-sm text-[#806e77]">Try another search or clear your filters.</p></div>}
        {error&&<p role="alert">{error}</p>}<div className="mt-5 flex gap-4"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} / {Math.max(1,pages)}</span><button disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>Next</button></div>
      </section>
    </div>
  </main><SiteFooter/></>;
}
