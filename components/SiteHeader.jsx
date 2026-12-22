"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Heart, LogOut, Search, ShoppingBag, UserRound } from "lucide-react";
import { useStore } from "@/context/StoreContext";

const navItems = [
  ["Home", "/"],
  ["Shop All", "/shop"],
  ["By Occasion", "/shop?filter=occasion"],
  ["Personalized Gifts", "/shop?filter=personalized"],
  ["Customize a Box", "/customize"],
  ["Contact", "/contact"]
];

export default function SiteHeader() {
  const router = useRouter();
  const { account, cart, wishlist, logout } = useStore();
  const [loggingOut, setLoggingOut] = useState(false);

  const bagCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const firstName = account?.name?.trim()?.split(/\s+/)[0] || "";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      router.push("/");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <div className="bg-[#30232a] px-4 py-2 text-center text-[10px] tracking-[.18em] text-white sm:text-xs">
        A LITTLE JOY, BEAUTIFULLY WRAPPED — FREE SHIPPING ON SELECT HAMPERS
      </div>
      <header className="sticky top-0 z-30 border-b border-[#f1e3e8] bg-[#fff9fb]/95 backdrop-blur">
        <div className="container flex h-[76px] items-center justify-between gap-5">
          <Link href="/" className="shrink-0" aria-label="Heergift Collection Home">
            <Image
              src="/images/heergift-logo.png"
              alt="Heergift Collection"
              width={1728}
              height={417}
              priority
              className="h-9 w-auto object-contain sm:h-11 lg:h-12"
            />
          </Link>
          <nav className="hidden items-center gap-5 lg:flex xl:gap-7">
            {navItems.map(([label, href]) => (
              <Link key={label} href={href} className="whitespace-nowrap text-xs text-[#57464f] transition hover:text-[#b85c7a]">{label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-4 text-[#493841]">
            <Link href="/shop" aria-label="Search" className="transition hover:text-[#b85c7a]">
              <Search size={18} />
            </Link>
            {account ? (
              <div className="flex items-center gap-3">
                <Link
                  aria-label="Account"
                  href="/account"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#493841] transition hover:text-[#b85c7a]"
                >
                  <UserRound size={18} />
                  <span className="hidden sm:inline">{firstName || "Account"}</span>
                </Link>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  aria-label="Log out"
                  title="Log out"
                  className="inline-flex items-center gap-1 text-xs text-[#806e77] transition hover:text-[#b85c7a] disabled:opacity-50"
                >
                  <LogOut size={16} />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </div>
            ) : (
              <Link
                aria-label="Account / Sign in"
                href="/account"
                className="inline-flex items-center gap-1.5 text-xs text-[#493841] transition hover:text-[#b85c7a]"
              >
                <UserRound size={18} />
                <span className="hidden sm:inline">Sign in</span>
              </Link>
            )}
            <Link aria-label="Wishlist" href="/wishlist" className="relative transition hover:text-[#b85c7a]">
              <Heart size={18} />
              {wishlist.length > 0 && (
                <span className="absolute -right-2 -top-2 grid min-w-4 h-4 place-items-center rounded-full bg-[#b85c7a] px-1 text-[9px] font-medium text-white">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <Link aria-label="Shopping bag" href="/cart" className="relative transition hover:text-[#b85c7a]">
              <ShoppingBag size={18} />
              {bagCount > 0 && (
                <span className="absolute -right-2 -top-2 grid min-w-4 h-4 place-items-center rounded-full bg-[#30232a] px-1 text-[9px] font-medium text-white">
                  {bagCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
