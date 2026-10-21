import type { ReactNode } from "react";
import { ReportShell } from "@/components/report-shell";
import {
  SAMPLE_ASSISTANTS,
  SAMPLE_BRANDS,
  SAMPLE_DISCLOSURE,
  SAMPLE_LIVE_CONTRAST,
  SAMPLE_NAV,
  SAMPLE_TAB_FOOTNOTE,
  auditScore,
  brandTotals,
  chartSummary,
  citationTotal,
  mentionBars,
  overviewActions,
  overviewInsights,
  percentLabel,
  sampleBrand,
  sampleKpis,
  sampleMetaLine,
  sampleReport,
  sampleSection,
  sectionLede,
  sumCounts,
  type SampleSectionId,
} from "@/lib/sample-report";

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

type TableLayout = "metrics" | "prose" | "cards";

function columnClass(layout: TableLayout, index: number, header: boolean): string {
  const sticky =
    index === 0
      ? `sticky left-0 border-r border-[#eeeaf8] bg-white ${header ? "z-20" : "z-10"}`
      : "";
  const weight = header || index === 0 ? "font-medium" : "";
  if (layout === "prose" && !header) {
    const size = index === 0 ? "min-w-[7rem] max-w-[14rem]" : "min-w-[5.5rem] max-w-[16rem]";
    return `px-3 py-2 align-top break-words whitespace-normal ${weight} ${size} ${sticky}`;
  }
  if (layout === "cards" && index === 0 && !header) {
    return "sticky left-0 z-10 min-w-[16rem] max-w-[22rem] border-r border-[#eeeaf8] bg-white px-3 py-2 align-top font-medium break-words whitespace-normal";
  }
  return `px-3 py-2 whitespace-nowrap ${weight} ${sticky}`;
}

