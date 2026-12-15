"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { COUNTRIES, DEFAULT_COUNTRY, detectUserCountrySync, detectUserCountry } from "@/lib/mobile";
import { dmyToIsoDate, formatDmyInput } from "@/lib/format-date";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Phone,
  CheckCircle2,
  Store,
  ArrowLeft,
  Coins,
  Ticket,
  X,
  RotateCw,
  ChevronRight,
  MessageSquare,
  Mail,
  Clock,
} from "lucide-react";
import { usePwaInstall } from "@/lib/usePwaInstall";
import { InstallGuideModal } from "@/components/InstallGuideModal";
import { CrmTopHeader } from "@/components/CrmTopHeader";
import { CountryCodePicker } from "@/components/CountryCodePicker";

const BRAND = process.env.NEXT_PUBLIC_APP_NAME || "Levante Rewards";

interface Branch {
  id: string;
  code: string;
  name: string;
  city?: string | null;
}

function matchBranch(list: Branch[], raw: string): Branch | null {
  const v = String(raw || "").trim();
  if (!v) return null;
  const upper = v.toUpperCase();
  return (
    list.find((b) => b.code?.toUpperCase() === upper) ||
    (/^\d+$/.test(v) ? list.find((b) => Number(b.code) === Number(v)) : null) ||
    null
  );
}

