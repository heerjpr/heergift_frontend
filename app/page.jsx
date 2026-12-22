import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Gift, Heart, PackageCheck, Sparkles } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import HomeBannerSlider from "@/components/HomeBannerSlider";

const occasions = [
  { name: "Birthday", note: "Make their day brighter", image: "photo-1513883049090-d0b7439799bf" },
  { name: "Anniversary", note: "Celebrate your story", image: "photo-1518895949257-7621c3c786d7" },
  { name: "Thank You", note: "A thoughtful little gesture", image: "photo-1549465220-1a8b9238cd48" },
  { name: "Just Because", note: "Surprise them today", image: "photo-1513201099705-a9746e1e201f" }
];

const products = [
  { name: "The Blush Celebration Box", price: "₹1,499", tag: "Bestseller", image: "photo-1549465220-1a8b9238cd48" },
  { name: "Sweet Moments Hamper", price: "₹1,899", tag: "Customer favourite", image: "photo-1513201099705-a9746e1e201f" },
  { name: "The Little Luxury Edit", price: "₹2,299", tag: "New arrival", image: "photo-1513883049090-d0b7439799bf" }
];

function Photo({ id, alt, className = "" }) {
  return (
    <Image
      src={`https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, 33vw"
      className={`object-cover ${className}`}
    />
  );
}

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <HomeBannerSlider />
        <section className="container grid min-h-[570px] items-center gap-10 py-14 lg:grid-cols-[.95fr_1.05fr] lg:py-20">
          <div className="max-w-xl">
            <div className="eyebrow flex items-center gap-3"><span className="gold-line" /> THE ART OF GIVING</div>
            <h1 className="mt-6 font-serif text-5xl leading-[1.12] tracking-[-.04em] sm:text-6xl">Make Every Moment <span className="italic text-[#b85c7a]">Unforgettable.</span></h1>
            <p className="mt-6 max-w-md text-base leading-8 text-[#806e77]">Thoughtfully Curated Gifts, Beautifully Wrapped with Love.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/shop" className="inline-flex items-center gap-3 bg-[#b85c7a] px-7 py-4 text-xs tracking-[.14em] text-white transition hover:bg-[#984762]">SHOP NOW <ArrowUpRight size={15} /></Link>
              <Link href="/customize" className="inline-flex items-center gap-3 border border-[#d9b8c4] px-7 py-4 text-xs tracking-[.12em] text-[#493841] transition hover:bg-[#f7dce5]">CUSTOMIZE YOUR GIFT</Link>
            </div>
            <div className="mt-12 flex flex-wrap gap-7 text-xs text-[#806e77]">
              <span className="flex items-center gap-2"><Gift size={16} className="text-[#c6a15b]" /> Thoughtfully curated</span>
              <span className="flex items-center gap-2"><PackageCheck size={16} className="text-[#c6a15b]" /> Beautifully packed</span>
            </div>
          </div>
          <div className="relative min-h-[390px] overflow-hidden bg-[#f7dce5] sm:min-h-[500px]">
            <Photo id="photo-1549465220-1a8b9238cd48" alt="Elegant gift hamper wrapped with a ribbon" />
            <div className="absolute bottom-5 left-5 bg-[#fff9fb]/95 px-5 py-4 shadow-lg">
              <div className="eyebrow">MADE TO MAKE THEM SMILE</div>
              <p className="mt-1 font-serif text-xl italic">A gift, with a little more heart.</p>
            </div>
          </div>
        </section>

        <section className="bg-white py-16 sm:py-20">
          <div className="container">
            <div className="text-center"><div className="eyebrow">FIND THE PERFECT SURPRISE</div><h2 className="mt-3 font-serif text-4xl">Shop by Occasion</h2><p className="mt-3 text-sm text-[#806e77]">For the milestones, the memories and everything in between.</p></div>
            <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
              {occasions.map((item) => (
                <Link href="/shop" key={item.name} className="group">
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#f7dce5]"><Photo id={item.image} alt={`${item.name} gift inspiration`} className="transition duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-black/10 transition group-hover:bg-black/20" /></div>
                  <h3 className="mt-4 font-serif text-xl">{item.name}</h3><p className="mt-1 text-xs text-[#806e77]">{item.note}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="container py-20">
          <div className="flex flex-wrap items-end justify-between gap-5"><div><div className="eyebrow">LOVED FOR A REASON</div><h2 className="mt-3 font-serif text-4xl">Bestselling Hampers</h2></div><Link href="/shop" className="text-xs tracking-[.12em] text-[#b85c7a]">VIEW ALL PRODUCTS ↗</Link></div>
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <article key={product.name} className="group">
                <div className="relative aspect-[4/4.5] overflow-hidden bg-[#f7dce5]"><Photo id={product.image} alt={product.name} className="transition duration-700 group-hover:scale-105" /><span className="absolute left-4 top-4 bg-[#fff9fb] px-3 py-2 text-[9px] tracking-[.12em]">{product.tag.toUpperCase()}</span><button aria-label={`Save ${product.name}`} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/90"><Heart size={16} /></button></div>
                <div className="flex items-start justify-between gap-4 pt-4"><div><h3 className="font-serif text-xl">{product.name}</h3><p className="mt-2 text-sm text-[#806e77]">{product.price}</p></div><Link href="/shop" aria-label={`Explore ${product.name}`} className="mt-1 text-[#b85c7a]"><ArrowUpRight size={20} /></Link></div>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-[#f7dce5]">
          <div className="container grid items-center gap-10 py-16 md:grid-cols-2 md:py-20">
            <div className="relative min-h-[320px] overflow-hidden bg-white"><Photo id="photo-1513201099705-a9746e1e201f" alt="Gift box and thoughtful gifting details" /></div>
            <div className="max-w-lg"><div className="eyebrow flex items-center gap-3"><Sparkles size={15} /> YOUR GIFT, YOUR WAY</div><h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">A little box. A lot of <span className="italic text-[#b85c7a]">you.</span></h2><p className="mt-5 text-sm leading-7 text-[#806e77]">Choose the treats, keepsakes and finishing touches that make your gift feel truly personal.</p><Link href="/customize" className="mt-8 inline-flex items-center gap-3 bg-[#30232a] px-7 py-4 text-xs tracking-[.14em] text-white transition hover:bg-[#b85c7a]">CREATE YOUR GIFT BOX <ArrowUpRight size={15} /></Link></div>
          </div>
        </section>

        <section className="container py-20 text-center">
          <div className="eyebrow">A NOTE FROM US</div><h2 className="mt-3 font-serif text-4xl">The joy is in the details.</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#806e77]">From the first thoughtful pick to the final ribbon, every Heergift Collection hamper is designed to make giving feel special.</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
