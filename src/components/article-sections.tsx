import type { ArticleSection } from "@/lib/public-copy";

export function ArticleSections({ sections }: { sections: readonly ArticleSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.heading}>
          <h2 className="text-xl font-semibold tracking-tight text-[#1b1733]">{section.heading}</h2>
          <div className="mt-3 space-y-3">
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {section.ordered ? (
              <ol className="list-decimal space-y-3 pl-5">
                {section.ordered.map((item) => (
                  <li key={item}>{item}</li>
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
                          {row[0]}
                        </th>
                        {row.slice(1).map((cell) => (
                          <td key={cell} className="px-3 py-3 align-top">
                            {cell}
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
