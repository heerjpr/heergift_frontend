"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gift, Heart, LogOut, Package, ShoppingBag, UserRound } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { api } from "@/lib/catalog";
import { customerApi, json } from "@/lib/shopping";
import { useStore } from "@/context/StoreContext";

function safeNextUrl(fallback) {
  if (typeof window === "undefined") return fallback;
  const next = new URLSearchParams(window.location.search).get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return fallback;
}

export default function AccountPage() {
  const router = useRouter();
  const { account, setAccount, logout, ready, cart } = useStore();
  const [mode, setMode] = useState("login");
  const [identifier, setIdentifier] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [editName, setEditName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submitAuth(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (mode === "forgot") {
      setNotice("Password reset is not available yet. Please contact support for help.");
      return;
    }
    const cleanId = identifier.trim();
    if (!cleanId) {
      setError("Enter your email address or 10-digit mobile number.");
      return;
    }
    setBusy(true);
    try {
      const payload =
        mode === "register"
          ? { name: name.trim(), identifier: cleanId, password }
          : { identifier: cleanId, password };
      await api("/auth/customer/" + mode, json("POST", payload));
      const fallback = cart.length > 0 ? "/checkout" : "/account";
      window.location.href = safeNextUrl(fallback);
    } catch (err) {
      setError(err.message || "Could not sign in. Please check your details.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await logout();
      setNotice("You have been logged out.");
      router.push("/account");
    } finally {
      setBusy(false);
    }
  }

  async function saveProfileName(e) {
    e.preventDefault();
    if (!editName.trim() || editName.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await customerApi("/auth/customer/me", json("PATCH", { name: editName.trim() }));
      setAccount(res.data);
      setEditingName(false);
      setNotice("Profile name updated.");
    } catch (err) {
      setError(err.message || "Could not update profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="container min-h-[60vh] py-14">
        {!ready ? (
          <div className="mx-auto max-w-md border border-[#f0dfe6] bg-white p-10 text-center text-sm text-[#806e77]">
            Loading account…
          </div>
        ) : account ? (
          <div className="mx-auto max-w-2xl border border-[#f0dfe6] bg-white p-7 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f0dfe6] pb-6">
              <div className="flex items-center gap-4">
                <div className="grid size-14 shrink-0 place-items-center rounded-full bg-[#f7dce5] text-[#b85c7a]">
                  <UserRound size={24} />
                </div>
                <div>
                  <div className="eyebrow">MY ACCOUNT</div>
                  <h1 className="mt-1 font-serif text-3xl text-[#30232a]">{account.name}</h1>
                  <div className="mt-1 space-y-0.5 text-xs text-[#806e77]">
                    {account.email && <p>Email: {account.email}</p>}
                    {account.phone && <p>Mobile: {account.phone}</p>}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleLogout}
                className="inline-flex items-center gap-2 border border-red-200 bg-white px-5 py-2.5 text-xs tracking-widest text-red-700 transition hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut size={14} /> LOG OUT
              </button>
            </div>

            {error && <p role="alert" className="mt-5 rounded bg-red-50 p-3 text-xs text-red-700">{error}</p>}
            {notice && <p role="status" className="mt-5 rounded bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}

            <div className="mt-6 border-b border-[#f0dfe6] pb-6">
              {!editingName ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditName(account.name || "");
                    setEditingName(true);
                    setError("");
                    setNotice("");
                  }}
                  className="text-xs text-[#b85c7a] underline"
                >
                  Edit display name
                </button>
              ) : (
                <form onSubmit={saveProfileName} className="flex flex-wrap items-end gap-3">
                  <label className="min-w-52 flex-1 text-xs text-[#493841]">
                    FULL NAME
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full border border-[#ead7df] p-2.5 text-sm outline-none focus:border-[#b85c7a]"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="bg-[#b85c7a] px-5 py-2.5 text-xs tracking-widest text-white disabled:opacity-50"
                  >
                    SAVE
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="border border-[#ead7df] px-4 py-2.5 text-xs text-[#493841]"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                href="/orders"
                className="flex items-center gap-3 border border-[#ead7df] p-4 text-sm transition hover:border-[#b85c7a] hover:bg-[#fff9fb]"
              >
                <Package size={18} className="text-[#b85c7a]" />
                <div>
                  <p className="font-medium text-[#30232a]">My Orders</p>
                  <p className="text-xs text-[#806e77]">Track status & view details</p>
                </div>
              </Link>
              <Link
                href="/customize"
                className="flex items-center gap-3 border border-[#ead7df] p-4 text-sm transition hover:border-[#b85c7a] hover:bg-[#fff9fb]"
              >
                <Gift size={18} className="text-[#b85c7a]" />
                <div>
                  <p className="font-medium text-[#30232a]">Customize a Box</p>
                  <p className="text-xs text-[#806e77]">View saved gift boxes</p>
                </div>
              </Link>
              <Link
                href="/wishlist"
                className="flex items-center gap-3 border border-[#ead7df] p-4 text-sm transition hover:border-[#b85c7a] hover:bg-[#fff9fb]"
              >
                <Heart size={18} className="text-[#b85c7a]" />
                <div>
                  <p className="font-medium text-[#30232a]">Wishlist</p>
                  <p className="text-xs text-[#806e77]">Your saved favourites</p>
                </div>
              </Link>
              <Link
                href="/cart"
                className="flex items-center gap-3 border border-[#ead7df] p-4 text-sm transition hover:border-[#b85c7a] hover:bg-[#fff9fb]"
              >
                <ShoppingBag size={18} className="text-[#b85c7a]" />
                <div>
                  <p className="font-medium text-[#30232a]">Shopping Bag</p>
                  <p className="text-xs text-[#806e77]">Review items & checkout</p>
                </div>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-md border border-[#f0dfe6] bg-white p-7 sm:p-9">
            <div className="text-center">
              <div className="eyebrow">WELCOME TO HEERGIFT COLLECTION</div>
              <h1 className="mt-3 font-serif text-4xl">
                {mode === "register" ? "Create account" : mode === "forgot" ? "Reset password" : "Sign in"}
              </h1>
              <p className="mt-3 text-sm text-[#806e77]">
                {mode === "register"
                  ? "Sign up with your email address or mobile number."
                  : "Use your email address or mobile number to continue."}
              </p>
            </div>

            {mode !== "forgot" && (
              <div className="mt-6 grid grid-cols-2 border border-[#ead7df] text-xs tracking-wider">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setNotice("");
                  }}
                  className={`py-2.5 transition ${mode === "login" ? "bg-[#b85c7a] text-white" : "text-[#493841] hover:bg-[#fff9fb]"}`}
                >
                  SIGN IN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError("");
                    setNotice("");
                  }}
                  className={`py-2.5 transition ${mode === "register" ? "bg-[#b85c7a] text-white" : "text-[#493841] hover:bg-[#fff9fb]"}`}
                >
                  SIGN UP
                </button>
              </div>
            )}

            <form onSubmit={submitAuth} className="mt-6 grid gap-4">
              {mode === "register" && (
                <label className="text-xs text-[#493841]">
                  FULL NAME
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                  />
                </label>
              )}

              <label className="text-xs text-[#493841]">
                EMAIL OR MOBILE NUMBER
                <input
                  required
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or 9876543210"
                  className="mt-1.5 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                />
              </label>

              {mode !== "forgot" && (
                <label className="text-xs text-[#493841]">
                  PASSWORD{mode === "register" ? " (MIN. 12 CHARACTERS)" : ""}
                  <input
                    required
                    minLength={mode === "register" ? 12 : 1}
                    maxLength={72}
                    type="password"
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full border border-[#ead7df] p-3 text-sm outline-none focus:border-[#b85c7a]"
                  />
                </label>
              )}

              <button
                disabled={busy}
                className="mt-2 bg-[#b85c7a] py-4 text-xs tracking-widest text-white transition hover:bg-[#984762] disabled:opacity-50"
              >
                {busy
                  ? "PLEASE WAIT…"
                  : mode === "register"
                    ? "CREATE ACCOUNT"
                    : mode === "forgot"
                      ? "SEND RESET LINK"
                      : "SIGN IN"}
              </button>
            </form>

            {error && <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-xs leading-5 text-red-700">{error}</p>}
            {notice && <p role="status" className="mt-4 rounded bg-[#f7dce5] p-3 text-xs leading-5">{notice}</p>}

            <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs text-[#b85c7a]">
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "login" ? "register" : "login");
                  setError("");
                  setNotice("");
                }}
              >
                {mode === "register" ? "Already have an account? Sign in" : "Create an account"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "forgot" ? "login" : "forgot");
                  setError("");
                  setNotice("");
                }}
              >
                {mode === "forgot" ? "Back to sign in" : "Forgot password?"}
              </button>
            </div>

            <div className="mt-7 space-y-2 border-t border-[#f0dfe6] pt-5 text-center text-xs">
              {cart.length > 0 && (
                <Link
                  href="/checkout"
                  className="block border border-[#30232a] py-3 tracking-widest text-[#30232a] transition hover:bg-[#30232a] hover:text-white"
                >
                  CHECKOUT AS GUEST
                </Link>
              )}
              <Link href="/shop" className="block pt-1 text-[#806e77] underline">
                Continue shopping as guest
              </Link>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
