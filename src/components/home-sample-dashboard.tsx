import { useEffect, useState } from "react";
import { SampleReportShell } from "@/components/sample-report-shell";
import { HOME_SAMPLE_DISCLOSURE } from "@/lib/public-copy";
import { SAMPLE_NAV, type SampleSectionId } from "@/lib/sample-report";

function sampleSectionFromHash(hash: string): SampleSectionId | null {
  if (!hash.startsWith("#sample=")) return null;
  const id = hash.slice("#sample=".length);
  const match = SAMPLE_NAV.find((item) => item.id === id);
  return match ? match.id : null;
}

/**
 * Homepage hero sample. Tabs stay on `/` and only rewrite the hash.
 * The desktop shell is taken out of flow (`lg:absolute`) so the left
 * column — intro plus the form card — sets the row height. The shell
 * fills that height and scrolls inside. The form card is not stretched.
 */
export function HomeSampleDashboard({ layout = "aside" }: { layout?: "aside" | "below" }) {
  const [section, setSection] = useState<SampleSectionId>("overview");

  useEffect(() => {
    const fromHash = sampleSectionFromHash(window.location.hash);
    if (fromHash) setSection(fromHash);
  }, []);

  function selectSection(id: SampleSectionId) {
    setSection(id);
    const next = `${window.location.pathname}${window.location.search}#sample=${id}`;
    window.history.replaceState(window.history.state, "", next);
  }

  const aside = layout === "aside";
  return (
    <div
      className={aside ? "relative min-w-0 lg:overflow-hidden" : "relative min-w-0"}
      data-hero-sample=""
      data-nosnippet=""
      aria-label="Sample report with fictional brands"
    >
      <div className={aside ? "lg:absolute lg:inset-0 lg:flex lg:min-h-0 lg:flex-col" : "min-w-0"}>
        <SampleReportShell
          section={section}
          heading="h2"
          variant="embedded"
          disclosure={HOME_SAMPLE_DISCLOSURE}
          onSelectSection={selectSection}
        />
      </div>
    </div>
  );
}
