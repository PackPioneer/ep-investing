"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { investorPath } from "@/lib/slug";

const FOCUSES = ["All", "solar", "wind", "hydrogen", "nuclear", "battery tech", "electric vehicles", "carbon capture", "decarbonization", "renewables", "climate", "water", "mobility", "circular economy", "food tech"];

// Investment-round options (canonical). The source data is messy
// ("seed"/"Seed", "series_a"/"Series A"/"series-a", "pre-seed"…), so we map every
// raw value to one of these keys before filtering.
const STAGE_OPTIONS = [
  { value: "pre_seed", label: "Pre-Seed" },
  { value: "seed", label: "Seed" },
  { value: "series_a", label: "Series A" },
  { value: "series_b", label: "Series B" },
  { value: "series_c", label: "Series C" },
  { value: "growth", label: "Growth" },
  { value: "early_stage", label: "Early Stage" },
  { value: "late_stage", label: "Late Stage" },
  { value: "infrastructure", label: "Infrastructure" },
  { value: "private_equity", label: "Private Equity" },
  { value: "debt", label: "Debt" },
];

const STAGE_ALIASES = {
  pre_seed: "pre_seed", preseed: "pre_seed", pre_series_a: "pre_seed",
  seed: "seed",
  series_a: "series_a", a: "series_a",
  series_b: "series_b", b: "series_b",
  series_c: "series_c", c: "series_c",
  growth: "growth", growth_equity: "growth",
  early_stage: "early_stage",
  late_stage: "late_stage",
  infrastructure: "infrastructure",
  private_equity: "private_equity", buyout: "private_equity", pe: "private_equity",
  debt: "debt", private_debt: "debt", venture_debt: "debt",
};

const normalizeStage = (s) => {
  const t = String(s || "").toLowerCase().trim().replace(/[\s\-]+/g, "_");
  return STAGE_ALIASES[t] || t;
};

function InvestorCard({ investor }) {
  const website = investor.url || investor.website;
  const domain = website ? new URL(website).hostname.replace("www.", "") : null;

  return (
    <Link href={investorPath(investor)} className="bg-white border border-[#e8eaee] rounded-xl p-6 flex flex-col gap-4 hover:border-[#2d6a4f] hover:shadow-sm transition-all group">
      <div className="flex items-start gap-3">
        {investor.logo_url ? (
          <img src={investor.logo_url} alt={investor.name}
            onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }}
            className="w-10 h-10 object-contain rounded-lg border border-[#e8eaee] p-1 bg-white flex-shrink-0" />
        ) : null}
        <div className={`w-10 h-10 rounded-lg bg-[#f2f4f6] items-center justify-center text-sm font-bold text-[#2d6a4f] flex-shrink-0 ${investor.logo_url ? "hidden" : "flex"}`}>
          {(investor.name || "?")[0].toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-[#0f1a14] text-sm leading-snug group-hover:text-[#2d6a4f] transition-colors">
            {investor.name}
          </h3>
          <div className="flex items-center gap-2 flex-wrap mt-0.5">
            {investor.type && (
              <span className="text-[10px] font-mono text-[#718096] capitalize">
                {investor.type.replace(/_/g, " ")}
              </span>
            )}
            {domain && (
              <span className="text-[10px] font-mono text-[#a0aec0]">· {domain}</span>
            )}
          </div>
        </div>
      </div>

      {investor.description && (
        <p className="text-xs text-[#4a5568] leading-relaxed line-clamp-3 font-light">
          {investor.description}
        </p>
      )}

      {/* Focus areas */}
      {investor.climate_focus_areas?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {investor.climate_focus_areas.slice(0, 3).map((f, i) => (
            <span key={i} className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[rgba(45,106,79,0.06)] border border-[#c8d8cc] text-[#2d6a4f]">
              {f}
            </span>
          ))}
        </div>
      )}

      {/* Extra info row */}
      <div className="flex flex-wrap gap-3 text-[10px] font-mono text-[#718096]">
        {investor.investment_stages?.length > 0 && (
          <span> {investor.investment_stages.join(", ")}</span>
        )}
        {investor.fund_size && (
          <span> {investor.fund_size}</span>
        )}
        {investor.sweet_spot_check_size && (
          <span> {investor.sweet_spot_check_size}</span>
        )}
        {investor.geographies?.length > 0 && (
          <span> {investor.geographies.slice(0, 2).join(", ")}</span>
        )}
      </div>

      <div className="mt-auto pt-3 border-t border-[#e8eaee] flex items-center justify-between">
        {website ? (
          <span onClick={(e) => { e.stopPropagation(); e.preventDefault(); window.open(website, "_blank", "noopener,noreferrer"); }}
            className="text-xs text-[#2d6a4f] font-medium hover:underline cursor-pointer">
            {domain || "Visit website"}
          </span>
        ) : (
          <span className="text-xs text-[#a0aec0] font-mono">No website</span>
        )}
        <span className="text-[10px] font-mono text-[#718096] group-hover:text-[#2d6a4f] transition-colors">View profile →</span>
      </div>
    </Link>
  );
}

