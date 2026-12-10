"use client";

import { useState, useEffect, createContext, useContext, useCallback } from "react";
import { X } from "lucide-react";
import { useUser } from "@clerk/nextjs";

const PaywallContext = createContext(null);

// Nudge starts showing on this date; before it, triggerPaywall is a no-op.
const NUDGE_START_DATE = new Date("2026-11-01");
// Blanket hard block disabled — gating is now per-feature (jobs/investor/releases),
// and Premium isn't available until Feb 15, so no non-dismissible lock before then.
const HARD_BLOCK_DATE = new Date("2099-01-01");

export function PaywallProvider({ children }) {
  const { user } = useUser();
  const [hasPayment, setHasPayment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stripe/check-payment")
      .then(r => r.json())
      .then(d => { setHasPayment(d.hasPayment); setLoading(false); })
      .catch(() => { setHasPayment(false); setLoading(false); });
  }, []);

  const triggerPaywall = useCallback(() => {
    // Nudge is disabled until NUDGE_START_DATE (pushed back with billing).
    if (new Date() < NUDGE_START_DATE) return;
    if (!hasPayment) setShowModal(true);
  }, [hasPayment]);

  const isHardBlock = new Date() >= HARD_BLOCK_DATE;

  const handleStripe = async () => {
    const email = user?.emailAddresses?.[0]?.emailAddress;
    if (!email) {
      window.location.href = "/sign-in";
      return;
    }
    try {
      const res = await fetch("/api/stripe/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, plan: "company" }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else throw new Error(data.message);
    } catch (err) {
      console.error("Stripe error:", err);
      alert("Something went wrong. Please try again.");
    }
  };

  return (
    <PaywallContext.Provider value={{ hasPayment, triggerPaywall, loading }}>
      {children}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: "rgba(15,26,20,0.6)" }}>
          <div className="bg-white rounded-2xl border border-[#e8eaee] max-w-md w-full p-8 relative">
            {!isHardBlock && (
              <button onClick={() => setShowModal(false)}
                className="absolute top-4 right-4 text-[#718096] hover:text-[#0f1a14] transition-colors">
                <X size={18} />
              </button>
            )}
            <div className="text-sm font-mono font-bold uppercase tracking-wide text-[#2d6a4f] text-center mb-2">Coming in 2027</div>
            <h2 style={{ fontFamily: "var(--font-display), sans-serif" }} className="text-2xl text-[#0f1a14] mb-2">
              EP Network Pro
            </h2>
            <p className="text-[#4a5568] text-sm leading-relaxed mb-4">
              Your profile and listing stay free. Pro unlocks more when it launches:
            </p>
            <ul className="text-sm text-[#4a5568] flex flex-col gap-2 mb-6">
              <li className="flex gap-2"><span className="text-[#2d6a4f]">•</span> Post open roles on the EP job board</li>
              <li className="flex gap-2"><span className="text-[#2d6a4f]">•</span> Investor relations — show your backers, what you&apos;re looking for, and an IR contact</li>
              <li className="flex gap-2"><span className="text-[#2d6a4f]">•</span> Publish full releases across the EP newsroom, not just your own page</li>
              <li className="flex gap-2"><span className="text-[#2d6a4f]">•</span> Put your profile in front of the right investors and partners</li>
              <li className="flex gap-2"><span className="text-[#2d6a4f]">•</span> Keep your page auto-updated from your website</li>
            </ul>
            <button onClick={() => setShowModal(false)}
              className="w-full flex items-center justify-center bg-[#2d6a4f] text-white font-semibold text-sm rounded-lg py-3 hover:bg-[#235a40] transition-all">
              Continue
            </button>
            <p className="text-xs text-[#2d6a4f] font-mono text-center mt-4">
              Available Feb. 15
            </p>
          </div>
        </div>
      )}
    </PaywallContext.Provider>
  );
}

export function usePaywall() {
  const ctx = useContext(PaywallContext);
  if (!ctx) throw new Error("usePaywall must be used within PaywallProvider");
  return ctx;
}
