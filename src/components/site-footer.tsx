import { GROK_SCOPE_LINE } from "@/lib/honesty-copy";
import { CONTACT_EMAIL, CONTENT_UPDATED } from "@/lib/public-copy";

const UPDATED_LABELS: Record<string, string> = {
  "2026-10-21": "October 21, 2026",
  "2026-11-10": "November 10, 2026",
};

export function updatedLabel(iso: string): string {
  return UPDATED_LABELS[iso] ?? iso;
}

export const FOOTER_LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/aeo", label: "AEO" },
  { href: "/geo", label: "GEO" },
  { href: "/guides", label: "Guides" },
  { href: "/guides/ai-search-visibility-audit", label: "AI search visibility audit" },
  { href: "/guides/seo-vs-aeo-vs-geo", label: "SEO vs AEO vs GEO" },
  { href: "/methodology", label: "Methodology" },
] as const;

/** Lowercase `datetime` — the SSR renderer keeps React's `dateTime` prop camelCase, and the AEO checker matches `datetime="20xx-.."`. */
function UpdatedTime({ iso = CONTENT_UPDATED }: { iso?: string }) {
  return (
    <span
      dangerouslySetInnerHTML={{
        __html: `<time datetime="${iso}">${updatedLabel(iso)}</time>`,
      }}
    />
  );
}

export function UpdatedDate({
  className = "mt-3 text-sm text-[#6d698c]",
  iso = CONTENT_UPDATED,
}: {
  className?: string;
  iso?: string;
}) {
  return (
    <p className={className}>
      Last updated <UpdatedTime iso={iso} />
    </p>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[#e7e4f4] py-8 text-sm text-[#6d698c]">
      <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2">
        {FOOTER_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            {item.label}
          </a>
        ))}
      </nav>
      <p className="mt-4">
        Log in and Start free trial open the same login page. An email in the address bar is not a
        login.
      </p>
      <p className="mt-2">
        Findora AI · findorai.com · AI search visibility audits. Last updated <UpdatedTime />.
      </p>
      <p className="mt-2">
        Contact:{" "}
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
        >
          {CONTACT_EMAIL}
        </a>
      </p>
      <p className="mt-2">{GROK_SCOPE_LINE}</p>
    </footer>
  );
}
