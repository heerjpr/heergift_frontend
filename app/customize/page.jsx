"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  Gift,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2
} from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { api } from "@/lib/catalog";
import { customerApi, json } from "@/lib/shopping";
import { imageUrl, money } from "@/lib/products";
import { useStore } from "@/context/StoreContext";

const DEFAULT_OCCASIONS = ["Birthday", "Anniversary", "Thank You", "Just Because", "Festive"];

function getStock(product, variantId) {
  if (!product) return 0;
  if (product.hasVariants) {
    const v = product.variants.find((x) => x._id === variantId);
    return v ? v.available : 0;
  }
  return product.available ?? 0;
}

function getPricePaise(product, variantId) {
  if (!product) return 0;
  if (product.hasVariants) {
    const v = product.variants.find((x) => x._id === variantId);
    return v ? v.price : product.effectivePrice;
  }
  return product.effectivePrice ?? product.price ?? 0;
}

function defaultVariantId(product) {
  if (!product?.hasVariants) return null;
  const inStock = product.variants.find((v) => v.available > 0);
  return (inStock || product.variants[0])?._id || null;
}

export default function CustomizePage() {
  const router = useRouter();
  const { account, ready, addToCart } = useStore();

  const [catalog, setCatalog] = useState({ occasions: DEFAULT_OCCASIONS, boxes: [], items: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [occasion, setOccasion] = useState("Birthday");
  const [baseProductId, setBaseProductId] = useState(null);
  const [baseVariantId, setBaseVariantId] = useState(null);
  const [picks, setPicks] = useState([]);
  const [variantChoices, setVariantChoices] = useState({});
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [savedBoxes, setSavedBoxes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const applyBuilderData = useCallback((data) => {
    setCatalog(data);
    const nextVarChoices = {};
    for (const item of data.items || []) {
      if (item.hasVariants) nextVarChoices[item._id] = defaultVariantId(item);
    }
    setVariantChoices(nextVarChoices);
    if (data.occasions?.length) setOccasion(data.occasions[0]);
    if (data.boxes?.length) {
      const preferred =
        data.boxes.find((b) => b.type === "customizable" && b.available > 0) ||
        data.boxes.find((b) => b.available > 0) ||
        data.boxes[0];
      setBaseProductId(preferred._id);
      setBaseVariantId(defaultVariantId(preferred));
    }
  }, []);

  const loadBuilder = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api("/builder");
      applyBuilderData(res.data || { occasions: DEFAULT_OCCASIONS, boxes: [], items: [] });
    } catch (e) {
      setLoadError(e.message || "Could not load gift box builder catalog.");
    } finally {
      setLoading(false);
    }
  }, [applyBuilderData]);

  const loadSavedBoxes = useCallback(async () => {
    if (!account) {
      setSavedBoxes([]);
      return;
    }
    try {
      const res = await customerApi("/customer/gift-boxes");
      setSavedBoxes(res.data || []);
    } catch {
      setSavedBoxes([]);
    }
  }, [account]);

  useEffect(() => {
    let live = true;
    api("/builder")
      .then((res) => {
        if (live) {
          applyBuilderData(res.data || { occasions: DEFAULT_OCCASIONS, boxes: [], items: [] });
          setLoadError("");
        }
      })
      .catch((e) => {
        if (live) setLoadError(e.message || "Could not load gift box builder catalog.");
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [applyBuilderData]);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    if (!account) {
      Promise.resolve().then(() => {
        if (live) setSavedBoxes([]);
      });
      return () => {
        live = false;
      };
    }
    customerApi("/customer/gift-boxes")
      .then((res) => {
        if (live) setSavedBoxes(res.data || []);
      })
      .catch(() => {
        if (live) setSavedBoxes([]);
      });
    return () => {
      live = false;
    };
  }, [ready, account]);

  const itemById = useMemo(
    () => new Map((catalog.items || []).map((p) => [p._id, p])),
    [catalog.items]
  );

  const selectedBase = baseProductId ? itemById.get(baseProductId) || null : null;
  const basePricePaise = selectedBase ? getPricePaise(selectedBase, baseVariantId) : 0;
  const baseStock = selectedBase ? getStock(selectedBase, baseVariantId) : 0;

  const categories = useMemo(() => {
    const names = new Set(["All"]);
    for (const item of catalog.items || []) {
      if (item.categoryName) names.add(item.categoryName);
    }
    return [...names];
  }, [catalog.items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (catalog.items || []).filter((item) => {
      if (categoryFilter !== "All" && item.categoryName !== categoryFilter) return false;
      if (q && !`${item.name} ${item.categoryName} ${item.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catalog.items, categoryFilter, search]);

  const enrichedPicks = useMemo(
    () =>
      picks
        .map((pick) => {
          const prod = itemById.get(pick.product);
          if (!prod) return null;
          const variant = prod.hasVariants ? prod.variants.find((v) => v._id === pick.variant) : null;
          const unitPrice = getPricePaise(prod, pick.variant);
          return {
            ...pick,
            prod,
            variantObj: variant,
            name: variant ? `${prod.name} (${variant.name})` : prod.name,
            image: prod.images?.[0]?.url || "photo-1549465220-1a8b9238cd48",
            unitPrice,
            lineTotal: unitPrice * pick.quantity,
            available: getStock(prod, pick.variant)
          };
        })
        .filter(Boolean),
    [picks, itemById]
  );

  const stockIssues = useMemo(() => {
    const needed = new Map();
    if (selectedBase) {
      const k = `${selectedBase._id}:${baseVariantId || ""}`;
      needed.set(k, (needed.get(k) || 0) + 1);
    }
    for (const p of enrichedPicks) {
      const k = `${p.product}:${p.variant || ""}`;
      needed.set(k, (needed.get(k) || 0) + p.quantity);
    }
    const issues = [];
    for (const [k, qty] of needed.entries()) {
      const [pid, vid] = k.split(":");
      const prod = itemById.get(pid);
      const avail = getStock(prod, vid || null);
      if (avail < qty) {
        const vName = vid ? prod?.variants.find((v) => v._id === vid)?.name : null;
        issues.push(`${prod?.name || "Item"}${vName ? ` (${vName})` : ""}: need ${qty}, only ${avail} left`);
      }
    }
    return issues;
  }, [selectedBase, baseVariantId, enrichedPicks, itemById]);

  const itemsTotalPaise = enrichedPicks.reduce((sum, p) => sum + p.lineTotal, 0);
  const totalPaise = basePricePaise + itemsTotalPaise;
  const totalItemCount = enrichedPicks.reduce((sum, p) => sum + p.quantity, 0);
  const canProceed = (Boolean(selectedBase) || enrichedPicks.length > 0) && stockIssues.length === 0;

  function remainingForPick(productId, variantId) {
    const prod = itemById.get(productId);
    const totalAvail = getStock(prod, variantId);
    const usedByBase =
      selectedBase && selectedBase._id === productId && (baseVariantId || null) === (variantId || null) ? 1 : 0;
    return Math.max(0, totalAvail - usedByBase);
  }

  function updatePickQty(productId, variantId, nextQty) {
    setError("");
    setNotice("");
    const key = `${productId}:${variantId || ""}`;
    const maxQty = Math.min(20, remainingForPick(productId, variantId));
    setPicks((prev) => {
      const existing = prev.find((p) => `${p.product}:${p.variant || ""}` === key);
      if (nextQty <= 0) return prev.filter((p) => `${p.product}:${p.variant || ""}` !== key);
      const capped = Math.min(nextQty, maxQty);
      if (capped <= 0) return prev.filter((p) => `${p.product}:${p.variant || ""}` !== key);
      if (existing) {
        return prev.map((p) => (`${p.product}:${p.variant || ""}` === key ? { ...p, quantity: capped } : p));
      }
      return [...prev, { product: productId, variant: variantId || null, quantity: capped }];
    });
  }

  function resetBuilder() {
    setEditingId(null);
    setTitle("");
    setRecipientName("");
    setMessage("");
    setPicks([]);
    setError("");
    setNotice("");
  }

  function loadSavedIntoBuilder(box) {
    setEditingId(box._id);
    setTitle(box.title || "");
    setOccasion(box.occasion || "Birthday");
    if (box.baseProduct?._id) {
      setBaseProductId(box.baseProduct._id);
      setBaseVariantId(box.baseVariant?._id || null);
    } else if (!catalog.boxes?.length) {
      setBaseProductId(null);
      setBaseVariantId(null);
    }
    setPicks(
      (box.selections || []).map((s) => ({
        product: s.product,
        variant: s.variant || null,
        quantity: s.quantity
      }))
    );
    setRecipientName(box.recipientName || "");
    setMessage(box.message || "");
    setError("");
    setNotice(`Loaded "${box.title}" into the builder.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveGiftBox() {
    setError("");
    setNotice("");
    if (!account) {
      setError("Please sign in to save this gift box to your account.");
      return;
    }
    if (!selectedBase && !enrichedPicks.length) {
      setError("Pick at least one item for your gift box before saving.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...(title.trim() ? { title: title.trim() } : {}),
        occasion,
        baseProduct: selectedBase?._id || null,
        baseVariant: selectedBase ? baseVariantId || null : null,
        selections: enrichedPicks.map((p) => ({
          product: p.product,
          variant: p.variant || null,
          quantity: p.quantity
        })),
        recipientName: recipientName.trim(),
        message: message.trim()
      };
      const res = editingId
        ? await customerApi(`/customer/gift-boxes/${editingId}`, json("PUT", payload))
        : await customerApi("/customer/gift-boxes", json("POST", payload));
      setEditingId(res.data._id);
      await loadSavedBoxes();
      setNotice(editingId ? `Updated "${res.data.title}".` : `Saved "${res.data.title}" to your account!`);
    } catch (e) {
      setError(e.message || "Could not save gift box.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSavedBox(id) {
    if (!confirm("Remove this saved gift box?")) return;
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await customerApi(`/customer/gift-boxes/${id}`, { method: "DELETE" });
      if (editingId === id) resetBuilder();
      setSavedBoxes((prev) => prev.filter((b) => b._id !== id));
      setNotice("Saved gift box removed.");
    } catch (e) {
      setError(e.message || "Could not remove saved gift box.");
    } finally {
      setBusyId("");
    }
  }

  function pushBoxToCart(boxSpec, goToCheckout = false) {
    setError("");
    setNotice("");
    const { baseProd, baseVarId, selList, occ, recName, msg } = boxSpec;
    if (!baseProd && !selList.length) {
      setError("Select at least one gift item first.");
      return false;
    }
    if (baseProd) {
      const basePrice = getPricePaise(baseProd, baseVarId);
      const selTotal = selList.reduce((sum, s) => sum + s.unitPrice * s.quantity, 0);
      addToCart(
        {
          id: baseProd._id,
          slug: baseProd.slug,
          name: baseProd.name,
          variant: baseVarId || null,
          price: (basePrice + selTotal) / 100,
          image: baseProd.images?.[0]?.url || "photo-1549465220-1a8b9238cd48"
        },
        1,
        {
          occasion: occ,
          name: recName || "",
          message: msg || "",
          ...(selList.length
            ? {
                selections: selList.map((s) => ({
                  product: s.product,
                  variant: s.variant || null,
                  quantity: s.quantity,
                  name: s.name,
                  unitPrice: s.unitPrice
                }))
              }
            : {})
        }
      );
    } else {
      for (const s of selList) {
        const prod = itemById.get(s.product);
        if (!prod) continue;
        addToCart(
          {
            id: prod._id,
            slug: prod.slug,
            name: s.name,
            variant: s.variant || null,
            price: s.unitPrice / 100,
            image: s.image || prod.images?.[0]?.url || "photo-1549465220-1a8b9238cd48"
          },
          s.quantity,
          prod.type === "customizable" ? { occasion: occ, name: recName || "", message: msg || "" } : {}
        );
      }
    }
    if (goToCheckout) {
      router.push("/checkout");
    } else {
      setNotice("Gift box added to your shopping bag!");
    }
    return true;
  }

  function handleAddCurrent(goToCheckout = false) {
    if (stockIssues.length) {
      setError(`Please adjust out-of-stock items: ${stockIssues.join("; ")}`);
      return;
    }
    pushBoxToCart(
      {
        baseProd: selectedBase,
        baseVarId: baseVariantId,
        selList: enrichedPicks,
        occ: occasion,
        recName: recipientName.trim(),
        msg: message.trim()
      },
      goToCheckout
    );
  }

  function handleAddSaved(box) {
    if (!box.inStock) {
      setError(`"${box.title}" has out-of-stock items. Load it into the builder to adjust.`);
      return;
    }
    const baseProd = box.baseProduct?._id ? itemById.get(box.baseProduct._id) : null;
    pushBoxToCart(
      {
        baseProd,
        baseVarId: box.baseVariant?._id || null,
        selList: (box.selections || []).map((s) => ({
          product: s.product,
          variant: s.variant || null,
          quantity: s.quantity,
          name: s.name,
          unitPrice: s.unitPrice,
          image: s.image
        })),
        occ: box.occasion,
        recName: box.recipientName,
        msg: box.message
      },
      false
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="container min-h-[65vh] py-12">
        <div className="mx-auto max-w-3xl text-center">
          <div className="eyebrow inline-flex items-center gap-2">
            <Sparkles size={14} /> A GIFT THAT FEELS LIKE YOU
          </div>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Build your own gift box.</h1>
          <p className="mt-4 text-sm leading-7 text-[#806e77]">
            Choose real items from our live collection, add your personal note, save your box for later, or send it straight to your bag.
          </p>
        </div>

        {loading ? (
          <div className="mt-10 border border-[#f0dfe6] bg-white p-12 text-center text-sm text-[#806e77]">
            Loading live gift collection…
          </div>
        ) : loadError ? (
          <div className="mt-10 border border-red-200 bg-red-50 p-8 text-center">
            <p className="text-sm text-red-700">{loadError}</p>
            <button
              type="button"
              onClick={loadBuilder}
              className="mt-4 bg-[#b85c7a] px-6 py-3 text-xs tracking-widest text-white"
            >
              TRY AGAIN
            </button>
          </div>
        ) : !catalog.items?.length ? (
          <div className="mt-10 border border-[#f0dfe6] bg-white p-12 text-center">
            <Gift size={36} className="mx-auto text-[#b85c7a]" />
            <h2 className="mt-4 font-serif text-2xl">Gift builder items are coming soon</h2>
            <p className="mt-2 text-sm text-[#806e77]">
              No active products are available yet. Add products in the admin panel to start building custom boxes.
            </p>
            <Link href="/shop" className="mt-6 inline-block bg-[#b85c7a] px-7 py-3 text-xs tracking-widest text-white">
              BROWSE SHOP
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-8">
              {/* Step 1: Occasion & Title */}
              <section className="border border-[#f0dfe6] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-2xl">1. Choose an occasion</h2>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetBuilder}
                      className="text-xs text-[#b85c7a] underline"
                    >
                      Start a new box
                    </button>
                  )}
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-medium tracking-wide text-[#493841]">
                    WHAT ARE WE CELEBRATING?
                    <select
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="mt-2 w-full border border-[#ead7df] bg-white p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    >
                      {(catalog.occasions || DEFAULT_OCCASIONS).map((occ) => (
                        <option key={occ} value={occ}>
                          {occ}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-medium tracking-wide text-[#493841]">
                    BOX NAME (OPTIONAL)
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={100}
                      placeholder={`e.g. ${occasion} Surprise Box`}
                      className="mt-2 w-full border border-[#ead7df] bg-white p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    />
                  </label>
                </div>
              </section>

              {/* Step 2: Optional Base Gift Box */}
              {catalog.boxes?.length > 0 && (
                <section className="border border-[#f0dfe6] bg-white p-6">
                  <h2 className="font-serif text-2xl">2. Select your gift box</h2>
                  <p className="mt-1 text-xs text-[#806e77]">
                    Your selected box holds your gift items and personal note card.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {catalog.boxes.map((box) => {
                      const active = baseProductId === box._id;
                      const currentVarId = active ? baseVariantId : defaultVariantId(box);
                      const pricePaise = getPricePaise(box, currentVarId);
                      const stock = getStock(box, currentVarId);
                      return (
                        <div
                          key={box._id}
                          className={`flex flex-col border p-3 transition ${
                            active ? "border-[#b85c7a] bg-[#fff9fb]" : "border-[#ead7df] bg-white"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setBaseProductId(box._id);
                              setBaseVariantId(defaultVariantId(box));
                              setError("");
                              setNotice("");
                            }}
                            className="flex items-start gap-3 text-left"
                          >
                            <div className="relative size-20 shrink-0 overflow-hidden bg-[#f7dce5]">
                              <Image
                                src={imageUrl(box.images?.[0]?.url, 300)}
                                alt={box.name}
                                fill
                                sizes="80px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-serif text-lg leading-snug">{box.name}</h3>
                                {active && (
                                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#b85c7a] text-white">
                                    <Check size={12} />
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-sm font-medium text-[#30232a]">
                                {money(pricePaise / 100)}
                              </p>
                              <p
                                className={`mt-1 text-[11px] ${
                                  stock > 0 ? "text-emerald-700" : "text-red-700"
                                }`}
                              >
                                {stock > 0 ? `${stock} in stock` : "Out of stock"}
                              </p>
                            </div>
                          </button>
                          {box.hasVariants && (
                            <select
                              value={currentVarId || ""}
                              onChange={(e) => {
                                setBaseProductId(box._id);
                                setBaseVariantId(e.target.value);
                              }}
                              className="mt-3 w-full border border-[#ead7df] bg-white p-2 text-xs"
                            >
                              {box.variants.map((v) => (
                                <option key={v._id} value={v._id}>
                                  {v.name} — {money(v.price / 100)} ({v.available} left)
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Step 3: Pick Your Box Ingredients */}
              <section className="border border-[#f0dfe6] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl">
                      {catalog.boxes?.length ? "3." : "2."} Pick your box contents
                    </h2>
                    <p className="mt-1 text-xs text-[#806e77]">
                      Prices and stock update directly from our catalog.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-60">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#806e77]" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search gifts..."
                      className="w-full border border-[#ead7df] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#b85c7a]"
                    />
                  </div>
                </div>

                {categories.length > 1 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`border px-3 py-1.5 text-xs transition ${
                          categoryFilter === cat
                            ? "border-[#b85c7a] bg-[#b85c7a] text-white"
                            : "border-[#ead7df] bg-white text-[#493841] hover:border-[#b85c7a]"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {filteredItems.map((item) => {
                    const activeVarId = item.hasVariants
                      ? variantChoices[item._id] ?? defaultVariantId(item)
                      : null;
                    const pricePaise = getPricePaise(item, activeVarId);
                    const avail = remainingForPick(item._id, activeVarId);
                    const existing = picks.find(
                      (p) => p.product === item._id && (p.variant || null) === (activeVarId || null)
                    );
                    const qty = existing?.quantity || 0;

                    return (
                      <div
                        key={item._id}
                        className={`flex flex-col border p-3 transition ${
                          qty > 0 ? "border-[#b85c7a] bg-[#fff9fb]" : "border-[#ead7df] bg-white"
                        }`}
                      >
                        <div className="flex gap-3">
                          <div className="relative size-20 shrink-0 overflow-hidden bg-[#f7dce5]">
                            <Image
                              src={imageUrl(item.images?.[0]?.url, 300)}
                              alt={item.name}
                              fill
                              sizes="80px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] uppercase tracking-wider text-[#806e77]">
                              {item.categoryName}
                            </p>
                            <h3 className="font-serif text-lg leading-snug">{item.name}</h3>
                            <p className="mt-1 text-sm font-medium text-[#30232a]">
                              {money(pricePaise / 100)}
                            </p>
                            <p
                              className={`mt-0.5 text-[11px] ${
                                avail > 0 ? "text-emerald-700" : "text-red-700"
                              }`}
                            >
                              {avail > 0 ? `${avail} available` : "Out of stock"}
                            </p>
                          </div>
                        </div>

                        {item.hasVariants && (
                          <select
                            value={activeVarId || ""}
                            onChange={(e) =>
                              setVariantChoices((prev) => ({ ...prev, [item._id]: e.target.value }))
                            }
                            className="mt-3 w-full border border-[#ead7df] bg-white p-2 text-xs"
                          >
                            {item.variants.map((v) => (
                              <option key={v._id} value={v._id}>
                                {v.name} — {money(v.price / 100)} ({v.available} left)
                              </option>
                            ))}
                          </select>
                        )}

                        <div className="mt-3 flex items-center justify-end">
                          {qty === 0 ? (
                            <button
                              type="button"
                              disabled={avail < 1}
                              onClick={() => updatePickQty(item._id, activeVarId, 1)}
                              className="inline-flex items-center gap-1.5 border border-[#b85c7a] px-4 py-1.5 text-xs tracking-wider text-[#b85c7a] hover:bg-[#f7dce5] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus size={13} /> ADD
                            </button>
                          ) : (
                            <div className="flex items-center border border-[#b85c7a] bg-white">
                              <button
                                type="button"
                                aria-label={`Decrease quantity of ${item.name}`}
                                onClick={() => updatePickQty(item._id, activeVarId, qty - 1)}
                                className="p-1.5 text-[#b85c7a]"
                              >
                                <Minus size={13} />
                              </button>
                              <span className="min-w-7 text-center text-xs font-medium">{qty}</span>
                              <button
                                type="button"
                                aria-label={`Increase quantity of ${item.name}`}
                                disabled={qty >= Math.min(20, avail)}
                                onClick={() => updatePickQty(item._id, activeVarId, qty + 1)}
                                className="p-1.5 text-[#b85c7a] disabled:opacity-40"
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Step 4: Personal Note */}
              <section className="border border-[#f0dfe6] bg-white p-6">
                <h2 className="font-serif text-2xl">
                  {catalog.boxes?.length ? "4." : "3."} Add a personal touch
                </h2>
                <div className="mt-4 grid gap-4">
                  <label className="block text-xs font-medium tracking-wide text-[#493841]">
                    RECIPIENT NAME (OPTIONAL)
                    <input
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      maxLength={100}
                      placeholder="Who is this gift for?"
                      className="mt-2 w-full border border-[#ead7df] p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    />
                  </label>
                  <label className="block text-xs font-medium tracking-wide text-[#493841]">
                    A MESSAGE TO INCLUDE ({message.length}/500)
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={3}
                      maxLength={500}
                      placeholder="Write something thoughtful..."
                      className="mt-2 w-full border border-[#ead7df] p-3 text-sm font-normal outline-none focus:border-[#b85c7a]"
                    />
                  </label>
                  {!selectedBase && (
                    <p className="text-xs text-[#806e77]">
                      Your note and occasion are saved with your gift box in your account. To attach a note card inside a single bundled box at checkout, select a hamper or customizable box product.
                    </p>
                  )}
                </div>
              </section>
            </div>

            {/* Sticky Summary Sidebar */}
            <aside className="h-fit space-y-5 border border-[#f0dfe6] bg-white p-6 lg:sticky lg:top-24">
              <div>
                <div className="eyebrow">YOUR GIFT BOX</div>
                <h2 className="mt-1 font-serif text-2xl">
                  {title.trim() || `${occasion} Gift Box`}
                </h2>
                <p className="mt-1 text-xs text-[#806e77]">
                  Occasion: {occasion} · {totalItemCount} {totalItemCount === 1 ? "item" : "items"}
                </p>
              </div>

              <div className="space-y-3 border-y border-[#f0dfe6] py-4 text-sm">
                {selectedBase && (
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-[#30232a]">{selectedBase.name}</p>
                      <p className="text-xs text-[#806e77]">
                        Base box
                        {baseVariantId
                          ? ` · ${selectedBase.variants.find((v) => v._id === baseVariantId)?.name || ""}`
                          : ""}
                      </p>
                    </div>
                    <span className="shrink-0">{money(basePricePaise / 100)}</span>
                  </div>
                )}

                {enrichedPicks.length ? (
                  enrichedPicks.map((p) => (
                    <div
                      key={`${p.product}-${p.variant || ""}`}
                      className="flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[#30232a]">
                          {p.quantity}× {p.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => updatePickQty(p.product, p.variant, 0)}
                          className="text-[11px] text-[#b85c7a] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                      <span className="shrink-0">{money(p.lineTotal / 100)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#806e77]">
                    {selectedBase
                      ? "Add items from the catalog to fill your box, or order the base box as-is."
                      : "Select at least one gift item to start building."}
                  </p>
                )}

                {(recipientName.trim() || message.trim()) && (
                  <div className="rounded bg-[#fff9fb] p-3 text-xs text-[#57464f]">
                    {recipientName.trim() && (
                      <p className="font-medium">To: {recipientName.trim()}</p>
                    )}
                    {message.trim() && <p className="mt-1 italic">&ldquo;{message.trim()}&rdquo;</p>}
                  </div>
                )}
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-sm text-[#806e77]">Estimated total</span>
                <span className="font-serif text-2xl text-[#30232a]">
                  {money(totalPaise / 100)}
                </span>
              </div>
              <p className="text-[11px] text-[#806e77]">
                Final pricing, stock, coupons and shipping are verified by the server at checkout.
              </p>

              {stockIssues.length > 0 && (
                <div role="alert" className="rounded bg-red-50 p-3 text-xs text-red-700">
                  {stockIssues.map((issue) => (
                    <p key={issue}>{issue}</p>
                  ))}
                </div>
              )}

              {error && (
                <div role="alert" className="rounded bg-red-50 p-3 text-xs text-red-700">
                  {error}{" "}
                  {!account && (
                    <Link href="/account" className="font-medium underline">
                      Sign in
                    </Link>
                  )}
                </div>
              )}
              {notice && (
                <div role="status" className="rounded bg-emerald-50 p-3 text-xs text-emerald-800">
                  {notice}{" "}
                  {notice.includes("bag") && (
                    <Link href="/cart" className="font-medium underline">
                      View bag
                    </Link>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={() => handleAddCurrent(false)}
                  className="flex w-full items-center justify-center gap-2 bg-[#b85c7a] px-5 py-3.5 text-xs tracking-widest text-white transition hover:bg-[#984762] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingBag size={15} />
                  {selectedBase ? "ADD GIFT BOX TO BAG" : "ADD ITEMS TO BAG"}
                </button>
                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={() => handleAddCurrent(true)}
                  className="w-full border border-[#30232a] bg-[#30232a] px-5 py-3.5 text-xs tracking-widest text-white transition hover:bg-[#493841] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  BUY NOW
                </button>
                <button
                  type="button"
                  disabled={saving || (!selectedBase && !enrichedPicks.length)}
                  onClick={saveGiftBox}
                  className="flex w-full items-center justify-center gap-2 border border-[#b85c7a] px-5 py-3 text-xs tracking-widest text-[#b85c7a] transition hover:bg-[#f7dce5] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Bookmark size={14} />
                  {saving ? "SAVING…" : editingId ? "UPDATE SAVED BOX" : "SAVE FOR LATER"}
                </button>
              </div>
              {!account && (
                <p className="text-center text-[11px] text-[#806e77]">
                  <Link href="/account" className="text-[#b85c7a] underline">
                    Sign in
                  </Link>{" "}
                  to save gift boxes to your account.
                </p>
              )}
            </aside>
          </div>
        )}

        {/* Saved Gift Boxes */}
        {account && savedBoxes.length > 0 && (
          <section className="mt-16 border-t border-[#f0dfe6] pt-12">
            <div className="eyebrow">SAVED IN YOUR ACCOUNT</div>
            <h2 className="mt-2 font-serif text-3xl">Your Saved Gift Boxes</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {savedBoxes.map((box) => (
                <article
                  key={box._id}
                  className="flex flex-col border border-[#f0dfe6] bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#b85c7a]">
                        {box.occasion}
                      </p>
                      <h3 className="mt-0.5 font-serif text-xl">{box.title}</h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] ${
                        box.inStock
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {box.inStock ? "In stock" : "Check stock"}
                    </span>
                  </div>

                  <div className="mt-3 flex-1 space-y-1 text-xs text-[#57464f]">
                    {box.baseProduct && (
                      <p className="font-medium">Box: {box.baseProduct.name}</p>
                    )}
                    {(box.selections || []).map((s, idx) => (
                      <p key={`${s.product}-${s.variant || idx}`}>
                        • {s.quantity}× {s.name}
                      </p>
                    ))}
                    {box.recipientName && (
                      <p className="pt-1 text-[#806e77]">To: {box.recipientName}</p>
                    )}
                    {box.message && (
                      <p className="italic text-[#806e77]">&ldquo;{box.message}&rdquo;</p>
                    )}
                  </div>

                  <div className="mt-4 border-t border-[#f0dfe6] pt-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[#806e77]">Current total</span>
                      <span className="font-serif text-lg">
                        {money((box.estimatedTotal || 0) / 100)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!box.inStock}
                        onClick={() => handleAddSaved(box)}
                        className="flex-1 bg-[#b85c7a] px-3 py-2 text-[11px] tracking-wider text-white hover:bg-[#984762] disabled:opacity-40"
                      >
                        ADD TO BAG
                      </button>
                      <button
                        type="button"
                        onClick={() => loadSavedIntoBuilder(box)}
                        className="border border-[#d9b8c4] px-3 py-2 text-[11px] tracking-wider text-[#493841] hover:bg-[#f7dce5]"
                      >
                        EDIT
                      </button>
                      <button
                        type="button"
                        disabled={busyId === box._id}
                        aria-label={`Delete ${box.title}`}
                        onClick={() => deleteSavedBox(box._id)}
                        className="border border-red-200 p-2 text-red-700 hover:bg-red-50 disabled:opacity-40"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
