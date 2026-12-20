"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/catalog";

export default function HomeBannerSlider() {
  const [banners, setBanners] = useState([]);
  const [index, setIndex] = useState(0);
  const touchStartX = useRef(null);

  useEffect(() => {
    let live = true;
    api("/banners")
      .then((r) => {
        if (live) setBanners(r.data || []);
      })
      .catch(() => {
        if (live) setBanners([]);
      });
    return () => {
      live = false;
    };
  }, []);

  const count = banners.length;
  const activeIndex = count ? index % count : 0;

  useEffect(() => {
    if (count <= 1) return;
    const timer = setTimeout(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 4000);
    return () => clearTimeout(timer);
  }, [count, activeIndex]);

  if (!count) return null;

  return (
    <section
      aria-label="Featured banners"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current == null || count <= 1) return;
        const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) > 40) {
          setIndex(delta < 0 ? (activeIndex + 1) % count : (activeIndex - 1 + count) % count);
        }
      }}
      className="relative w-full overflow-hidden bg-[#f7dce5]"
    >
      <div
        className="flex transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {banners.map((banner, i) => {
          const desktopUrl = banner.image?.url;
          const mobileUrl = banner.mobileImage?.url || desktopUrl;
          const href = banner.link || "/shop";
          return (
            <div key={banner._id || i} className="relative w-full shrink-0">
              <div className="relative hidden aspect-[16/6] min-h-[340px] max-h-[540px] w-full md:block">
                <Image
                  src={desktopUrl}
                  alt={banner.image?.alt || banner.title || "Promotional banner"}
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  className="object-cover"
                />
              </div>

              <div className="relative block aspect-[4/5] min-h-[320px] max-h-[520px] w-full md:hidden">
                <Image
                  src={mobileUrl}
                  alt={banner.mobileImage?.alt || banner.image?.alt || banner.title || "Promotional banner"}
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  className="object-cover"
                />
              </div>

              {(banner.title || banner.subtitle || banner.link) && (
                <>
                  {(banner.title || banner.subtitle) && (
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                  )}

                  <div className="container absolute inset-x-0 bottom-8 z-10 flex flex-wrap items-end justify-between gap-4 text-white sm:bottom-10">
                    <div className="max-w-xl">
                      {banner.title && <h2 className="font-serif text-3xl leading-tight sm:text-5xl">{banner.title}</h2>}
                      {banner.subtitle && <p className="mt-2 text-sm text-white/90 sm:text-base">{banner.subtitle}</p>}
                      {banner.link && (
                        <Link
                          href={href}
                          className="mt-4 inline-flex items-center gap-2 bg-[#b85c7a] px-6 py-3 text-xs tracking-[.14em] text-white transition hover:bg-[#984762]"
                        >
                          EXPLORE <ArrowUpRight size={14} />
                        </Link>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() => setIndex((activeIndex - 1 + count) % count)}
            className="absolute left-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#30232a] shadow hover:bg-white sm:left-5"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => setIndex((activeIndex + 1) % count)}
            className="absolute right-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#30232a] shadow hover:bg-white sm:right-5"
          >
            <ChevronRight size={18} />
          </button>
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-2">
            {banners.map((b, i) => (
              <button
                key={b._id || i}
                type="button"
                aria-label={`Go to banner ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all ${i === activeIndex ? "w-6 bg-white" : "w-2 bg-white/55"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
