import { useState, type ReactNode } from "react";
import { PREVIEW_STAMP, REPORT_NAV } from "@/lib/report-nav";

function ReportNavLinks({
  currentPath,
  onNavigate,
}: {
  currentPath: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-1">
      {REPORT_NAV.map((item) => {
        const current = item.href === currentPath;
        return (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${current ? "bg-[#efeaff] font-medium text-[#4338ca]" : "text-[#3c3758] hover:bg-[#f6f5fb]"}`}
              onClick={onNavigate}
            >
              <span>{item.label}</span>
              {item.status === "coming" ? (
                <span className="shrink-0 rounded-full bg-[#f3f1ea] px-2 py-0.5 text-[10px] font-medium tracking-wide text-[#6d698c]">
                  Coming
                </span>
              ) : null}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function AppShell({
  currentPath,
  live = false,
  children,
}: {
  currentPath: string;
  /** Live Growth pages omit the sample stamp and the sample brand. */
  live?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-[70vh] bg-[#f6f5fb]">
      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        <aside className="hidden w-64 shrink-0 border-[#e7e4f4] bg-white px-3 py-4 md:block md:min-h-[70vh] md:border-r">
          <p className="px-3 pb-3 text-[11px] font-medium tracking-wide text-[#4338ca]">
            {live ? "Live" : PREVIEW_STAMP}
          </p>
          <nav aria-label="Report sections">
            <ReportNavLinks currentPath={currentPath} />
          </nav>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3 border-b border-[#e7e4f4] bg-white px-4 py-3">
            <button
              type="button"
              className="rounded-md px-3 py-2 text-sm text-[#1b1733] md:hidden"
              aria-expanded={open}
              aria-controls="report-nav-mobile"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? "Close report navigation" : "Open report navigation"}
            </button>
            <div className="min-w-0 flex-1">
              <label htmlFor="brand-project" className="text-xs font-medium text-[#5c5878]">
                Brand
              </label>
              <select
                id="brand-project"
                className="field mt-1 max-w-xs"
                disabled
                defaultValue={live ? "live" : "northwind"}
                aria-describedby="brand-project-note"
              >
                {live ? (
                  <option value="live">Growth project</option>
                ) : (
                  <option value="northwind">Sample brand · Northwind</option>
                )}
              </select>
            </div>
            <p className="text-xs text-[#6d698c]">Date range unavailable</p>
          </div>
          <p id="brand-project-note" className="px-4 pt-3 text-xs text-[#6d698c]">
            {live
              ? "Sample brand Northwind is not shown on a Live page. This control does not sign you in."
              : "No BrandProject records are loaded. This control does not sign you in."}
          </p>
          {open ? (
            <nav
              id="report-nav-mobile"
              aria-label="Report sections"
              className="border-b border-[#e7e4f4] bg-white px-3 py-3 md:hidden"
            >
              <ReportNavLinks currentPath={currentPath} onNavigate={() => setOpen(false)} />
            </nav>
          ) : null}
          <div className="px-4 py-5 sm:px-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