function ScrollTable({
  caption,
  headers,
  rows,
  emphasizeLast = false,
  layout,
}: {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
  emphasizeLast?: boolean;
  layout: TableLayout;
}) {
  return (
    <div className="min-w-0 max-w-full overflow-x-auto" data-table-scroll="">
      <table
        className={`border-collapse text-left text-sm ${layout === "prose" ? "w-full" : "w-max min-w-full"}`}
      >
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-xs text-[#6d698c]">
            {headers.map((header, index) => (
              <th key={header} scope="col" className={columnClass(layout, index, true)}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={row.join("|")}
              className={`border-t border-[#eeeaf8] text-[#1b1733] ${emphasizeLast && rowIndex === rows.length - 1 ? "font-semibold" : ""}`}
            >
              {row.map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th key={`${rowIndex}-0`} scope="row" className={columnClass(layout, 0, false)}>
                    {cell}
                  </th>
                ) : (
                  <td
                    key={`${rowIndex}-${cellIndex}`}
                    className={columnClass(layout, cellIndex, false)}
                  >
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PromptCards({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  const [lead, ...rest] = headers;
  return (
    <ul
      aria-label={caption}
      className="report-prompt-cards list-none space-y-3 p-0"
      data-testid="prompt-cards"
    >
      {rows.map((row, rowIndex) => (
        <li
          key={`${row[0]}-${rowIndex}`}
          className="min-w-0 rounded-xl border border-[#eeeaf8] p-3"
        >
          <p className="text-[11px] font-medium text-[#6d698c]">{lead}</p>
          <p className="mt-1 break-words text-sm leading-relaxed whitespace-normal text-[#1b1733]">
            {row[0]}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
            {rest.map((header, index) => (
              <div key={header} className="min-w-0">
                <dt className="text-[11px] font-medium text-[#6d698c]">{header}</dt>
                <dd className="mt-0.5 break-words text-sm whitespace-normal text-[#1b1733]">
                  {row[index + 1] ?? ""}
                </dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}

function DataTable({
  caption,
  headers,
  rows,
  emphasizeLast = false,
  layout = "metrics",
}: {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
  emphasizeLast?: boolean;
  layout?: TableLayout;
}) {
  if (layout === "cards") {
    return (
      <div className="min-w-0 max-w-full" data-table-presentation="cards">
        <PromptCards caption={caption} headers={headers} rows={rows} />
        <div className="report-prompt-table min-w-0 max-w-full">
          <ScrollTable
            caption={caption}
            headers={headers}
            rows={rows}
            emphasizeLast={emphasizeLast}
            layout="cards"
          />
        </div>
      </div>
    );
  }
  return (
    <div className="min-w-0 max-w-full" data-table-presentation={layout}>
      <ScrollTable
        caption={caption}
        headers={headers}
        rows={rows}
        emphasizeLast={emphasizeLast}
        layout={layout}
      />
    </div>
  );
}

function KpiCard({
  kpi,
  sub,
  featured = false,
}: {
  kpi: { id: string; label: string; value: string; detail: string };
  sub: "h2" | "h3";
  featured?: boolean;
}) {
  return (
    <article
      aria-label={kpi.label}
      data-kpi={kpi.id}
      className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#eeeaf8] p-3"
    >
      <Heading
        level={sub}
        className="text-[11px] font-medium leading-tight break-words text-[#5c5878] [overflow-wrap:anywhere]"
      >
        {kpi.label}
      </Heading>
      <p
        className={
          featured
            ? "mt-2 text-3xl font-semibold tracking-tight text-[#1b1733] sm:text-4xl"
            : "mt-2 text-2xl font-semibold tracking-tight text-[#1b1733]"
        }
      >
        {kpi.value}
      </p>
      <p className="mt-1 text-[11px] leading-snug break-words text-[#6d698c] [overflow-wrap:anywhere]">
        {kpi.detail}
      </p>
    </article>
  );
}

function KpiGrid({ sub }: { sub: "h2" | "h3" }) {
  const kpis = sampleKpis();
  return (
    <div className="@container min-w-0">
      <p className="mb-2 text-[11px] font-medium leading-snug text-[#6d698c]">
        Illustration only. Not a live share of voice.
      </p>
      <div className="grid auto-rows-fr grid-cols-2 items-stretch gap-2 @min-[36rem]:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} sub={sub} />
        ))}
      </div>
    </div>
  );
}

function MentionChart({ sub, compact = false }: { sub: "h2" | "h3"; compact?: boolean }) {
  const groups = mentionBars();
  return (
    <div className="rounded-xl border border-[#eeeaf8] p-3">
      <Heading level={sub} className="text-sm font-semibold text-[#1b1733]">
        Brand vs. competitors
      </Heading>
      <ul className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#6d698c]">
        {SAMPLE_BRANDS.map((brand) => (
          <li key={brand.id} className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-sm"
              style={{ background: brand.color }}
              aria-hidden="true"
            />
            {brand.name}
          </li>
        ))}
      </ul>
      <div
        className={compact ? "mt-3 flex h-24 items-end gap-3" : "mt-3 flex h-36 items-end gap-3"}
        role="img"
        aria-label={`Mention rates. ${chartSummary()}.`}
      >
        {groups.map((group) => (
          <div key={group.assistant} className="flex h-full flex-1 flex-col justify-end">
            <div className="flex h-full items-end justify-center gap-1">
              {group.bars.map((bar) => (
                <span
                  key={bar.id}
                  data-testid={`bar-${group.assistant}-${bar.id}`}
                  className="w-2 rounded-t"
                  style={{ height: `${bar.height}%`, background: bar.color }}
                />
              ))}
            </div>
            <p className="mt-1 truncate text-center text-[10px] text-[#8b87a8]">
              {group.assistant}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[#6d698c]">
        Illustration only, out of {sampleReport.perAssistant} designed answers each. A live audit
        asks about 3 prompts per engine and does not return these rates. {chartSummary()}.
      </p>
    </div>
  );
}

function OverviewBody({ sub, compact = false }: { sub: "h2" | "h3"; compact?: boolean }) {
  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <p className="text-sm leading-relaxed text-[#5c5878]">{SAMPLE_LIVE_CONTRAST}</p>
      <KpiGrid sub={sub} />
      <MentionChart sub={sub} compact={compact} />
      <div className="grid gap-2 sm:grid-cols-2">
        <article className="rounded-xl border border-[#eeeaf8] p-3">
          <Heading level={sub} className="text-sm font-semibold text-[#1b1733]">
            Top insights
          </Heading>
          <ul className="mt-2 space-y-2 text-xs leading-relaxed text-[#5c5878]">
            {overviewInsights().map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </article>
        <article className="rounded-xl border border-[#eeeaf8] p-3">
          <Heading level={sub} className="text-sm font-semibold text-[#1b1733]">
            Recommended actions
          </Heading>
          <ol className="mt-2 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[#5c5878]">
            {overviewActions().map((action) => (
              <li key={action.title}>
                <span className="font-medium text-[#1b1733]">{action.title}.</span> {action.detail}
              </li>
            ))}
          </ol>
        </article>
      </div>
    </div>
  );
}

function countCell(count: number, total: number): string {
  return `${count} · ${percentLabel(count, total)}`;
}

function MentionsBody({ sub }: { sub: "h2" | "h3" }) {
  const totals = brandTotals();
  const kpi = sampleKpis().find((item) => item.id === "mention");
  if (!kpi) throw new Error("Missing mention KPI");
  const rows = SAMPLE_ASSISTANTS.map((assistant) => {
    const row = sampleReport.assistants[assistant];
    return [
      assistant,
      String(sampleReport.perAssistant),
      countCell(row.northwind.mentions, sampleReport.perAssistant),
      countCell(row.harbor.mentions, sampleReport.perAssistant),
      countCell(row.keel.mentions, sampleReport.perAssistant),
    ] as const;
  });
  const highest = Math.max(
    ...SAMPLE_ASSISTANTS.map((assistant) => sampleReport.assistants[assistant].northwind.mentions),
  );
  const lowest = Math.min(
    ...SAMPLE_ASSISTANTS.map((assistant) => sampleReport.assistants[assistant].northwind.mentions),
  );
  const highNames = SAMPLE_ASSISTANTS.filter(
    (assistant) => sampleReport.assistants[assistant].northwind.mentions === highest,
  ).join(", ");
  const lowNames = SAMPLE_ASSISTANTS.filter(
    (assistant) => sampleReport.assistants[assistant].northwind.mentions === lowest,
  ).join(", ");
  return (
    <div className="space-y-4">
      <KpiCard kpi={kpi} sub={sub} featured />
      <DataTable
        caption="Mentions by assistant"
        headers={["Assistant", "Answers", "Northwind", "Harbor", "Keel"]}
        emphasizeLast
        rows={[
          ...rows,
          [
            "Total",
            String(sampleReport.answers),
            countCell(totals.northwind.mentions, sampleReport.answers),
            countCell(totals.harbor.mentions, sampleReport.answers),
            countCell(totals.keel.mentions, sampleReport.answers),
          ],
        ]}
      />
      <p className="text-sm leading-relaxed text-[#5c5878]">
        {highNames} names Northwind most often, in {highest} of {sampleReport.perAssistant} answers.{" "}
        {lowNames} names Northwind least often, in {lowest} of {sampleReport.perAssistant} answers.
      </p>
    </div>
  );
}

function RecommendationsBody({ sub }: { sub: "h2" | "h3" }) {
  const totals = brandTotals();
  const kpi = sampleKpis().find((item) => item.id === "recommendation");
  if (!kpi) throw new Error("Missing recommendation KPI");
  const namedOnly = totals.northwind.mentions - totals.northwind.recommendations;
  const rows = SAMPLE_ASSISTANTS.map((assistant) => {
    const row = sampleReport.assistants[assistant];
    return [
      assistant,
      String(sampleReport.perAssistant),
      countCell(row.northwind.recommendations, sampleReport.perAssistant),
      countCell(row.harbor.recommendations, sampleReport.perAssistant),
      countCell(row.keel.recommendations, sampleReport.perAssistant),
    ] as const;
  });
  return (
    <div className="space-y-4">
      <KpiCard kpi={kpi} sub={sub} featured />
      <p className="text-sm leading-relaxed text-[#5c5878]">
        {namedOnly} answers name Northwind and do not recommend it. A name alone is not counted
        here.
      </p>
      <DataTable
        caption="Recommendations by assistant"
        headers={["Assistant", "Answers", "Northwind", "Harbor", "Keel"]}
        emphasizeLast
        rows={[
          ...rows,
          [
            "Total",
            String(sampleReport.answers),
            countCell(totals.northwind.recommendations, sampleReport.answers),
            countCell(totals.harbor.recommendations, sampleReport.answers),
            countCell(totals.keel.recommendations, sampleReport.answers),
          ],
        ]}
      />
      <ExampleTable caption="Recommendation examples" />
    </div>
  );
}

function ExampleTable({ caption }: { caption: string }) {
  return (
    <DataTable
      caption={caption}
      layout="cards"
      headers={["Prompt", "Assistant", "Names", "Recommends", "Cites"]}
      rows={sampleReport.examples.map((row) => [
        row.prompt,
        row.assistant,
        row.named.join(", "),
        row.recommends,
        row.cites.replace("https://", ""),
      ])}
    />
  );
}

function CitationsBody({ sub }: { sub: "h2" | "h3" }) {
  const totals = brandTotals();
  const kpi = sampleKpis().find((item) => item.id === "citation");
  if (!kpi) throw new Error("Missing citation KPI");
  const split = sampleReport.citationSplit.northwind;
  return (
    <div className="space-y-4">
      <KpiCard kpi={kpi} sub={sub} featured />
      <p className="text-sm leading-relaxed text-[#5c5878]">
        {split.withRecommendation} of the {totals.northwind.recommendations} recommendations cite{" "}
        {sampleBrand("northwind").domain}. {split.mentionOnly} answers cite the domain and do not
        recommend Northwind.
      </p>
      <UrlTable brandId="northwind" title="Northwind URLs" sub={sub} />
      <UrlTable brandId="harbor" title="Harbor URLs" sub={sub} />
      <UrlTable brandId="keel" title="Keel URLs" sub={sub} />
    </div>
  );
}

function UrlTable({
  brandId,
  title,
  sub,
}: {
  brandId: "northwind" | "harbor" | "keel";
  title: string;
  sub: "h2" | "h3";
}) {
  const rows = sampleReport.citationUrls[brandId];
  return (
    <section className="space-y-2">
      <Heading level={sub} className="text-sm font-semibold text-[#1b1733]">
        {title}
      </Heading>
      <DataTable
        caption={title}
        layout="prose"
        headers={["URL", "Answers"]}
        emphasizeLast
        rows={[
          ...rows.map((row) => [row.url.replace("https://", ""), String(row.count)] as const),
          ["Total", String(citationTotal(brandId))],
        ]}
      />
    </section>
  );
}

function CompetitorsBody({ sub }: { sub: "h2" | "h3" }) {
  const totals = brandTotals();
  const kpi = sampleKpis().find((item) => item.id === "gap");
  if (!kpi) throw new Error("Missing gap KPI");
  const geminiLead = sampleReport.assistants.Gemini;
  const rows = (["northwind", "harbor", "keel"] as const).map((id) => {
    const brand = sampleBrand(id);
    const counts = sumCounts(id);
    return [
      brand.name,
      String(counts.mentions),
      percentLabel(counts.mentions, sampleReport.answers),
      String(counts.recommendations),
      String(counts.citations),
    ] as const;
  });
  return (
    <div className="space-y-4">
      <KpiCard kpi={kpi} sub={sub} featured />
      <DataTable
        caption="Brand comparison"
        headers={["Brand", "Mentions", "Mention rate", "Recommendations", "Citations"]}
        rows={rows}
      />
      <MentionChart sub={sub} />
      <p className="text-sm leading-relaxed text-[#5c5878]">
        On Gemini, Harbor is named in {geminiLead.harbor.mentions} of {sampleReport.perAssistant}{" "}
        answers and Northwind in {geminiLead.northwind.mentions} of {sampleReport.perAssistant}.
        That is the assistant where Harbor leads.
      </p>
    </div>
  );
}

function PromptAnalysisBody({ sub }: { sub: "h2" | "h3" }) {
  const rows = sampleReport.promptGroups.map((group) => [
    group.label,
    String(group.answers),
    String(group.mentions.northwind),
    String(group.recommendations.northwind),
    String(group.mentions.harbor),
    String(group.recommendations.harbor),
    String(group.mentions.keel),
    String(group.recommendations.keel),
  ]);
  const answers = sampleReport.promptGroups.reduce((sum, group) => sum + group.answers, 0);
  const northwindMentions = sampleReport.promptGroups.reduce(
    (sum, group) => sum + group.mentions.northwind,
    0,
  );
  return (
    <div className="space-y-4">
      <DataTable
        caption="Prompt groups"
        headers={[
          "Group",
          "Answers",
          "Northwind named",
          "Northwind recommended",
          "Harbor named",
          "Harbor recommended",
          "Keel named",
          "Keel recommended",
        ]}
        emphasizeLast
        rows={[
          ...rows,
          [
            "Total",
            String(answers),
            String(northwindMentions),
            String(
              sampleReport.promptGroups.reduce(
                (sum, group) => sum + group.recommendations.northwind,
                0,
              ),
            ),
            String(
              sampleReport.promptGroups.reduce((sum, group) => sum + group.mentions.harbor, 0),
            ),
            String(
              sampleReport.promptGroups.reduce(
                (sum, group) => sum + group.recommendations.harbor,
                0,
              ),
            ),
            String(sampleReport.promptGroups.reduce((sum, group) => sum + group.mentions.keel, 0)),
            String(
              sampleReport.promptGroups.reduce((sum, group) => sum + group.recommendations.keel, 0),
            ),
          ],
        ]}
      />
      <section className="space-y-2">
        <Heading level={sub} className="text-sm font-semibold text-[#1b1733]">
          Answers
        </Heading>
        <p className="text-xs text-[#6d698c]">
          {sampleReport.excerpts.length} answers written out from the {sampleReport.answers}.
        </p>
        <ul className="space-y-2">
          {sampleReport.excerpts.map((row) => (
            <li key={row.prompt} className="rounded-xl border border-[#eeeaf8] p-3 text-sm">
              <p className="text-xs text-[#6d698c]">{row.assistant}</p>
              <p className="mt-1 font-medium text-[#1b1733]">{row.prompt}</p>
              <p className="mt-2 leading-relaxed text-[#5c5878]">{row.answer}</p>
              <p className="mt-2 text-xs text-[#3c3758]">
                {row.recommends === "None"
                  ? `Does not recommend a brand. Cites ${row.cites}.`
                  : `Recommends ${row.recommends}. Cites ${row.cites}.`}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <ExampleTable caption="Prompt rows" />
    </div>
  );
}

function WebsiteAuditBody({ sub }: { sub: "h2" | "h3" }) {
  const score = auditScore();
  const audit = sampleReport.websiteAudit;
  return (
    <div className="space-y-4">
      <article aria-label="Page clarity" className="rounded-xl border border-[#eeeaf8] p-4">
        <Heading level={sub} className="text-xs text-[#5c5878]">
          Page clarity
        </Heading>
        <p className="mt-2 text-4xl font-semibold tracking-tight text-[#1b1733]">
          {score.score}
          <span className="text-lg font-medium text-[#6d698c]"> of {score.outOf}</span>
        </p>
        <p className="mt-1 text-sm text-[#6d698c]">{audit.subject}</p>
      </article>
      <ul className="space-y-3">
        {audit.parts.map((part) => (
          <li key={part.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-[#1b1733]">{part.label}</span>
              <span className="text-[#6d698c]">
                {part.score} of {part.outOf}
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-[#f3f1ea]" aria-hidden="true">
              <div
                className="h-2 rounded-full bg-[#5347f5]"
                style={{ width: `${Math.round((part.score / part.outOf) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <DataTable
        caption="Pages in the review"
        layout="prose"
        headers={["Page", "Status", "Note"]}
        rows={audit.pages.map((page) => [page.name, page.status, page.note])}
      />
      <section className="space-y-2">
        <Heading level={sub} className="text-sm font-semibold text-[#1b1733]">
          Findings
        </Heading>
        <ul className="space-y-2">
          {audit.findings.map((finding) => (
            <li key={finding.title} className="rounded-xl border border-[#eeeaf8] p-3 text-sm">
              <p className="text-xs font-medium text-[#4338ca]">{finding.priority}</p>
              <p className="mt-1 font-medium text-[#1b1733]">{finding.title}</p>
              <p className="mt-1 text-xs text-[#6d698c]">{finding.page.replace("https://", "")}</p>
              <p className="mt-2 leading-relaxed text-[#5c5878]">{finding.evidence}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-2">
        <Heading level={sub} className="text-sm font-semibold text-[#1b1733]">
          Recommended actions
        </Heading>
        <ol className="list-decimal space-y-2 pl-4 text-sm leading-relaxed text-[#5c5878]">
          {audit.actions.map((action) => (
            <li key={action.title}>
              <span className="font-medium text-[#1b1733]">{action.title}.</span> {action.detail}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function SectionBody({
  section,
  sub,
  compact = false,
}: {
  section: SampleSectionId;
  sub: "h2" | "h3";
  compact?: boolean;
}) {
  switch (section) {
    case "overview":
      return <OverviewBody sub={sub} compact={compact} />;
    case "mentions":
      return <MentionsBody sub={sub} />;
    case "recommendations":
      return <RecommendationsBody sub={sub} />;
    case "citations":
      return <CitationsBody sub={sub} />;
    case "competitors":
      return <CompetitorsBody sub={sub} />;
    case "prompt-analysis":
      return <PromptAnalysisBody sub={sub} />;
    case "website-audit":
      return <WebsiteAuditBody sub={sub} />;
  }
}

export function SampleReportShell({
  section,
  heading = "h1",
  variant = "page",
  onSelectSection,
  disclosure = SAMPLE_DISCLOSURE,
}: {
  section: SampleSectionId;
  heading?: "h1" | "h2";
  variant?: "embedded" | "page";
  /** When set, tabs swap this shell in place and do not follow /sample/* links. */
  onSelectSection?: (section: SampleSectionId) => void;
  disclosure?: string;
}) {
  const page = sampleSection(section);
  const sub = heading === "h1" ? "h2" : "h3";
  const embedded = variant === "embedded";
  const inline = embedded && onSelectSection != null;
  return (
    <ReportShell
      section={section}
      title={page.title}
      tabs={SAMPLE_NAV.map((item) => ({ id: item.id, label: item.label, href: item.href }))}
      disclosure={disclosure}
      heading={heading}
      variant={variant}
      {...(onSelectSection ? { onSelectSection } : {})}
      meta={sampleMetaLine()}
      lede={sectionLede(section)}
      navFootnote={SAMPLE_TAB_FOOTNOTE}
      sampleLayout={inline ? "inline" : variant}
      tabIdPrefix="sample-tab"
      {...(inline ? { panelId: "sample-panel" } : {})}
      {...(embedded ? { panelTestId: "sample-panel" } : {})}
      headerAside={
        embedded ? (
          <a
            href="/sample/overview"
            className="shrink-0 text-[11px] font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            View full sample
          </a>
        ) : null
      }
    >
      <SectionBody section={section} sub={sub} compact={embedded} />
    </ReportShell>
  );
}

export function SampleReportPage({ section }: { section: SampleSectionId }) {
  return (
    <main className="min-h-screen bg-[#f6f4fb] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <SampleReportShell section={section} />
      </div>
    </main>
  );
}
