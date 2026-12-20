"use client";
import {api,productView} from "@/lib/catalog";
import {customer,cartPayload,json,validId} from "@/lib/shopping";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

const StoreContext = createContext(null);
const read = (key) => {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
};

export function StoreProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [ready, setReady] = useState(false);
  const [account,setAccount]=useState(null);
  const [syncError,setSyncError]=useState("");

  useEffect(() => {
    let live=true;
    (async()=>{let c=read("giftora-cart"),w=read("giftora-wishlist");const a=await customer();
      if(a){try{const [remote, saved]=await Promise.all([api('/customer/cart'),api('/customer/wishlist')]);
        const products=await api('/products?limit=100');const map=new Map(products.data.map(p=>[p._id,p]));
        const restored=await Promise.all(remote.data.map(async i=>{const p=map.get(i.product);if(!p)throw Error("A saved cart product is unavailable; cart sync paused.");const detail=(await api('/products/'+p.slug)).data;const v=detail.variants.find(v=>v._id===i.variant);const view=productView(detail);return {...view,variant:i.variant||null,price:v?v.price/100:view.price,quantity:i.quantity,customization:{name:i.customization?.recipientName,message:i.customization?.message},key:JSON.stringify([i.product,i.variant||null,i.customization?.recipientName||'',i.customization?.message||''])};}));
        const guest=c.filter(i=>validId(i.id));c=[...restored.filter(Boolean),...guest.filter(i=>!restored.some(r=>r?.key===i.key))];w=[...new Map([...saved.data.map(p=>productView(p)),...w.filter(p=>validId(p.id))].map(p=>[p.id,p])).values()];
      }catch(e){if(live)setSyncError(e.message);if(live){setCart(c);setWishlist(w);setReady(true);}return;}}
      if(live){setAccount(a);setCart(c);setWishlist(w);setReady(true);}
    })();return()=>{live=false};
  }, []);
  useEffect(()=>{if(!ready)return;if(!account){localStorage.setItem('giftora-cart',JSON.stringify(cart));localStorage.setItem('giftora-wishlist',JSON.stringify(wishlist));return;}const timer=setTimeout(async()=>{try{await api('/customer/cart',json('PUT',{items:cartPayload(cart)}));await api('/customer/wishlist',json('PUT',{products:wishlist.map(p=>p.id)}));localStorage.removeItem('giftora-cart');localStorage.removeItem('giftora-wishlist');setSyncError('');}catch(e){setSyncError(e.message);}},350);return()=>clearTimeout(timer);},[ready,account,cart,wishlist]);
  const clearCart=()=>setCart([]);
  const addToCart = (product, quantity = 1, customization = {}) => {
    setCart((current) => {
      if(!validId(product.id))return current;
      const key=JSON.stringify([product.id,product.variant||null,customization.name||"",customization.message||""]);
      const existing = current.find((item) => item.key === key);
      if (existing) return current.map((item) => item.key === key ? { ...item, quantity: Math.min(99,item.quantity + quantity) } : item);
      return [...current, { key, variant:product.variant||null, id: product.id, slug: product.slug, name: product.name, price: product.price, image: product.image, quantity, customization }];
    });
  };
  const updateQuantity = (key, quantity) => setCart((current) => current.map((item) => item.key === key ? { ...item, quantity: Math.min(99,Math.max(1, quantity)) } : item));
  const removeFromCart = (key) => setCart((current) => current.filter((item) => item.key !== key));
  const toggleWishlist = (product) => validId(product.id) && setWishlist((current) => current.some((item) => item.id === product.id) ? current.filter((item) => item.id !== product.id) : [...current, product]);
  const moveToCart = (product) => { addToCart(product); setWishlist((current) => current.filter((item) => item.id !== product.id)); };
  const value = useMemo(() => ({ account, ready, syncError, clearCart, cart, wishlist, addToCart, updateQuantity, removeFromCart, toggleWishlist, moveToCart }), [account,ready,syncError,cart, wishlist]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
export const useStore = () => {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
};
