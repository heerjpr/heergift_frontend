"use client";
import {api,productView} from "@/lib/catalog";
import {customer,cartPayload,json,validId} from "@/lib/shopping";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const StoreContext = createContext(null);
const read = (key) => {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
};

const selectionKey = (selections = []) =>
  [...selections]
    .map((s) => `${s.product}:${s.variant || ""}:${s.quantity}`)
    .sort()
    .join(",");

const cartKey = (productId, variant = null, customization = {}) =>
  JSON.stringify([
    productId,
    variant || null,
    customization.occasion || "",
    customization.name || "",
    customization.message || "",
    selectionKey(customization.selections)
  ]);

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
        const detailCache=new Map();
        const getDetail=async(slug)=>{if(!detailCache.has(slug))detailCache.set(slug,(await api('/products/'+slug)).data);return detailCache.get(slug);};
        const restored=await Promise.all(remote.data.map(async i=>{
          const p=map.get(i.product);
          if(!p)throw Error("A saved cart product is unavailable; cart sync paused.");
          const detail=await getDetail(p.slug);
          const v=detail.variants.find(v=>v._id===i.variant);
          const view=productView(detail);
          let selectionsTotal=0;
          const hydratedSelections=[];
          for(const s of i.customization?.selections||[]){
            const sp=map.get(s.product);
            let selUnitPrice=0,selName=s.name||'Gift item';
            if(sp){
              const sd=await getDetail(sp.slug);
              const sv=s.variant?sd.variants.find(x=>x._id===s.variant):null;
              selUnitPrice=sv?sv.price:(sd.salePrice??sd.price);
              selName=sv?`${sd.name} (${sv.name})`:sd.name;
            }
            selectionsTotal+=selUnitPrice*s.quantity;
            hydratedSelections.push({product:s.product,variant:s.variant||null,quantity:s.quantity,name:selName,unitPrice:selUnitPrice});
          }
          const basePaise=v?v.price:(detail.salePrice??detail.price);
          const customization={
            ...(i.customization?.occasion?{occasion:i.customization.occasion}:{}),
            name:i.customization?.recipientName||'',
            message:i.customization?.message||'',
            ...(hydratedSelections.length?{selections:hydratedSelections}:{})
          };
          return {
            ...view,
            variant:i.variant||null,
            price:(basePaise+selectionsTotal)/100,
            quantity:i.quantity,
            customization,
            key:cartKey(i.product,i.variant||null,customization)
          };
        }));
        const guest=c.filter(i=>validId(i.id));c=[...restored.filter(Boolean),...guest.filter(i=>!restored.some(r=>r?.key===i.key))];w=[...new Map([...saved.data.map(p=>productView(p)),...w.filter(p=>validId(p.id))].map(p=>[p.id,p])).values()];
      }catch(e){if(live)setSyncError(e.message);if(live){setCart(c);setWishlist(w);setReady(true);}return;}}
      if(live){setAccount(a);setCart(c);setWishlist(w);setReady(true);}
    })();return()=>{live=false};
  }, []);
  useEffect(()=>{if(!ready)return;if(!account){localStorage.setItem('giftora-cart',JSON.stringify(cart));localStorage.setItem('giftora-wishlist',JSON.stringify(wishlist));return;}const timer=setTimeout(async()=>{try{await api('/customer/cart',json('PUT',{items:cartPayload(cart)}));await api('/customer/wishlist',json('PUT',{products:wishlist.map(p=>p.id)}));localStorage.removeItem('giftora-cart');localStorage.removeItem('giftora-wishlist');setSyncError('');}catch(e){setSyncError(e.message);}},350);return()=>clearTimeout(timer);},[ready,account,cart,wishlist]);
  const clearCart = useCallback(() => setCart([]), []);
  const logout = useCallback(async () => {
    try {
      await api('/auth/customer/logout', json('POST', {}));
    } catch {}
    setAccount(null);
    setSyncError('');
    setCart(read('giftora-cart'));
    setWishlist(read('giftora-wishlist'));
  }, []);
  const addToCart = useCallback((product, quantity = 1, customization = {}) => {
    setCart((current) => {
      if(!validId(product.id))return current;
      const key=cartKey(product.id,product.variant||null,customization);
      const existing = current.find((item) => item.key === key);
      if (existing) return current.map((item) => item.key === key ? { ...item, quantity: Math.min(99,item.quantity + quantity) } : item);
      return [...current, { key, variant:product.variant||null, id: product.id, slug: product.slug, name: product.name, price: product.price, image: product.image, quantity, customization }];
    });
  }, []);
  const updateQuantity = useCallback((key, quantity) => setCart((current) => current.map((item) => item.key === key ? { ...item, quantity: Math.min(99,Math.max(1, quantity)) } : item)), []);
  const removeFromCart = useCallback((key) => setCart((current) => current.filter((item) => item.key !== key)), []);
  const toggleWishlist = useCallback((product) => validId(product.id) && setWishlist((current) => current.some((item) => item.id === product.id) ? current.filter((item) => item.id !== product.id) : [...current, product]), []);
  const moveToCart = useCallback((product) => { addToCart(product); setWishlist((current) => current.filter((item) => item.id !== product.id)); }, [addToCart]);
  const value = useMemo(() => ({ account, setAccount, logout, ready, syncError, clearCart, cart, wishlist, addToCart, updateQuantity, removeFromCart, toggleWishlist, moveToCart }), [account, logout, ready, syncError, clearCart, cart, wishlist, addToCart, updateQuantity, removeFromCart, toggleWishlist, moveToCart]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
export const useStore = () => {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
};
