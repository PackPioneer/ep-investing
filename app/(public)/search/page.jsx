"use client";

import { useEffect, useState, Suspense } from "react";
import { formatSector } from "@/lib/sectors";
import { investorPath } from "@/lib/slug";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, Building2, Wallet, FileText, Loader2, ArrowLeft, MapPin, Calendar, ChevronRight, Globe, TrendingUp, Users, SlidersHorizontal, X, BadgeCheck } from "lucide-react";
import Link from "next/link";
import posthog from "posthog-js";

const getAvatarColor = (name) => {
  const colors = [
    "bg-emerald-100 text-emerald-700",
    "bg-blue-100 text-blue-700",
    "bg-violet-100 text-violet-700",
    "bg-amber-100 text-amber-700",
    "bg-rose-100 text-rose-700",
    "bg-teal-100 text-teal-700",
  ];
  const i = (name?.charCodeAt(0) || 0) % colors.length;
  return colors[i];
};

const INDUSTRY_FILTERS = [
  "nuclear_technologies", "electric_aviation", "battery_storage", "energy_storage",
  "green_hydrogen", "green_ammonia", "wind_energy", "solar", "geothermal_energy",
  "industrial_decarbonization", "ev_charging", "carbon_credits",
  "clean_cooking", "carbon_capture_storage", "direct_air_capture", "saf_efuels", "grid_storage", "grid_monitoring", "grid_construction",
  "electric_vehicles", "agtech", "maritime_shipping", "fintech", "information_services", "energy_generation", "energy_efficiency", "energy_management"
];

const STAGE_OPTIONS = ["pre_seed","seed","series_a","series_b","series_c","growth","public"];
const GEO_OPTIONS = ["us","europe","asia","africa","latam","mena","global"];
const GEO_LABELS_MAP = { us:"🇺🇸 US", europe:"🇪🇺 Europe", asia:"🌏 Asia", africa:"🌍 Africa", latam:"🌎 LatAm", mena:"🌍 MENA", global:"🌐 Global" };
const MODEL_OPTIONS = ["b2b","b2c","b2g","hardware","software","project_developer","marketplace"];

const STAGE_COLORS = {
  pre_seed:  "bg-slate-100 text-slate-600",
  seed:      "bg-blue-100 text-blue-700",
  series_a:  "bg-violet-100 text-violet-700",
  series_b:  "bg-purple-100 text-purple-700",
  series_c:  "bg-fuchsia-100 text-fuchsia-700",
  growth:    "bg-emerald-100 text-emerald-700",
  public:    "bg-amber-100 text-amber-700",
  unknown:   "bg-slate-100 text-slate-500",
};

const STAGE_LABELS = {
  pre_seed: "Pre-Seed", seed: "Seed", series_a: "Series A",
  series_b: "Series B", series_c: "Series C", growth: "Growth",
  public: "Public", unknown: "Unknown",
};

const MODEL_LABELS = {
  b2b: "B2B", b2c: "B2C", b2g: "B2G", hardware: "Hardware",
  software: "Software", project_developer: "Project Dev",
  marketplace: "Marketplace", mixed: "Mixed",
};

const GEO_LABELS = {
  us: "🇺🇸 US", europe: "🇪🇺 Europe", asia: "🌏 Asia",
  africa: "🌍 Africa", latam: "🌎 LatAm", mena: "🌍 MENA",
  global: "🌐 Global", oceania: "🌏 Oceania",
};

