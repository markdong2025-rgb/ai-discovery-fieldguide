import type { ReactNode } from "react";
import type { ArticleSection } from "@/lib/public-copy";

const SITE_ORIGIN = "https://findorai.com";
const TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;

/** Keep Findora links on the current host so Preview review does not jump to production. */
function hrefForAnchor(href: string): string | null {
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (href === "mailto:contact@findorai.com") return href;
  if (href === SITE_ORIGIN || href === `${SITE_ORIGIN}/`) return "/";
  if (href.startsWith(`${SITE_ORIGIN}/`)) return href.slice(SITE_ORIGIN.length);
  try {
    const url = new URL(href);
    if (url.protocol === "https:") return href;
  } catch {
    return null;
  }
  return null;
}

function InlineCopy({ text }: { text: string }): ReactNode {
  const parts = text.split(TOKEN).filter((part) => part.length > 0);
  if (parts.length === 1 && parts[0] === text) return text;
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const href = hrefForAnchor(link[2] ?? "");
      if (href) {
        return (
          <a
            key={index}
            href={href}
            className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
          >
            {link[1]}
          </a>
        );
      }
    }
    return <span key={index}>{part}</span>;
  });
}

export function ArticleSections({ sections }: { sections: readonly ArticleSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.heading}>
          <h2 className="text-xl font-semibold tracking-tight text-[#1b1733]">{section.heading}</h2>
          <div className="mt-3 space-y-3">
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph}>
                <InlineCopy text={paragraph} />
              </p>
            ))}
            {section.bullets ? (
              <ul className="list-disc space-y-2 pl-5">
                {section.bullets.map((item) => (
                  <li key={item}>
                    <InlineCopy text={item} />
                  </li>
                ))}
              </ul>
            ) : null}
            {section.ordered ? (
              <ol className="list-decimal space-y-3 pl-5">
                {section.ordered.map((item) => (
                  <li key={item}>
                    <InlineCopy text={item} />
                  </li>
                ))}
              </ol>
            ) : null}
            {section.table ? (
              <div className="overflow-x-auto rounded-2xl border border-[#e7e4f4] bg-white">
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <caption className="sr-only">{section.table.caption}</caption>
                  <thead className="bg-[#faf9ff] text-[#1b1733]">
                    <tr>
                      {section.table.headers.map((header) => (
                        <th key={header} scope="col" className="px-3 py-2 font-semibold">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row) => (
                      <tr key={row[0]} className="border-t border-[#eeeaf8]">
                        <th scope="row" className="px-3 py-3 align-top font-semibold">
                          <InlineCopy text={row[0] ?? ""} />
                        </th>
                        {row.slice(1).map((cell) => (
                          <td key={cell} className="px-3 py-3 align-top">
                            <InlineCopy text={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {section.sources ? (
              <ul className="list-disc space-y-2 pl-5">
                {section.sources.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="font-medium text-[#4338ca] underline-offset-2 hover:underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ))}
    </>
  );
}
