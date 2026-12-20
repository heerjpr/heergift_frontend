"use client";
import {api} from "@/lib/catalog";
import {json} from "@/lib/shopping";
import { useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default function AccountPage() {
  const [mode,setMode] = useState("login");
  const [notice,setNotice] = useState("");
  const submit=async(e)=>{e.preventDefault();if(mode==="forgot")return setNotice("Password reset is not available yet.");const data=Object.fromEntries(new FormData(e.currentTarget));try{await api("/auth/customer/"+mode,json("POST",data));window.location.href="/checkout";}catch(e){setNotice(e.message);}};
  return <><SiteHeader/><main className="container min-h-[60vh] py-16"><div className="mx-auto max-w-md bg-white p-7 sm:p-9"><div className="text-center"><div className="eyebrow">WELCOME TO GIFTORA</div><h1 className="mt-3 font-serif text-4xl">{mode==="register"?"Create account":mode==="forgot"?"Reset password":"Sign in"}</h1><p className="mt-3 text-sm text-[#806e77]">Keep your favourite gifts and orders together.</p></div><form onSubmit={submit} className="mt-8 grid gap-4">{mode==="register"&&<label className="text-xs">Full name<input required name="name" className="mt-2 w-full border border-[#ead7df] p-3 text-sm"/></label>}<label className="text-xs">Email address<input required name="email" type="email" className="mt-2 w-full border border-[#ead7df] p-3 text-sm"/></label>{mode!=="forgot"&&<label className="text-xs">Password<input required name="password" minLength={mode==="register"?12:1} type="password" className="mt-2 w-full border border-[#ead7df] p-3 text-sm"/></label>}<button className="mt-2 bg-[#b85c7a] py-4 text-xs tracking-widest text-white">{mode==="register"?"CREATE ACCOUNT":mode==="forgot"?"SEND RESET LINK":"SIGN IN"}</button></form>{notice&&<p role="status" className="mt-4 bg-[#f7dce5] p-3 text-xs leading-5">{notice}</p>}<div className="mt-6 flex flex-wrap justify-between gap-3 text-xs text-[#b85c7a]"><button onClick={()=>{setMode(mode==="login"?"register":"login");setNotice("");}}>{mode==="register"?"Already have an account? Sign in":"Create an account"}</button><button onClick={()=>{setMode(mode==="forgot"?"login":"forgot");setNotice("");}}>{mode==="forgot"?"Back to sign in":"Forgot password?"}</button></div><Link href="/shop" className="mt-7 block text-center text-xs text-[#806e77] underline">Continue shopping as guest</Link></div></main><SiteFooter/></>;
}