export default function InvestorsPage() {
  const [investors, setInvestors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("All");
  const [stage, setStage] = useState("All");
  // Show 50, then "Load more" reveals the next 50.
  const PAGE_SIZE = 50;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Reset to the first 50 whenever the filtered list changes.
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [search, industry, stage]);

  useEffect(() => {
    fetch("/api/investors")
      .then(r => r.json())
      .then(data => { setInvestors(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = investors.filter(inv => {
    const matchSearch = !search ||
      inv.name?.toLowerCase().includes(search.toLowerCase()) ||
      inv.description?.toLowerCase().includes(search.toLowerCase()) ||
      inv.climate_focus_areas?.some(f => f.toLowerCase().includes(search.toLowerCase()));
    const matchIndustry = industry === "All" ||
      inv.climate_focus_areas?.some(f => f.toLowerCase().includes(industry.toLowerCase()));
    const matchStage = stage === "All" ||
      (inv.investment_stages || []).some(s => normalizeStage(s) === stage);
    return matchSearch && matchIndustry && matchStage;
  });

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#0f1a14]" style={{ fontFamily: "var(--font-geist-sans), sans-serif" }}>
      <div className="max-w-6xl mx-auto px-6 py-16">

        <div className="flex items-end justify-between gap-6 flex-wrap mb-10">
          <div>
            <h1 style={{ fontFamily: 'var(--font-display), sans-serif' }} className="text-5xl text-[#0f1a14] mb-2">
              Climate Investors
            </h1>
            <p className="text-[#4a5568] text-base font-light max-w-xl">
              VCs, angel investors, family offices, and philanthropic funds
            </p>
          </div>
          <div className="text-right">
            <div style={{ fontFamily: 'var(--font-display), sans-serif' }} className="text-4xl text-[#2d6a4f]">{investors.length}</div>
            <div className="text-xs font-mono text-[#718096]">investors tracked</div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="flex items-center gap-3 flex-1 bg-white border border-[#dbdfe4] rounded-xl px-4 py-3 focus-within:border-[#2d6a4f] transition-all max-w-md">
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, focus, or sector…"
              className="flex-1 bg-transparent text-sm text-[#0f1a14] placeholder-[#a0aec0] outline-none" />
          </div>
          <div className="flex flex-wrap gap-3">
            {/* Round / stage dropdown */}
            <div className="relative">
              <select value={stage} onChange={e => setStage(e.target.value)}
                className="appearance-none text-sm font-medium pl-4 pr-9 py-3 rounded-xl border border-[#dbdfe4] bg-white text-[#0f1a14] cursor-pointer outline-none focus:border-[#2d6a4f] hover:border-[#2d6a4f] transition-all">
                <option value="All">All rounds</option>
                {STAGE_OPTIONS.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#718096]" width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>

            {/* Industry dropdown */}
            <div className="relative">
              <select value={industry} onChange={e => setIndustry(e.target.value)}
                className="appearance-none text-sm font-medium pl-4 pr-9 py-3 rounded-xl border border-[#dbdfe4] bg-white text-[#0f1a14] cursor-pointer outline-none focus:border-[#2d6a4f] hover:border-[#2d6a4f] transition-all capitalize">
                {FOCUSES.map(f => (
                  <option key={f} value={f}>{f === "All" ? "All industries" : f}</option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#718096]" width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>

            {(stage !== "All" || industry !== "All" || search) && (
              <button onClick={() => { setStage("All"); setIndustry("All"); setSearch(""); }}
                className="text-xs font-mono px-3 py-2 rounded-lg border border-[#e8eaee] bg-white text-[#718096] hover:text-[#e53e3e] hover:border-[#e53e3e] transition-all">
                Clear
              </button>
            )}
          </div>
        </div>

        {!loading && (
          <p className="text-xs font-mono text-[#718096] mb-5">
            {filtered.length} investor{filtered.length !== 1 ? "s" : ""}
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="bg-white border border-[#e8eaee] rounded-xl p-6 h-52 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-[#e8eaee] rounded-2xl bg-white">
            <p className="text-[#718096] text-sm">No investors found</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.slice(0, visibleCount).map(inv => <InvestorCard key={inv.id} investor={inv} />)}
            </div>
            {filtered.length > visibleCount && (
              <div className="flex justify-center mt-8">
                <button onClick={() => setVisibleCount(v => v + PAGE_SIZE)}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl border border-[#2d6a4f] text-[#2d6a4f] text-sm font-mono hover:bg-[rgba(45,106,79,0.08)] transition-all">
                  Load more ({(filtered.length - visibleCount).toLocaleString()} more)
                </button>
              </div>
            )}
          </>
        )}

        <div className="mt-14 bg-white border border-[#e8eaee] rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 style={{ fontFamily: 'var(--font-display), sans-serif' }} className="text-2xl text-[#0f1a14] mb-1">
              Investing in climate?
            </h3>
            <p className="text-sm text-[#4a5568] font-light">
              Get matched to companies and co-investors aligned to your thesis.
            </p>
          </div>
          <Link href="/onboarding/investor"
            className="flex-shrink-0 flex items-center gap-2 bg-[#2d6a4f] text-white font-semibold text-sm rounded-lg px-6 py-3 hover:bg-[#235a40] transition-all">
            Get investor access →
          </Link>
        </div>

      </div>
    </div>
  );
}