function CompanyCard({ company }) {
  const tags = company.industry_tags || (company.sector ? [company.sector] : []);
  const stage = company.funding_stage;
  const model = company.business_model;
  const geos = company.target_geographies || [];
  const segments = company.customer_segment || [];

  return (
    <Link href={`/companies/${company.slug || company.id}`}
      className="bg-[#ffffff] border border-[#e8eaee] rounded-xl p-5 flex flex-col gap-3 hover:border-[#2d6a4f] hover:bg-[#fafbfc] transition-all group">

      {/* Top row: logo + name + chevron */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {company.logo_url ? (
            <>
              <img src={company.logo_url} alt={company.name} className="w-9 h-9 rounded-lg object-contain bg-white p-1 flex-shrink-0" onError={e => { e.target.style.display="none"; e.target.nextSibling.style.display="flex"; }} />
              <div style={{display:"none"}} className="w-9 h-9 rounded-lg bg-[#e8eaee] flex items-center justify-center text-sm font-bold text-[#2d6a4f] flex-shrink-0">{(company.name||company.url||"?")[0].toUpperCase()}</div>
            </>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-[#e8eaee] flex items-center justify-center text-sm font-bold text-[#2d6a4f] flex-shrink-0">
              {(company.name || company.url || "?")[0].toUpperCase()}
            </div>
          )}
          <h3 className="font-semibold text-[#0f1a14] text-sm group-hover:text-[#2d6a4f] transition-colors leading-snug inline-flex items-center gap-1.5">
            {company.name || company.url}
            {(company.claim_status === "approved" || company.clerk_organization_id || company.claimed_by_clerk_user_id || company.clerk_user_id) && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#2d6a4f] bg-[#eef7f1] border border-[#cce5d6] rounded-full px-1.5 py-0.5 flex-shrink-0">
                <BadgeCheck size={11} /> Claimed
              </span>
            )}
          </h3>
        </div>
        <ChevronRight size={14} className="text-[#718096] group-hover:text-[#2d6a4f] flex-shrink-0 mt-0.5 transition-colors" />
      </div>

      {/* Badges row: stage + model + industry tags */}
      <div className="flex flex-wrap gap-1.5">
        {stage && stage !== 'unknown' && (
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STAGE_COLORS[stage] || STAGE_COLORS.unknown}`}>
            {STAGE_LABELS[stage] || stage}
          </span>
        )}
        {model && (MODEL_LABELS[model] || model.length <= 20) && (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#c8d8cc] bg-[#f2f4f6] text-[#2d6a4f]">
            {MODEL_LABELS[model] || model}
          </span>
        )}
        {tags.slice(0, 2).map(tag => (
          <span key={tag} className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#c8d8cc] bg-[#f2f4f6] text-[#4a5568]">
            {formatSector(tag)}
          </span>
        ))}
      </div>

      {/* Long business-model prose: render as a clean block, not a pill */}
      {model && !MODEL_LABELS[model] && model.length > 20 && (
        <div className="bg-[#f4f6f9] border border-[#e8eaee] rounded-lg px-3 py-2">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[#718096] mb-1">Business model</p>
          <p className="text-xs text-[#4a5568] leading-relaxed line-clamp-3 font-light">{model}</p>
        </div>
      )}

      {/* Description */}
      {(company.description || company.core_technology) && (
        <p className="text-xs text-[#4a5568] leading-relaxed line-clamp-2 font-light">
          {company.description || company.core_technology}
        </p>
      )}

      {/* Signal badges */}
      {(company.looking_to_raise || company.is_hiring || company.seeking_partnerships) && (
        <div className="flex flex-wrap gap-1.5">
          {company.looking_to_raise && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
              Raising
            </span>
          )}
          {company.is_hiring && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 flex items-center gap-1">
              Hiring
            </span>
          )}
          {company.seeking_partnerships && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
              Partnerships
            </span>
          )}
        </div>
      )}
{company.show_contact && company.primary_contact_email && (
  <span className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-full bg-[#f2f4f6] border border-[#c8d8cc] text-[#2d6a4f]">
    <span className="w-1.5 h-1.5 rounded-full bg-[#2d6a4f]" />
    Open to contact
  </span>
)}
      {/* Customer segments */}
      {segments.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <Users size={10} className="text-[#718096]" />
          {segments.slice(0, 3).map(s => (
            <span key={s} className="text-[10px] text-[#718096] font-mono capitalize">
              {s}
            </span>
          ))}
        </div>
      )}

      {/* Bottom row: location + founding year + geographies */}
      <div className="flex items-center gap-3 mt-auto flex-wrap">
        {(company.location) && (
          <span className="text-[10px] text-[#718096] flex items-center gap-1 font-mono">
            <MapPin size={10} /> {company.location}
          </span>
        )}
        {company.founding_year && (
          <span className="text-[10px] text-[#718096] flex items-center gap-1 font-mono">
            <Calendar size={10} /> {company.founding_year}
          </span>
        )}
        {geos.slice(0, 2).map(g => (
          <span key={g} className="text-[10px] text-[#718096] font-mono">
            {GEO_LABELS[g] || g}
          </span>
        ))}
      </div>
    </Link>
  );
}

function InvestorCard({ investor }) {
  return (
    <Link href={investorPath(investor)}
      className="bg-[#ffffff] border border-[#e8eaee] rounded-xl p-5 flex flex-col gap-3 hover:border-[#2d6a4f] hover:bg-[#fafbfc] transition-all group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {investor.logo_url ? (
            <>
              <img src={investor.logo_url} alt={investor.name} className="w-9 h-9 rounded-lg object-contain bg-white p-1 flex-shrink-0" onError={e => { e.target.style.display="none"; e.target.nextSibling.style.display="flex"; }} />
              <div style={{display:"none"}} className="w-9 h-9 rounded-lg bg-[#e8eaee] flex items-center justify-center text-sm font-bold text-[#2d6a4f] flex-shrink-0">{(investor.name||"?")[0].toUpperCase()}</div>
            </>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-[#e8eaee] flex items-center justify-center text-sm font-bold text-[#2d6a4f] flex-shrink-0">
              {(investor.name || "?")[0].toUpperCase()}
            </div>
          )}
          <h3 className="font-semibold text-[#0f1a14] text-sm group-hover:text-[#2d6a4f] transition-colors">
            {investor.name}
          </h3>
        </div>
        <ChevronRight size={14} className="text-[#718096] group-hover:text-[#2d6a4f] flex-shrink-0 mt-0.5 transition-colors" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#c8d8cc] bg-[#f2f4f6] text-[#4a5568]">
          VC Firm
        </span>
        {investor.fund_size && (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#c8d8cc] bg-emerald-50 text-emerald-700">
            {investor.fund_size}
          </span>
        )}
        {(investor.investment_stages || []).slice(0, 2).map(s => (
          <span key={s} className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#c8d8cc] bg-[#f2f4f6] text-[#4a5568]">
            {s.replace(/_/g, " ")}
          </span>
        ))}
      </div>
      {investor.description && (
        <p className="text-xs text-[#4a5568] leading-relaxed line-clamp-2 font-light">{investor.description}</p>
      )}
    </Link>
  );
}

function GrantCard({ grant }) {
  return (
    <Link href={grant.application_url || grant.url || "/grants"} target="_blank" rel="noopener noreferrer"
    className="bg-[#ffffff] border border-[#e8eaee] rounded-xl p-5 flex flex-col gap-3 hover:border-[#2d6a4f] hover:bg-[#fafbfc] transition-all group">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-[#0f1a14] text-sm group-hover:text-[#2d6a4f] transition-colors leading-snug">
          {grant.title || grant.name}
        </h3>
        <ChevronRight size={14} className="text-[#718096] group-hover:text-[#2d6a4f] flex-shrink-0 mt-0.5 transition-colors" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {grant.funder_name && (
          <span className="text-xs text-[#4a5568] font-mono">Funder: {grant.funder_name}</span>
        )}
        {grant.amount && (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {grant.amount}
          </span>
        )}
      </div>
      {grant.deadline_date && (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[rgba(255,150,80,0.1)] text-[#ff9650] border border-[rgba(255,150,80,0.2)] self-start">
          Deadline: {new Date(grant.deadline_date).toLocaleDateString()}
        </span>
      )}
      {grant.description && (
        <p className="text-xs text-[#4a5568] leading-relaxed line-clamp-2 font-light">{grant.description}</p>
      )}
    </Link>
  );
}

function FilterChip({ label, active, onClick }) {
  return (
    <button onClick={onClick}
      className={`text-xs font-mono px-3 py-1.5 rounded-full border transition-all flex items-center gap-1 ${
        active
          ? "border-[#2d6a4f] bg-[rgba(45,106,79,0.08)] text-[#2d6a4f]"
          : "border-[#c8d8cc] bg-[#f2f4f6] text-[#4a5568] hover:border-[#2d6a4f] hover:text-[#2d6a4f]"
      }`}>
      {label}
      {active && <X size={10} className="ml-0.5" />}
    </button>
  );
}

function SearchResults() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const [results, setResults] = useState({ companies: [], investors: [], grants: [] });
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [inputValue, setInputValue] = useState(query);
  // `term` is the committed search that's actually fetched/displayed. It is the
  // source of truth (not the URL), because router.push() to the same /search
  // path with only a changed ?q is a no-op in the App Router and won't re-run
  // the URL-keyed effect. Every handler sets `term` + runs the fetch directly.
  const [term, setTerm] = useState(query);
  const [activeTab, setActiveTab] = useState("companies");
  const [showFilters, setShowFilters] = useState(false);

  // Filter state
  const [industryFilter, setIndustryFilter] = useState(null);
  const [stageFilter, setStageFilter] = useState(null);
  const [geoFilter, setGeoFilter] = useState(null);
  const [modelFilter, setModelFilter] = useState(null);
  const [signalFilter, setSignalFilter] = useState(null); // "raising" | "hiring" | "partnerships"

  // Runs the actual search. Called directly by every handler so the fetch never
  // depends on the URL changing (which router.push can't do on the same path).
  const runSearch = (q) => {
    setLoading(true);
    setPage(1);
    const url = `/api/search?q=${encodeURIComponent(q)}&page=1`;
    fetch(url)
      .then(r => r.json())
      .then(data => { setResults(data); setMeta(data.meta || {}); setLoading(false); })
      .catch(() => setLoading(false));
  };

  // Initial fetch on mount.
  useEffect(() => {
    runSearch(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync to external URL changes only (shared links, homepage nav, back/forward).
  // In-page searches set `term` themselves, so query===term here and we skip —
  // avoiding a duplicate fetch.
  useEffect(() => {
    if (query !== term) {
      setTerm(query);
      setInputValue(query);
      runSearch(query);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const loadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    const url = `/api/search?q=${encodeURIComponent(term)}&page=${nextPage}`;
    const data = await fetch(url).then(r => r.json());
    setResults(prev => ({
      companies: [...prev.companies, ...(data.companies || [])],
      investors: [...prev.investors, ...(data.investors || [])],
      grants: [...prev.grants, ...(data.grants || [])],
    }));
    setMeta(data.meta || {});
    setPage(nextPage);
    setLoadingMore(false);
  };
  const handleSearch = (e) => {
    if (e?.preventDefault) e.preventDefault();
    const q = inputValue.trim();
    setTerm(q);
    runSearch(q);
    try { posthog.capture("search_performed", { query: q, source: "search_page" }); } catch {}
    // Keep the URL shareable; harmless no-op visually when already on /search.
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search?q=");
  };

  const clearAllFilters = () => {
    setIndustryFilter(null); setStageFilter(null);
    setGeoFilter(null); setModelFilter(null); setSignalFilter(null);
  };

  // Applying a filter drops any active text search, so the filter runs against
  // the whole database instead of just the current search results.
  const dropQuery = () => { if (term) { setInputValue(""); setTerm(""); runSearch(""); router.push("/search?q="); } };

  const activeFilterCount = [industryFilter, stageFilter, geoFilter, modelFilter, signalFilter].filter(Boolean).length;

  // Client-side filtering
  const allCompanies = results.companies || [];
  const allInvestors = results.investors || [];
  const allGrants = results.grants || [];

  const companies = allCompanies.filter(c => {
    if (industryFilter && !(c.industry_tags || []).includes(industryFilter)) return false;
    if (stageFilter && c.funding_stage !== stageFilter) return false;
    if (geoFilter && !(c.target_geographies || []).includes(geoFilter)) return false;
    if (modelFilter && c.business_model !== modelFilter) return false;
    if (signalFilter === "raising" && !c.looking_to_raise) return false;
    if (signalFilter === "hiring" && !c.is_hiring) return false;
    if (signalFilter === "partnerships" && !c.seeking_partnerships) return false;
    return true;
  });

  const investors = allInvestors.filter(i => {
    if (geoFilter && !(i.geographies || []).map(g => g.toLowerCase()).includes(geoFilter)) return false;
    return true;
  });

  const grants = allGrants.filter(g => {
    if (industryFilter && !(g.tags || []).includes(industryFilter)) return false;
    return true;
  });

  const tabs = [
    { id: "companies", label: "Companies", count: companies.length >= 1000 ? "1,300+" : companies.length, icon: Building2 },
    { id: "investors", label: "Investors", count: investors.length, icon: Wallet },
    { id: "grants", label: "Grants", count: grants.length, icon: FileText },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-[#4a5568] hover:text-[#0f1a14] transition-colors mb-6">
          <ArrowLeft size={14} /> Back to home
        </Link>
        <form onSubmit={handleSearch} className="flex max-w-2xl bg-[#ffffff] border border-[#dbdfe4] rounded-xl overflow-hidden focus-within:border-[#2d6a4f] focus-within:shadow-[0_0_0_3px_rgba(45,106,79,0.12)] transition-all mb-4">
          <div className="flex items-center flex-1 px-4 gap-3">
            <Search size={15} className="text-[#718096] flex-shrink-0" />
            <input
              name="q"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleSearch(e); } }}
              placeholder="Search companies, investors, grants…"
              className="w-full py-3.5 bg-transparent outline-none text-sm text-[#0f1a14] placeholder-[#718096]"
            />
            {(inputValue || term) && (
              <button type="button" aria-label="Clear search"
                onClick={() => { setInputValue(""); clearAllFilters(); setTerm(""); runSearch(""); router.push("/search"); }}
                className="text-[#718096] hover:text-[#0f1a14] flex-shrink-0 transition-colors">
                <X size={15} />
              </button>
            )}
          </div>
          <button type="button" onClick={handleSearch} className="bg-[#2d6a4f] text-[#f6f7f9] font-semibold text-sm px-5 hover:bg-[#235a40] transition-colors">
            Search
          </button>
        </form>

        {/* Filter toggle bar */}
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-full border transition-all ${
              showFilters || activeFilterCount > 0
                ? "border-[#2d6a4f] bg-[rgba(45,106,79,0.08)] text-[#2d6a4f]"
                : "border-[#c8d8cc] bg-[#f2f4f6] text-[#4a5568] hover:border-[#2d6a4f]"
            }`}>
            <SlidersHorizontal size={11} />
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>
          {activeFilterCount > 0 && (
            <button onClick={clearAllFilters} className="text-xs text-[#718096] hover:text-[#e53e3e] transition-colors font-mono flex items-center gap-1">
              <X size={11} /> Clear all
            </button>
          )}
        </div>

        {/* Expandable filter panel */}
        {showFilters && (
          <div className="bg-white border border-[#e8eaee] rounded-xl p-5 mb-4 flex flex-col gap-4">

            {/* Industry */}
            <div>
              <p className="text-[10px] font-mono text-[#718096] uppercase tracking-wider mb-2">Industry</p>
              <div className="flex flex-wrap gap-1.5">
                {INDUSTRY_FILTERS.map(tag => (
                  <FilterChip key={tag} label={formatSector(tag)}
                    active={industryFilter === tag}
                    onClick={() => {
                      const next = industryFilter === tag ? null : tag;
                      setIndustryFilter(next);
                      if (next) { dropQuery(); posthog.capture("search_filter_applied", { filter_type: "industry", filter_value: next, query }); }
                    }} />
                ))}
              </div>
            </div>

            {/* Funding stage — companies only */}
            {activeTab === "companies" && (
              <div>
                <p className="text-[10px] font-mono text-[#718096] uppercase tracking-wider mb-2">Funding Stage</p>
                <div className="flex flex-wrap gap-1.5">
                  {STAGE_OPTIONS.map(s => (
                    <FilterChip key={s} label={STAGE_LABELS[s]}
                      active={stageFilter === s}
                      onClick={() => { const next = stageFilter === s ? null : s; setStageFilter(next); if (next) dropQuery(); }} />
                  ))}
                </div>
              </div>
            )}

            {/* Geography */}
            <div>
              <p className="text-[10px] font-mono text-[#718096] uppercase tracking-wider mb-2">Geography</p>
              <div className="flex flex-wrap gap-1.5">
                {GEO_OPTIONS.map(g => (
                  <FilterChip key={g} label={GEO_LABELS_MAP[g]}
                    active={geoFilter === g}
                    onClick={() => { const next = geoFilter === g ? null : g; setGeoFilter(next); if (next) dropQuery(); }} />
                ))}
              </div>
            </div>

            {/* Business model — companies only */}
            {activeTab === "companies" && (
              <div>
                <p className="text-[10px] font-mono text-[#718096] uppercase tracking-wider mb-2">Business Model</p>
                <div className="flex flex-wrap gap-1.5">
                  {MODEL_OPTIONS.map(m => (
                    <FilterChip key={m} label={MODEL_LABELS[m]}
                      active={modelFilter === m}
                      onClick={() => { const next = modelFilter === m ? null : m; setModelFilter(next); if (next) dropQuery(); }} />
                  ))}
                </div>
              </div>
            )}

            {/* Signals — companies only */}
            {activeTab === "companies" && (
              <div>
                <p className="text-[10px] font-mono text-[#718096] uppercase tracking-wider mb-2">Signals</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: "raising", label: "Raising" },
                    { key: "hiring", label: "Hiring" },
                    { key: "partnerships", label: "Partnerships" },
                  ].map(s => (
                    <FilterChip key={s.key} label={s.label}
                      active={signalFilter === s.key}
                      onClick={() => { const next = signalFilter === s.key ? null : s.key; setSignalFilter(next); if (next) dropQuery(); }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-6">
        <h1 style={{ fontFamily: 'var(--font-display), sans-serif' }} className="text-2xl text-[#0f1a14]">
          {term ? <>Results for <em className="text-[#2d6a4f]">"{term}"</em></> : "Browse all"}
        </h1>
      </div>

      <div className="flex gap-1 mb-6 bg-[#ffffff] border border-[#e8eaee] rounded-xl p-1 w-fit">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? "bg-[#2d6a4f] text-[#f6f7f9]"
                : "text-[#4a5568] hover:text-[#0f1a14]"
            }`}>
            <tab.icon size={14} />
            {tab.label}
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-mono ${
              activeTab === tab.id ? "bg-[#f6f7f9]/20 text-[#f6f7f9]" : "bg-[#e8eaee] text-[#718096]"
            }`}>{tab.count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <Loader2 className="animate-spin text-[#2d6a4f]" size={32} />
          <p className="text-[#4a5568] text-sm font-mono">Scanning the ecosystem…</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeTab === "companies" && (
            companies.length > 0
              ? companies.map(c => <CompanyCard key={c.id} company={c} />)
              : <div className="col-span-3 text-center py-20 text-[#718096] font-mono text-sm">No companies match these filters</div>
          )}
          {activeTab === "investors" && (
            investors.length > 0
              ? investors.map(i => <InvestorCard key={i.id} investor={i} />)
              : <div className="col-span-3 text-center py-20 text-[#718096] font-mono text-sm">No investors match these filters</div>
          )}
          {activeTab === "grants" && (
            grants.length > 0
              ? grants.map(g => <GrantCard key={g.id} grant={g} />)
              : <div className="col-span-3 text-center py-20 text-[#718096] font-mono text-sm">No grants match these filters</div>
          )}
  </div>
      )}
      {!loading && (
        <div className="col-span-3 flex justify-center mt-6">
          {activeTab === "companies" && allCompanies.length < (meta.companiesTotal || 0) && (
            <button onClick={loadMore} disabled={loadingMore}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl border border-[#2d6a4f] text-[#2d6a4f] text-sm font-mono hover:bg-[rgba(45,106,79,0.08)] transition-all disabled:opacity-50">
              {loadingMore ? <Loader2 size={14} className="animate-spin" /> : null}
              {loadingMore ? "Loading…" : `Load more (${meta.companiesTotal - allCompanies.length} remaining)`}
            </button>
          )}
          {activeTab === "investors" && allInvestors.length < (meta.investorsTotal || 0) && (
            <button onClick={loadMore} disabled={loadingMore}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl border border-[#2d6a4f] text-[#2d6a4f] text-sm font-mono hover:bg-[rgba(45,106,79,0.08)] transition-all disabled:opacity-50">
              {loadingMore ? <Loader2 size={14} className="animate-spin" /> : null}
              {loadingMore ? "Loading…" : `Load more (${meta.investorsTotal - allInvestors.length} remaining)`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#0f1a14]" style={{ fontFamily: "var(--font-geist-sans), sans-serif" }}>
      <Suspense fallback={
        <div className="flex items-center justify-center py-32">
          <Loader2 className="animate-spin text-[#2d6a4f]" size={32} />
        </div>
      }>
        <SearchResults />
      </Suspense>
    </div>
  );
}