export function CustomerPortalContent({ showCrmHeader = false }: { showCrmHeader?: boolean }) {
  const router = useRouter();
  const { triggerInstall, isInstallable, isInstalled, isIos } = usePwaInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [view, setView] = useState<"hero" | "form" | "code">("hero");
  const [mode, setMode] = useState<"register" | "login">("register");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [programInfo, setProgramInfo] = useState<{
    welcomeDiscountPercent: number;
    welcomeBonusPoints: number;
    currency: string;
    spendAedForPoints: number;
    pointsEarnedPerSpend: number;
    pointsRequiredForRedemption: number;
    currencyValuePerRedemptionPoints: number;
  }>({
    welcomeDiscountPercent: 10,
    welcomeBonusPoints: 50,
    currency: "AED",
    spendAedForPoints: 10,
    pointsEarnedPerSpend: 1,
    pointsRequiredForRedemption: 100,
    currencyValuePerRedemptionPoints: 5,
  });
  const [welcomeGift, setWelcomeGift] = useState<{
    bonusPoints: number;
    discountPercent: number;
    currency: string;
    pointsAedValue: number;
  } | null>(null);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  const userManuallyChangedCountry = useRef(false);

  const [f, setF] = useState(() => {
    const detected = typeof window !== "undefined" ? detectUserCountrySync() : null;
    return {
      name: "",
      mobile: "",
      countryCode: detected ? detected.code : DEFAULT_COUNTRY,
      email: "",
      birthday: "",
      branchId: "",
    };
  });

  useEffect(() => {
    try {
      const syncDetected = detectUserCountrySync();
      if (syncDetected && !userManuallyChangedCountry.current) {
        setF((prev) => ({ ...prev, countryCode: syncDetected.code }));
      }
      detectUserCountry().then((asyncDetected) => {
        if (asyncDetected && !userManuallyChangedCountry.current) {
          setF((prev) => ({ ...prev, countryCode: asyncDetected.code }));
        }
      }).catch(() => {});
    } catch {}
  }, []);
  const selectedCountry = COUNTRIES.find((c) => c.code === f.countryCode) || COUNTRIES[0];
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [deliveryChannel, setDeliveryChannel] = useState<string>("sms");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [resendTimer, setResendTimer] = useState(30);
  const [resendSuccess, setResendSuccess] = useState("");
  const [resending, setResending] = useState(false);
  const [loginMethod, setLoginMethod] = useState<"mobile" | "email">("mobile");
  const [otpExpiresIn, setOtpExpiresIn] = useState<number>(300);

  useEffect(() => {
    let interval: any;
    if (view === "code" && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [view, resendTimer]);



  useEffect(() => {
    fetch("/api/card")
      .then((r) => {
        if (r.ok) {
          router.push("/dashboard");
        }
      })
      .catch(() => {});
  }, [router]);

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        if (window.location.pathname.includes("/login") || window.location.search.includes("mode=login")) {
          setMode("login");
          setView("form");
        } else if (window.location.search.includes("mode=register")) {
          setMode("register");
          setView("form");
        }
        const b = new URLSearchParams(window.location.search).get("b");
        if (b) setBranchCode(b);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => {
        setBranches(d.branches || []);
        if (d.programInfo) {
          setProgramInfo(d.programInfo);
        }
        if (d.branches?.length) {
          setF((x) => ({ ...x, branchId: x.branchId || d.branches[0].id }));
        }
      })
      .catch(() => {});
  }, []);

  const matchedBranch = matchBranch(branches, branchCode);
  useEffect(() => {
    if (matchedBranch) {
      setF((x) => ({ ...x, branchId: matchedBranch.id }));
    }
  }, [matchedBranch]);

  const setField = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
  };

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/\D/g, "");
    const selected = COUNTRIES.find((c) => c.code === f.countryCode) || COUNTRIES[0];

    // Strip leading international prefix 00
    if (raw.startsWith("00")) {
      raw = raw.slice(2);
    }
    // Auto-strip country dialing code if pasted or typed (e.g. 97150...)
    if (raw.startsWith(selected.code) && raw.length > selected.max) {
      raw = raw.slice(selected.code.length);
    }
    // Auto-strip leading 0 (e.g. 050... or 0300...)
    if (raw.startsWith("0")) {
      raw = raw.replace(/^0+/, "");
    }
    // Cap to country maximum digits
    const limited = raw.slice(0, selected.max);
    setF((x) => ({ ...x, mobile: limited }));
    if (err) setErr("");
  };

  function handleShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator
        .share({
          title: "Levante Rewards",
          text: "Join Levante Rewards and get an instant 10% discount on your first order!",
          url: window.location.origin,
        })
        .catch(() => {});
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.origin);
      setToast("Invite link copied to clipboard!");
      setTimeout(() => setToast(null), 3000);
    }
  }

  async function handleInstall() {
    if (isInstallable) {
      const outcome = await triggerInstall();
      if (outcome === "accepted") {
        setToast("App installed successfully! Shortcut added to home screen.");
        setTimeout(() => setToast(null), 4000);
        return;
      }
    }
    // Open the sleek install guide modal with exact instructions for their device
    setShowInstallGuide(true);
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setErr("");
    setResendSuccess("");

    // Email Login Pathway
    if (mode === "login" && loginMethod === "email") {
      const cleanEmail = String(f.email || "").trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        setErr("Please enter a valid email address.");
        return;
      }

      setBusy(true);
      try {
        const r = await fetch("/api/auth/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail, mode, loginMethod: "email" }),
        });
        const d = await r.json();
        if (!r.ok) {
          throw new Error(d.error || "Something went wrong.");
        }
        setDevCode(d.devCode || "");
        setDeliveryChannel(d.channel || "email");
        setResendTimer(45);
        setOtpExpiresIn(d.expiresInSeconds || 300);
        setView("code");
      } catch (e2: any) {
        setErr(String(e2.message || e2));
      } finally {
        setBusy(false);
      }
      return;
    }

    // Mobile Number Pathway
    const cleanedDigits = f.mobile.replace(/\D/g, "");
    if (!cleanedDigits) {
      setErr("Please enter your mobile number.");
      return;
    }

    if (cleanedDigits.length < selectedCountry.min || cleanedDigits.length > selectedCountry.max) {
      setErr(
        `Please enter a valid ${selectedCountry.name} mobile number (${selectedCountry.min === selectedCountry.max ? `${selectedCountry.max} digits` : `${selectedCountry.min}-${selectedCountry.max} digits`}) without country code.`
      );
      return;
    }

    if (selectedCountry.code === "971" && !cleanedDigits.startsWith("5")) {
      setErr("UAE mobile number must start with 5 (e.g. 50 123 4567).");
      return;
    }

    let normalizedBirthday = "";
    if (mode === "register" && f.birthday.trim()) {
      const parsedBday = dmyToIsoDate(f.birthday);
      if (!parsedBday.ok) {
        setErr(parsedBday.error);
        return;
      }
      normalizedBirthday = parsedBday.iso;
    }

    setBusy(true);
    try {
      const r = await fetch("/api/auth/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, birthday: normalizedBirthday, mode, loginMethod: "mobile" }),
      });
      const d = await r.json();
      if (!r.ok) {
        if (d.alreadyRegistered) setMode("login");
        if (d.notRegistered) setMode("register");
        throw new Error(d.error || "Something went wrong.");
      }
      setDevCode(d.devCode || "");
      if (d.channel) setDeliveryChannel(d.channel);
      setResendTimer(45);
      setOtpExpiresIn(d.expiresInSeconds || 300);
      setView("code");
    } catch (e2: any) {
      setErr(String(e2.message || e2));
    } finally {
      setBusy(false);
    }
  }

  async function handleResendCode() {
    if (resending || resendTimer > 0) return;
    setResending(true);
    setErr("");
    setResendSuccess("");
    try {
      let normalizedBirthday = "";
      if (mode === "register" && f.birthday.trim()) {
        const parsedBday = dmyToIsoDate(f.birthday);
        if (parsedBday.ok) normalizedBirthday = parsedBday.iso;
      }
      const payload =
        mode === "login" && loginMethod === "email"
          ? { email: String(f.email || "").trim().toLowerCase(), mode, loginMethod: "email" }
          : { ...f, birthday: normalizedBirthday, mode, loginMethod: "mobile" };

      const r = await fetch("/api/auth/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json();
      if (!r.ok) {
        throw new Error(d.error || "Could not resend code.");
      }
      setDevCode(d.devCode || "");
      if (d.channel) setDeliveryChannel(d.channel);
      setResendTimer(45);
      setOtpExpiresIn(d.expiresInSeconds || 300);
      setResendSuccess("A new verification code has been sent!");
    } catch (e2: any) {
      setErr(String(e2.message || e2));
    } finally {
      setResending(false);
    }
  }

  async function verify(e?: React.FormEvent) {
    if (code.length < 6) return;
    e?.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const payload =
        mode === "login" && loginMethod === "email"
          ? { email: String(f.email || "").trim().toLowerCase(), code, mode, loginMethod: "email" }
          : { mobile: f.mobile, countryCode: f.countryCode, code, mode, loginMethod: "mobile" };

      const r = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Something went wrong.");

      if (d.isNew && d.welcome) {
        setWelcomeGift(d.welcome);
        setShowWelcomeModal(true);
      } else {
        router.push("/dashboard");
      }
    } catch (e2: any) {
      setErr(String(e2.message || e2));
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#EFEBE0] flex flex-col font-sans selection:bg-[#0E331E] selection:text-white">
      {showCrmHeader && <CrmTopHeader activeTab="customer" />}
      <div className="flex-1 flex flex-col items-center justify-center p-3 sm:p-5 max-w-md w-full mx-auto">
        {/* Toast Notification */}
        {toast && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#1E1815] text-white px-4 py-2.5 rounded-full text-xs font-bold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
            <CheckCircle2 className="w-4 h-4 text-[#E5A93C]" />
            <span>{toast}</span>
          </div>
        )}

      {/* ============================================================== */}
      {/* 1. HERO ONBOARDING VIEW (Exact design matching reference)      */}
      {/* ============================================================== */}
      {view === "hero" && (
        <div className="w-full flex flex-col items-center">
          {/* Artwork (579 x 1024) in a rounded card. Buttons below are placed in % of the artwork. */}
          <div className="w-full relative overflow-hidden rounded-[28px] shadow-2xl border border-[#E2DBD0]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/welcome-hero.webp?v=2"
              alt={`${BRAND} — Loyalty Rewards`}
              className="w-full h-auto block select-none pointer-events-none"
              draggable={false}
            />

            {/* 1. JOIN NOW Button (Pill outline) */}
            <button
              onClick={() => {
                setMode("register");
                setView("form");
                setErr("");
              }}
              aria-label="Join now — Claim 10% off"
              className="absolute rounded-full cursor-pointer bg-transparent hover:bg-[#C8BAA6]/45 active:bg-[#C8BAA6]/70 transition-colors duration-200 focus:outline-none focus-visible:outline-none"
              style={{ left: "35.0%", top: "56.9%", width: "30.0%", height: "4.4%" }}
            />

            {/* 2. Already a member? View My Rewards */}
            <button
              onClick={() => {
                setMode("login");
                setView("form");
                setErr("");
              }}
              aria-label="Already a member? View My Rewards"
              className="absolute rounded-lg cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent focus:outline-none focus-visible:outline-none"
              style={{ left: "12.0%", top: "69.6%", width: "76.0%", height: "3.6%" }}
            />

            {/* 3. WhatsApp Contact Link (+971 52 812 2263) */}
            <button
              onClick={() => window.open("https://wa.me/971528122263", "_blank", "noopener,noreferrer")}
              aria-label="Contact Levante on WhatsApp: +971 52 812 2263"
              className="absolute cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent focus:outline-none focus-visible:outline-none rounded-full"
              style={{ left: "40.5%", top: "91.4%", width: "23.5%", height: "2.8%" }}
            />

            {/* 4. TikTok Icon */}
            <button
              onClick={() => window.open("https://www.tiktok.com/@artoflevante", "_blank", "noopener,noreferrer")}
              aria-label="Levante on TikTok: @artoflevante"
              className="absolute cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent focus:outline-none focus-visible:outline-none rounded-full"
              style={{ left: "37.4%", top: "94.5%", width: "4.6%", height: "2.8%" }}
            />

            {/* 5. Facebook Icon */}
            <button
              onClick={() => window.open("https://www.facebook.com/artoflevante", "_blank", "noopener,noreferrer")}
              aria-label="Levante on Facebook: @artoflevante"
              className="absolute cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent focus:outline-none focus-visible:outline-none rounded-full"
              style={{ left: "42.9%", top: "94.5%", width: "4.6%", height: "2.8%" }}
            />

            {/* 6. Instagram Icon & /artoflevante Text */}
            <button
              onClick={() => window.open("https://www.instagram.com/artoflevante", "_blank", "noopener,noreferrer")}
              aria-label="Levante on Instagram: @artoflevante"
              className="absolute cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent focus:outline-none focus-visible:outline-none rounded-md"
              style={{ left: "48.4%", top: "94.5%", width: "21.6%", height: "2.8%" }}
            />
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. REGISTRATION & LOGIN FORM VIEW                              */}
      {/* ============================================================== */}
      {view === "form" && (
        <div className="w-full bg-white rounded-3xl p-6 sm:p-7 shadow-xl border border-[#EAE3DC] transition-all">
          {/* Back to Hero Button */}
          <button
            onClick={() => {
              setView("hero");
              setErr("");
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A6E67] hover:text-[#1E1815] mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>

          {/* Brand Header inside Form */}
          <div className="flex items-center gap-3 mb-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/bc-roundel.png"
              alt="Levante"
              className="w-12 h-12 object-contain shrink-0"
            />
            <div>
              <div className="text-[9px] font-extrabold tracking-widest text-[#0E331E] uppercase">
                LEVANTE
              </div>
              <h2 className="text-xl font-black text-[#1E1815] leading-tight">
                {mode === "register" ? "Join the Loyalty Club" : "Sign In to Your Card"}
              </h2>
            </div>
          </div>

          <p className="text-xs text-[#7A6E67] mb-5 leading-relaxed">
            {mode === "register"
              ? `Register to unlock an instant ${programInfo.welcomeDiscountPercent}% welcome voucher and earn points on every visit.`
              : loginMethod === "email"
              ? "Sign in using your registered email address. We will send a 6-digit verification code to your inbox."
              : "Enter your registered mobile number to receive a secure WhatsApp / SMS login code."}
          </p>

          {/* Toggle Login Method: Mobile (default) vs Email */}
          {mode === "login" && (
            <div className="flex p-1 bg-[#FAF7F4] border border-[#EAE3DC] rounded-xl mb-4">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod("mobile");
                  setErr("");
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  loginMethod === "mobile"
                    ? "bg-[#0E331E] text-white shadow-xs"
                    : "text-[#7A6E67] hover:text-[#1E1815]"
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Mobile Number</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod("email");
                  setErr("");
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  loginMethod === "email"
                    ? "bg-[#0E331E] text-white shadow-xs"
                    : "text-[#7A6E67] hover:text-[#1E1815]"
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Address</span>
              </button>
            </div>
          )}

          <form onSubmit={sendCode} className="space-y-3.5">
            {mode === "login" && loginMethod === "email" ? (
              <div>
                <label className="block text-[10px] font-extrabold uppercase text-[#7A6E67] mb-1">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7A6E67] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={f.email}
                    onChange={setField("email")}
                    className="w-full pl-10 pr-3.5 h-11 text-sm bg-[#FAF7F4] border border-[#EAE3DC] rounded-xl text-[#1E1815] focus:outline-none focus:border-[#0E331E] font-medium"
                    required
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#7A6E67]">
                  A 6-digit verification code will be sent to your email inbox. Valid for 5 minutes.
                </p>
              </div>
            ) : null}
            {mode === "register" && (
              <div>
                <label className="block text-[10px] font-extrabold uppercase text-[#7A6E67] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Imran Sheikh"
                  value={f.name}
                  onChange={setField("name")}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F4] border border-[#EAE3DC] rounded-xl text-[#1E1815] focus:outline-none focus:border-[#0E331E] font-medium"
                  required
                />
              </div>
            )}

            {(mode === "register" || loginMethod === "mobile") && (
              <div>
                <label className="block text-[10px] font-extrabold uppercase text-[#7A6E67] mb-1">
                  Mobile Number
                </label>
              <div className="flex gap-2 items-center">
                <CountryCodePicker
                  value={f.countryCode}
                  onChange={(c, countryObj) => {
                    userManuallyChangedCountry.current = true;
                    const newCountry = countryObj || COUNTRIES.find((item) => item.code === c) || COUNTRIES[0];
                    setF((prev) => ({
                      ...prev,
                      countryCode: c,
                      mobile: prev.mobile.slice(0, newCountry.max),
                    }));
                  }}
                />
                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder={selectedCountry.placeholder || `${selectedCountry.max} digits without country code`}
                  value={f.mobile}
                  maxLength={selectedCountry.max}
                  onChange={handleMobileChange}
                  className="flex-1 min-w-0 px-4 h-11 text-base bg-[#FAF7F4] border border-[#EAE3DC] rounded-xl text-[#1E1815] font-mono font-bold focus:outline-none focus:border-[#0E331E] tracking-wide"
                  required
                />
              </div>

              {/* Helper Message & Counter */}
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#7A6E67]">
                <span className="font-medium text-[#7A6E67]">
                  Write number without country code{" "}
                  <span className="text-[#0E331E] font-bold">
                    ({selectedCountry.iso}: e.g. {selectedCountry.placeholder})
                  </span>
                </span>
                <span
                  className={`font-mono text-[11px] font-bold shrink-0 ${
                    f.mobile.length === selectedCountry.max
                      ? "text-emerald-700"
                      : f.mobile.length > 0 && f.mobile.length < selectedCountry.min
                      ? "text-amber-700"
                      : "text-[#7A6E67]"
                  }`}
                >
                  {f.mobile.length}/{selectedCountry.max}
                </span>
              </div>
            </div>
            )}

            {mode === "register" && (
              <>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-[#7A6E67] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={f.email}
                    onChange={setField("email")}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F4] border border-[#EAE3DC] rounded-xl text-[#1E1815] focus:outline-none focus:border-[#0E331E]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-[#7A6E67] mb-1">
                    Birthday (DD/MM/YYYY — for birthday surprises)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="DD/MM/YYYY"
                    value={f.birthday}
                    onChange={(e) => setF({ ...f, birthday: formatDmyInput(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FAF7F4] border border-[#EAE3DC] rounded-xl text-[#1E1815] font-mono focus:outline-none focus:border-[#0E331E]"
                  />
                </div>

                {branches.length > 0 && (
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-[#7A6E67] mb-1">
                      Preferred Home Branch
                    </label>
                    <select
                      value={f.branchId}
                      onChange={setField("branchId")}
                      className="w-full px-3.5 py-2.5 text-xs bg-[#FAF7F4] border border-[#EAE3DC] rounded-xl text-[#1E1815] focus:outline-none focus:border-[#0E331E] font-bold"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} {b.city ? `(${b.city})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 px-4 rounded-xl bg-[#0E331E] hover:bg-[#0A2617] text-white font-black text-sm uppercase tracking-wider shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 mt-2"
            >
              {busy ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Sending Code…
                </>
              ) : (
                <>
                  <span>{mode === "register" ? "Register & Get Voucher" : "Send Verification Code"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {err && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
              {err}
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-[#EAE3DC] text-center text-xs text-[#7A6E67]">
            {mode === "register" ? (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setErr("");
                  }}
                  className="font-bold text-[#0E331E] hover:underline cursor-pointer"
                >
                  Sign in here
                </button>
              </>
            ) : (
              <>
                New to the club?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setErr("");
                  }}
                  className="font-bold text-[#0E331E] hover:underline cursor-pointer"
                >
                  Join now & get rewards
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. VERIFICATION CODE (OTP) VIEW                                */}
      {/* ============================================================== */}
      {view === "code" && (
        <div className="w-full bg-white rounded-3xl p-5 sm:p-7 shadow-xl border border-[#EAE3DC] transition-all">
          <button
            onClick={() => {
              setView("form");
              setCode("");
              setErr("");
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A6E67] hover:text-[#1E1815] mb-3.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {mode === "login" && loginMethod === "email" ? "Change Email" : "Change Number"}
          </button>

          <h2 className="text-xl font-black text-[#1E1815] mb-1">
            Enter 6-digit Code
          </h2>
          <div className="mb-4 sm:mb-5 leading-relaxed">
            {deliveryChannel === "whatsapp" ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#25D366]/10 text-[#128C7E] border border-[#25D366]/20 font-bold text-xs mb-2">
                <MessageSquare className="w-3.5 h-3.5 text-[#128C7E]" />
                <span>Verification code sent via WhatsApp</span>
              </div>
            ) : deliveryChannel === "email" || (mode === "login" && loginMethod === "email") ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 font-bold text-xs mb-2">
                <Mail className="w-3.5 h-3.5 text-blue-600" />
                <span>Verification code sent to email inbox</span>
              </div>
            ) : null}
            <p className="text-xs text-[#7A6E67]">
              {mode === "login" && loginMethod === "email" ? (
                <>
                  We sent a 6-digit code to{" "}
                  <strong className="text-[#1E1815] font-bold">{f.email}</strong>
                </>
              ) : (
                <>
                  We sent a verification code to{" "}
                  <strong className="text-[#1E1815] font-bold">
                    +{f.countryCode} {f.mobile}
                  </strong>
                </>
              )}
            </p>


          </div>

          <form onSubmit={verify} className="space-y-4">
            <div>
              <input
                className="w-full py-3 sm:py-3.5 text-center text-2xl sm:text-3xl font-black tracking-[0.22em] sm:tracking-[0.35em] bg-[#FAF7F4] border-2 border-[#EAE3DC] focus:border-[#0E331E] rounded-2xl text-[#1E1815] focus:outline-none transition-all font-mono"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                autoFocus
              />
            </div>

            <button
              type="submit"
              disabled={busy || code.length < 6}
              className="w-full py-3.5 px-6 rounded-xl bg-[#0E331E] hover:bg-[#0A2617] text-white font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md disabled:opacity-50 transition-all cursor-pointer"
            >
              {busy ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Verifying…
                </>
              ) : (
                <>
                  <span>{mode === "register" ? "Confirm & Join Club" : "Confirm & Sign In"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-2 text-center text-xs">
              {resendTimer > 0 ? (
                <span className="text-[#7A6E67] font-medium">
                  Didn&apos;t receive code? Resend in{" "}
                  <strong className="text-[#1E1815] font-bold">{resendTimer}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resending}
                  className="font-bold text-[#0E331E] hover:underline cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
                  {resending ? "Resending Code…" : "Resend Verification Code"}
                </button>
              )}
            </div>
          </form>

          {resendSuccess && (
            <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold text-center flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {resendSuccess}
            </div>
          )}

          {devCode && (
            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              Development OTP: <span className="font-mono text-sm underline">{devCode}</span>
            </div>
          )}

          {err && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
              {err}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. WELCOME CELEBRATION MODAL FOR NEW REGISTRATIONS             */}
      {/* ============================================================== */}
      {showWelcomeModal && welcomeGift && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAE3DC] rounded-3xl p-5 sm:p-7 max-w-sm w-full max-h-[90dvh] overflow-y-auto shadow-2xl text-center space-y-4">
            {/* Celebration Mascot Header */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/bc-roundel.png"
              alt="Levante"
              className="w-20 h-20 object-contain mx-auto"
            />

            <div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-black uppercase tracking-wider">
                Membership Activated!
              </span>
              <h3 className="text-2xl font-black text-[#1E1815] tracking-tight mt-2">
                Welcome to Levante!
              </h3>
              <p className="text-xs text-[#7A6E67] mt-1">
                Your account is ready! We&apos;ve credited your welcome gifts directly to your new digital card:
              </p>
            </div>

            {/* Gifts Unlocked Cards */}
            <div className="space-y-2.5 text-left">
              {/* Gift 1: Welcome Bonus Points */}
              <div className="p-3.5 rounded-2xl bg-[#FAF7F4] border border-[#EAE3DC] flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C68A1E] to-[#9E690B] flex items-center justify-center text-white font-bold text-lg shadow-xs shrink-0">
                  🪙
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-sm text-[#1E1815]">
                    +{welcomeGift.bonusPoints} Welcome Points
                  </div>
                  <div className="text-[11px] text-[#7A6E67]">
                    Credited to wallet (Worth {welcomeGift.currency} {Number(welcomeGift.pointsAedValue || 0).toFixed(2)})
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">
                  Added!
                </span>
              </div>

              {/* Gift 2: Welcome Discount Voucher */}
              <div className="p-3.5 rounded-2xl bg-[#FAF7F4] border border-[#EAE3DC] flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0E331E] to-[#0A2617] flex items-center justify-center text-white font-bold text-lg shadow-xs shrink-0">
                  🏷️
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-sm text-[#1E1815]">
                    {welcomeGift.discountPercent}% Welcome Voucher
                  </div>
                  <div className="text-[11px] text-[#7A6E67]">
                    Ready to use on your first order
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">
                  Unlocked!
                </span>
              </div>
            </div>

            {/* Action Button */}
            <button
              onClick={() => router.push("/dashboard")}
              className="w-full py-3.5 px-6 rounded-2xl bg-[#0E331E] hover:bg-[#0A2617] text-white font-black text-sm uppercase tracking-wider shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Open My Digital Card</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* PWA Install Guide Modal */}
      <InstallGuideModal
        isOpen={showInstallGuide}
        onClose={() => setShowInstallGuide(false)}
        onTriggerNative={triggerInstall}
        isNativeAvailable={isInstallable}
      />
      </div>
    </div>
  );
}

export default function HomePage() {
  return <CustomerPortalContent showCrmHeader={false} />;
}
