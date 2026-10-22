import type { KeyboardEvent, ReactNode } from "react";

export type ReportShellTab<T extends string> = {
  id: T;
  label: string;
  href?: string;
  /** Short status after the label, such as Coming. */
  badge?: string;
};

function Heading({
  level,
  className,
  children,
}: {
  level: "h1" | "h2" | "h3";
  className: string;
  children: ReactNode;
}) {
  const Tag = level;
  return <Tag className={className}>{children}</Tag>;
}

const tabClass = (current: boolean) =>
  current
    ? "block w-full rounded-lg bg-[#efeaff] px-2 py-1 text-left text-xs font-medium text-[#4338ca]"
    : "block w-full rounded-lg px-2 py-1 text-left text-xs text-[#5c5878] hover:bg-[#f6f5fb]";

function TabLabel({ label, badge }: { label: string; badge?: string }) {
  if (!badge) return label;
  return (
    <>
      {label} <span className="font-normal text-[#8b87a8]">{badge}</span>
    </>
  );
}

/**
 * Sidebar tab shell shared by the homepage Sample and a live audit.
 * Sample passes links or in-place tabs. Live passes in-place tabs and its own panel.
 */
export function ReportShell<T extends string>({
  section,
  title,
  tabs,
  disclosure,
  heading = "h1",
  variant = "page",
  onSelectSection,
  meta,
  lede,
  headerAside,
  sampleLayout,
  navFootnote,
  tabIdPrefix = "report-tab",
  panelId,
  panelTestId,
  children,
}: {
  section: T;
  title: string;
  tabs: readonly ReportShellTab<T>[];
  disclosure: string;
  heading?: "h1" | "h2";
  variant?: "embedded" | "page";
  onSelectSection?: (section: T) => void;
  meta?: string;
  lede?: string;
  headerAside?: ReactNode;
  /** Sample pages set this to inline, embedded, or page. */
  sampleLayout?: string;
  /** Short note under the tab list. Sample uses it to separate layout from a live audit. */
  navFootnote?: string;
  tabIdPrefix?: string;
  panelId?: string;
  panelTestId?: string;
  children: ReactNode;
}) {
  const embedded = variant === "embedded";
  const buttons = onSelectSection != null;
  const stickyNav = sampleLayout === "page";
  const titleClass =
    variant === "page"
      ? "text-2xl font-semibold tracking-tight text-[#1b1733]"
      : "text-base font-semibold text-[#1b1733]";

  function onTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!onSelectSection) return;
    const index = tabs.findIndex((item) => item.id === section);
    let next = index;
    if (event.key === "ArrowDown") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const id = tabs[next]?.id;
    if (!id) return;
    onSelectSection(id);
    document.getElementById(`${tabIdPrefix}-${id}`)?.focus();
  }

  return (
    <section
      aria-label={title}
      data-section={section}
      {...(sampleLayout ? { "data-sample-layout": sampleLayout } : {})}
      className={
        embedded
          ? "flex min-w-0 max-w-full flex-col overflow-hidden rounded-3xl border border-[#e6e3f5] bg-white shadow-[0_30px_80px_-42px_rgba(67,56,202,0.45)] lg:h-full lg:min-h-0"
          : "min-w-0 max-w-full overflow-hidden rounded-3xl border border-[#e6e3f5] bg-white shadow-[0_30px_80px_-42px_rgba(67,56,202,0.45)]"
      }
    >
      <p className="shrink-0 bg-[#efeaff] px-4 py-2 text-xs font-medium text-[#4338ca]">
        {disclosure}
      </p>
      <div
        className={
          embedded
            ? "grid min-w-0 max-w-full md:grid-cols-[11rem_minmax(0,1fr)] lg:min-h-0 lg:flex-1"
            : "grid min-w-0 max-w-full md:grid-cols-[11rem_minmax(0,1fr)]"
        }
      >
        <div
          className={
            stickyNav
              ? "min-w-0 border-b border-[#eeeaf8] bg-[#fcfbff] p-3 md:sticky md:top-4 md:max-h-[calc(100vh-2rem)] md:self-start md:overflow-y-auto md:border-b-0 md:border-r"
              : "min-w-0 border-b border-[#eeeaf8] bg-[#fcfbff] p-3 md:overflow-y-auto md:border-b-0 md:border-r"
          }
        >
          <p className="flex items-center gap-1.5 px-2 text-xs font-semibold text-[#1b1733]">
            <span className="text-[#5347f5]" aria-hidden="true">
              ✦
            </span>
            Findora AI
          </p>
          <nav aria-label="Report sections" className="mt-2">
            {buttons ? (
              <div
                role="tablist"
                aria-orientation="vertical"
                aria-label="Report sections"
                className="space-y-0.5"
                onKeyDown={onTabKeyDown}
              >
                {tabs.map((item) => {
                  const current = item.id === section;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      id={`${tabIdPrefix}-${item.id}`}
                      aria-selected={current}
                      aria-controls={panelId}
                      tabIndex={current ? 0 : -1}
                      onClick={() => onSelectSection(item.id)}
                      className={tabClass(current)}
                    >
                      <TabLabel label={item.label} {...(item.badge ? { badge: item.badge } : {})} />
                    </button>
                  );
                })}
              </div>
            ) : (
              <ul className="space-y-0.5">
                {tabs.map((item) => {
                  const current = item.id === section;
                  return (
                    <li key={item.id}>
                      <a
                        href={item.href ?? "#"}
                        aria-current={current ? "page" : undefined}
                        className={tabClass(current)}
                      >
                        <TabLabel
                          label={item.label}
                          {...(item.badge ? { badge: item.badge } : {})}
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </nav>
          {navFootnote ? (
            <p
              className="mt-3 px-2 text-[11px] leading-snug text-[#6d698c]"
              data-testid="sample-tab-footnote"
            >
              {navFootnote}
            </p>
          ) : null}
        </div>
        <div
          data-report-pane=""
          className={
            embedded
              ? "@container/report-pane flex min-w-0 max-w-full flex-col break-words px-4 py-4 lg:min-h-0"
              : "@container/report-pane min-w-0 max-w-full space-y-4 break-words px-4 py-4 sm:px-6 sm:py-6"
          }
        >
          <header className={embedded ? "min-w-0 shrink-0" : "min-w-0"}>
            <div className="flex min-w-0 items-start justify-between gap-3">
              <Heading level={heading} className={`${titleClass} min-w-0 break-words`}>
                {title}
              </Heading>
              {headerAside}
            </div>
            {meta ? <p className="mt-1 break-words text-xs text-[#6d698c]">{meta}</p> : null}
            {lede ? (
              <p className="mt-2 break-words text-sm leading-relaxed text-[#5c5878]">{lede}</p>
            ) : null}
          </header>
          <div
            id={panelId}
            role={buttons ? "tabpanel" : undefined}
            aria-labelledby={buttons ? `${tabIdPrefix}-${section}` : undefined}
            data-testid={panelTestId}
            className={
              embedded
                ? "mt-3 min-w-0 max-w-full lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
                : "min-w-0 max-w-full"
            }
          >
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
