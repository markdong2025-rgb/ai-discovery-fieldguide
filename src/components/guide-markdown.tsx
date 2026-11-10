import type { ReactNode } from "react";
import { parseGuideBlocks, type GuideBlock } from "@/lib/guide-articles";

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

function RichText({ text }: { text: string }): ReactNode {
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

function BlockView({ block }: { block: GuideBlock }) {
  if (block.type === "h2") {
    return (
      <h2 className="text-xl font-semibold tracking-tight text-[#1b1733]">
        <RichText text={block.text} />
      </h2>
    );
  }
  if (block.type === "h3") {
    return (
      <h3 className="text-lg font-semibold text-[#1b1733]">
        <RichText text={block.text} />
      </h3>
    );
  }
  if (block.type === "p") {
    return (
      <p>
        <RichText text={block.text} />
      </p>
    );
  }
  if (block.type === "ul") {
    return (
      <ul className="list-disc space-y-2 pl-5">
        {block.items.map((item) => (
          <li key={item}>
            <RichText text={item} />
          </li>
        ))}
      </ul>
    );
  }
  if (block.type === "ol") {
    return (
      <ol className="list-decimal space-y-3 pl-5">
        {block.items.map((item) => (
          <li key={item}>
            <RichText text={item} />
          </li>
        ))}
      </ol>
    );
  }
  if (block.type !== "table") return null;
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#e7e4f4] bg-white">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="bg-[#faf9ff] text-[#1b1733]">
          <tr>
            {block.headers.map((header) => (
              <th key={header} scope="col" className="px-3 py-2 font-semibold">
                <RichText text={header} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={`${rowIndex}-${row.join("|")}`} className="border-t border-[#eeeaf8]">
              {row.map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th
                    key={`${rowIndex}-${cellIndex}`}
                    scope="row"
                    className="px-3 py-3 align-top font-semibold"
                  >
                    <RichText text={cell} />
                  </th>
                ) : (
                  <td key={`${rowIndex}-${cellIndex}`} className="px-3 py-3 align-top">
                    <RichText text={cell} />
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

export function GuideMarkdown({ markdown }: { markdown: string }) {
  const blocks = parseGuideBlocks(markdown);
  return (
    <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#3c3758]">
      {blocks.map((block, index) => (
        <BlockView key={index} block={block} />
      ))}
    </div>
  );
}
