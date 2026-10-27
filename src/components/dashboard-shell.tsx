import { useEffect, useState } from "react";
import {
  BarChart3,
  Calendar,
  ChevronDown,
  Globe,
  Home,
  LayoutGrid,
  Link2,
  MessageSquare,
  Settings,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import {
  DASHBOARD_COMING,
  DASHBOARD_NAV,
  SAMPLE_WINDOW,
  formatRangeLabel,
  projectOverview,
  projectSection,
  rangeFromInputs,
  readDashboardRange,
  writeDashboardRange,
  type DashboardBundle,
  type DashboardSectionId,
  type DateRange,
} from "@/lib/dashboard-model";
import { loadDashboardBundle } from "@/lib/dashboard-load";
import { DashboardOverview } from "@/components/dashboard-overview";
import { DashboardMentions } from "@/components/dashboard-mentions";
import { DashboardCitations } from "@/components/dashboard-citations";
import { DashboardCompetitors } from "@/components/dashboard-competitors";
import { DashboardRecommendations } from "@/components/dashboard-recommendations";
import { DashboardPromptAnalysis } from "@/components/dashboard-prompts";
import { DashboardSection } from "@/components/dashboard-section";
import { DashboardWebsiteAudit } from "@/components/dashboard-website-audit";
import { DashboardGrowth } from "@/components/dashboard-growth";
import { projectWebsiteAudit } from "@/lib/dashboard-website-audit";
import {
  projectGrowth,
  readGrowthTaskParam,
  readRecommendationEvidenceParam,
} from "@/lib/dashboard-growth";
import { projectCitations } from "@/lib/dashboard-citations";
import { projectCompetitors } from "@/lib/dashboard-competitors";
import { projectRecommendations } from "@/lib/dashboard-recommendations";
import { projectMentions } from "@/lib/dashboard-mentions";
import { projectPromptAnalysis } from "@/lib/dashboard-prompts";
import { presentDashboardAccess } from "@/lib/dashboard-access";

const ICONS = {
  overview: Home,
  mentions: MessageSquare,
  recommendations: LayoutGrid,
  citations: Link2,
  competitors: Users,
  "prompt-analysis": BarChart3,
  "website-audit": Globe,
} as const;

export function DashboardShell({
  section,
  bundle,
  search: searchProp,
}: {
  section: DashboardSectionId;
  bundle?: DashboardBundle;
  /** Query string, including `?`. Tests pass this. The page reads `window.location.search`. */
  search?: string;
}) {
  const [loaded, setLoaded] = useState<DashboardBundle | null>(bundle ?? null);
  const [range, setRange] = useState<DateRange>(SAMPLE_WINDOW);
  const [navOpen, setNavOpen] = useState(false);
  const [search, setSearch] = useState(searchProp ?? "");

  useEffect(() => {
    setRange(readDashboardRange());
  }, []);

  useEffect(() => {
    if (searchProp !== undefined) {
      setSearch(searchProp);
      return;
    }
    setSearch(window.location.search);
  }, [searchProp]);

  useEffect(() => {
    if (bundle) {
      setLoaded(bundle);
      return;
    }
    let cancelled = false;
    void loadDashboardBundle({ search: window.location.search }).then((next) => {
      if (!cancelled) setLoaded(next);
    });
    return () => {
      cancelled = true;
    };
  }, [bundle]);

  useEffect(() => {
    if (!loaded || loaded.mode !== "live" || !loaded.startWizard) return;
    if (window.location.pathname.replace(/\/+$/, "") === "/welcome") return;
    try {
      window.location.assign("/welcome");
    } catch {
      /* The link below remains when the browser blocks navigation. */
    }
  }, [loaded]);

  function applyRange(next: DateRange) {
    setRange(next);
    writeDashboardRange(next);
  }

  return (
    <div
      data-testid="dashboard-shell"
      className="min-h-screen bg-[#f3f1fa] font-[Inter,'Instrument_Sans',ui-sans-serif,system-ui,sans-serif] text-[#16132b]"
    >
      <div className="flex min-h-screen">
        <aside className="hidden w-[236px] shrink-0 flex-col border-r border-[#ebe7f4] bg-white md:flex">
          <Sidebar section={section} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            range={range}
            onApply={applyRange}
            navOpen={navOpen}
            onToggleNav={() => setNavOpen((value) => !value)}
          />
          {navOpen ? (
            <div className="border-b border-[#eceaf6] bg-white md:hidden">
              <Sidebar section={section} onNavigate={() => setNavOpen(false)} />
            </div>
          ) : null}
          <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
            {loaded ? <AccessStrip bundle={loaded} range={range} /> : null}
            {loaded?.mode === "live" && loaded.startWizard ? (
              <p className="text-sm text-[#3c3758]">
                This account has no stored audit.{" "}
                <a className="font-medium text-[#5b46f5]" href="/welcome">
                  Continue first detection
                </a>
              </p>
            ) : loaded ? (
              <DashboardBody section={section} bundle={loaded} range={range} search={search} />
            ) : (
              <p role="status" className="text-sm text-[#6d698c]">
                Checking this browser for a session. Sample figures stay hidden until that check
                finishes.
              </p>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

function DashboardBody({
  section,
  bundle,
  range,
  search,
}: {
  section: DashboardSectionId;
  bundle: DashboardBundle;
  range: DateRange;
  search: string;
}) {
  if (section === "overview") {
    return <DashboardOverview model={projectOverview(bundle, range)} />;
  }
  if (section === "mentions") {
    return <DashboardMentions model={projectMentions(bundle, range)} />;
  }
  if (section === "prompt-analysis") {
    return <DashboardPromptAnalysis model={projectPromptAnalysis(bundle, range)} />;
  }
  if (section === "competitors") {
    return <DashboardCompetitors model={projectCompetitors(bundle, range)} />;
  }
  if (section === "citations") {
    return <DashboardCitations model={projectCitations(bundle, range)} />;
  }
  if (section === "recommendations") {
    return (
      <DashboardRecommendations
        model={projectRecommendations(bundle, range)}
        evidenceId={readRecommendationEvidenceParam(search)}
      />
    );
  }
  if (section === "growth-engine") {
    return <DashboardGrowth model={projectGrowth(bundle, range, readGrowthTaskParam(search))} />;
  }
  if (section === "workspace" || section === "settings") {
    return <ComingPanel section={section} />;
  }
  if (section === "website-audit") {
    return <DashboardWebsiteAudit model={projectWebsiteAudit(bundle, range)} />;
  }
  return <DashboardSection model={projectSection(bundle, range, section)} />;
}

function Sidebar({
  section,
  onNavigate,
}: {
  section: DashboardSectionId;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col px-3 py-4">
      <p className="flex items-center gap-2.5 px-2 pb-5 text-[15px] font-semibold tracking-[-0.02em] text-[#16132b]">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#6d4dff] text-white shadow-[0_6px_14px_-8px_rgba(109,77,255,0.9)]">
          <Star className="h-3.5 w-3.5 fill-white text-white" aria-hidden="true" />
        </span>
        Findora AI
      </p>
      <nav aria-label="Dashboard" className="space-y-0.5">
        {DASHBOARD_NAV.map((item) => {
          const Icon = ICONS[item.id];
          const current = item.id === section;
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={current ? "page" : undefined}
              onClick={onNavigate}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] leading-5 ${
                current
                  ? "bg-[#efeaff] font-semibold text-[#5b3df5]"
                  : "font-medium text-[#6a6684] hover:bg-[#f7f6fb]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item.label}
            </a>
          );
        })}
      </nav>
      <nav aria-label="Account" className="mt-auto space-y-1 border-t border-[#f0eef6] pt-3">
        {DASHBOARD_COMING.map((item) => {
          const current = item.id === section;
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={current ? "page" : undefined}
              onClick={onNavigate}
              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${
                current ? "bg-[#f6f5fb] text-[#1c1733]" : "text-[#6d698c] hover:bg-[#f7f6fb]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                {item.id === "growth-engine" ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : null}
                {item.id === "settings" ? (
                  <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : null}
                <span className="truncate">{item.label}</span>
                {item.pro ? (
                  <span className="rounded-full bg-[#6d4dff] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                    Pro
                  </span>
                ) : null}
              </span>
              {item.id === "workspace" || item.id === "settings" ? (
                <span className="shrink-0 text-[10px] font-medium tracking-wide text-[#a29eb8]">
                  COMING
                </span>
              ) : null}
            </a>
          );
        })}
      </nav>
    </div>
  );
}

function TopBar({
  range,
  onApply,
  navOpen,
  onToggleNav,
}: {
  range: DateRange;
  onApply: (range: DateRange) => void;
  navOpen: boolean;
  onToggleNav: () => void;
}) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-[#ebe7f4] bg-white px-4 py-3 sm:px-6">
      <button
        type="button"
        className="rounded-md px-2 py-1 text-sm text-[#1c1733] md:hidden"
        aria-expanded={navOpen}
        onClick={onToggleNav}
      >
        {navOpen ? "Close navigation" : "Open navigation"}
      </button>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3 text-sm">
        <a href="/workspace" className="font-medium text-[#1c1733]">
          My workspace
        </a>
        <span className="hidden h-4 w-px bg-[#e6e3f2] sm:block" aria-hidden="true" />
        <a href="/growth-engine" className="inline-flex items-center gap-1.5 text-[#5c5878]">
          <Sparkles className="h-3.5 w-3.5 text-[#6d4dff]" aria-hidden="true" />
          Growth Engine
        </a>
      </div>
      <DateRangeControl range={range} onApply={onApply} />
    </header>
  );
}

function DateRangeControl({
  range,
  onApply,
}: {
  range: DateRange;
  onApply: (range: DateRange) => void;
}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(range.start);
  const [end, setEnd] = useState(range.end);
  const [error, setError] = useState<string | null>(null);
  const label = formatRangeLabel(range);

  useEffect(() => {
    setStart(range.start);
    setEnd(range.end);
  }, [range]);

  return (
    <div className="relative">
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full border border-[#e4e0f2] bg-white px-3.5 py-2 text-[13px] font-medium text-[#3c3758] shadow-[0_1px_2px_rgba(28,23,51,0.04)]"
        aria-expanded={open}
        aria-controls="dashboard-date-range"
        aria-label={`Date range, ${label}`}
        onClick={() => setOpen((value) => !value)}
      >
        <Calendar className="h-4 w-4 text-[#6d4dff]" aria-hidden="true" />
        {label}
        <ChevronDown className="h-4 w-4 text-[#6d698c]" aria-hidden="true" />
      </button>
      {open ? (
        <form
          id="dashboard-date-range"
          className="absolute right-0 z-20 mt-2 w-72 rounded-2xl border border-[#eceaf6] bg-white p-4 shadow-lg"
          onSubmit={(event) => {
            event.preventDefault();
            const next = rangeFromInputs(start, end);
            if ("error" in next) {
              setError(next.error);
              return;
            }
            setError(null);
            onApply(next);
            setOpen(false);
          }}
        >
          <label
            className="block text-xs font-medium text-[#5c5878]"
            htmlFor="dashboard-range-start"
          >
            Start
            <input
              id="dashboard-range-start"
              className="mt-1 w-full rounded-lg border border-[#e6e3f2] px-2 py-1.5 text-sm"
              type="date"
              value={start}
              onChange={(event) => setStart(event.target.value)}
            />
          </label>
          <label
            className="mt-3 block text-xs font-medium text-[#5c5878]"
            htmlFor="dashboard-range-end"
          >
            End
            <input
              id="dashboard-range-end"
              className="mt-1 w-full rounded-lg border border-[#e6e3f2] px-2 py-1.5 text-sm"
              type="date"
              value={end}
              onChange={(event) => setEnd(event.target.value)}
            />
          </label>
          {error ? (
            <p role="alert" className="mt-2 text-xs text-[#8a2430]">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            className="mt-3 w-full rounded-full bg-[#6d4dff] px-3 py-2 text-sm font-medium text-white"
          >
            Apply range
          </button>
        </form>
      ) : null}
    </div>
  );
}

function AccessStrip({ bundle, range }: { bundle: DashboardBundle; range: DateRange }) {
  const access = presentDashboardAccess(bundle, range);
  return (
    <section
      aria-label="Workspace access"
      data-testid="dashboard-access"
      className="mb-4 rounded-2xl border border-[#ebe7f4] bg-white px-4 py-3 text-[13px] leading-5 text-[#3c3758]"
    >
      <h2 className="text-[13px] font-semibold text-[#16132b]">Workspace access</h2>
      <dl className="mt-2 space-y-1.5">
        <div>
          <dt className="inline font-medium text-[#6d698c]">Permission. </dt>
          <dd
            className="inline"
            data-testid="dashboard-access-permission"
            data-permission={access.permissionCode}
          >
            {access.permission}
          </dd>
        </div>
        <div>
          <dt className="inline font-medium text-[#6d698c]">Query quota. </dt>
          <dd
            className="inline"
            data-testid="dashboard-access-quota"
            data-quota-state={access.quotaState}
          >
            {access.quota}
          </dd>
        </div>
        <div>
          <dt className="inline font-medium text-[#6d698c]">Failure. </dt>
          <dd className="inline" data-testid="dashboard-access-failure">
            {access.failure}
          </dd>
        </div>
        <div>
          <dt className="inline font-medium text-[#6d698c]">Metrics. </dt>
          <dd
            className="inline"
            data-testid="dashboard-access-metrics"
            data-metric-source={access.metricSource}
          >
            {access.metrics}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function ComingPanel({ section }: { section: "workspace" | "settings" }) {
  const copy = {
    workspace: {
      title: "My workspace",
      body: "Pro is coming. Checkout is not open on this page.",
    },
    settings: {
      title: "Settings",
      body: "Settings is coming. Checkout is not open on this page.",
    },
  }[section];
  return (
    <section
      aria-label={copy.title}
      className="mx-auto max-w-2xl rounded-2xl border border-[#e8e4f4] bg-white p-6 shadow-[0_1px_2px_rgba(28,23,51,0.04),0_16px_36px_-26px_rgba(90,60,170,0.45)]"
    >
      <p className="text-[11px] font-medium tracking-wide text-[#8a86a3]">COMING</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{copy.title}</h1>
      <p className="mt-3 text-sm leading-6 text-[#5c5878]">{copy.body}</p>
      <a href="/overview" className="mt-5 inline-flex text-sm font-medium text-[#5b46f5]">
        Back to Overview
      </a>
    </section>
  );
}
