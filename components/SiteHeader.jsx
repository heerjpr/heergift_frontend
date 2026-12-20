import Link from "next/link";
import { Heart, Search, ShoppingBag, UserRound } from "lucide-react";

const navItems = [
  ["Home", "/"],
  ["Shop All", "/shop"],
  ["By Occasion", "/shop?filter=occasion"],
  ["Personalized Gifts", "/shop?filter=personalized"],
  ["Customize a Box", "/customize"]
];

export default function SiteHeader() {
  return (
    <>
      <div className="bg-[#30232a] px-4 py-2 text-center text-[10px] tracking-[.18em] text-white sm:text-xs">
        A LITTLE JOY, BEAUTIFULLY WRAPPED — FREE SHIPPING ON SELECT HAMPERS
      </div>
      <header className="sticky top-0 z-30 border-b border-[#f1e3e8] bg-[#fff9fb]/95 backdrop-blur">
        <div className="container flex h-[76px] items-center justify-between gap-5">
          <Link href="/" className="text-2xl font-semibold tracking-[.12em] text-[#30232a]">
            GIFTORA<span className="text-[#c6a15b]">.</span>
            <span className="mt-1 block text-[8px] font-normal tracking-[.34em] text-[#806e77]">GIFTS WITH MEANING</span>
          </Link>
          <nav className="hidden items-center gap-7 lg:flex">
            {navItems.map(([label, href]) => (
              <Link key={label} href={href} className="text-xs text-[#57464f] transition hover:text-[#b85c7a]">{label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-4 text-[#493841]">
            <button aria-label="Search" className="transition hover:text-[#b85c7a]"><Search size={18} /></button>
            <Link aria-label="Account" href="/account"><UserRound size={18} /></Link>
            <Link aria-label="Wishlist" href="/wishlist"><Heart size={18} /></Link>
            <Link aria-label="Shopping bag" href="/cart" className="relative"><ShoppingBag size={18} /></Link>
          </div>
        </div>
      </header>
    </>
  );
}
