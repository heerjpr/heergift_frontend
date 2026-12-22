import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PolicyPage({ title, intro, sections }) {
  return <><SiteHeader/><main className="container min-h-[55vh] py-14"><div className="mx-auto max-w-3xl"><div className="eyebrow">HEERGIFT COLLECTION INFORMATION</div><h1 className="mt-3 font-serif text-5xl">{title}</h1><p className="mt-5 text-sm leading-7 text-[#806e77]">{intro}</p><p className="mt-3 text-xs text-[#a18d96]">Template content — review and replace with your approved business policy before publishing.</p><div className="mt-10 grid gap-8">{sections.map(([heading,body])=><section key={heading}><h2 className="font-serif text-2xl">{heading}</h2><p className="mt-3 text-sm leading-7 text-[#806e77]">{body}</p></section>)}</div></div></main><SiteFooter/></>;
}
