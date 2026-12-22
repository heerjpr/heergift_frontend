import Link from "next/link";
import Image from "next/image";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";

export default function SiteFooter() {
  return (
    <footer className="mt-24 bg-[#30232a] text-white">
      <div className="container grid gap-12 py-16 md:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
        <div>
          <Link href="/" className="inline-block" aria-label="Heergift Collection Home">
            <Image
              src="/images/heergift-logo-light.png"
              alt="Heergift Collection"
              width={1728}
              height={417}
              className="h-12 w-auto object-contain sm:h-14"
            />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-7 text-white/65">Thoughtfully curated gifts, beautifully wrapped with love. Make every moment feel a little more special.</p>
          <div className="mt-5 flex gap-4 text-[#e8a0b5]"><Instagram size={18} /></div>
        </div>
        <div>
          <h3 className="text-xs tracking-[.18em] text-[#e8a0b5]">EXPLORE</h3>
          <div className="mt-5 grid gap-3 text-sm text-white/70">
            <Link href="/shop">Shop all</Link><Link href="/shop?filter=best-sellers">Bestsellers</Link><Link href="/customize">Create a gift box</Link>
          </div>
        </div>
        <div>
          <h3 className="text-xs tracking-[.18em] text-[#e8a0b5]">HELP</h3>
          <div className="mt-5 grid gap-3 text-sm text-white/70">
            <Link href="/contact">Contact us</Link><Link href="/shipping-policy">Shipping policy</Link><Link href="/return-refund-policy">Returns & refunds</Link><Link href="/terms-and-conditions">Terms & conditions</Link><Link href="/privacy-policy">Privacy policy</Link>
          </div>
        </div>
        <div>
          <h3 className="text-xs tracking-[.18em] text-[#e8a0b5]">GET IN TOUCH</h3>
          <div className="mt-5 grid gap-4 text-sm text-white/70">
            <p className="flex items-center gap-3"><Mail size={16} /> hello@heergiftcollection.com</p>
            <p className="flex items-center gap-3"><Phone size={16} /> +91 00000 00000</p>
            <p className="flex items-center gap-3"><MapPin size={16} /> New Delhi, Delhi – 110024, India</p>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-[11px] tracking-wide text-white/45">© {new Date().getFullYear()} Heergift Collection. All rights reserved.</div>
    </footer>
  );
}
