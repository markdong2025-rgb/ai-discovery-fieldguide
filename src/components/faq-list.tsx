import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/lib/public-copy";

function FaqAnswer({ item }: { item: FaqItem }) {
  const link = item.link;
  if (!link) return item.answer;
  const index = item.answer.indexOf(link.label);
  if (index < 0) return item.answer;
  return (
    <>
      {item.answer.slice(0, index)}
      <a href={link.href} className="font-medium text-[#4338ca] underline-offset-2 hover:underline">
        {link.label}
      </a>
      {item.answer.slice(index + link.label.length)}
    </>
  );
}

function FaqItems({
  items,
  openFirst = false,
  className,
}: {
  items: readonly FaqItem[];
  openFirst?: boolean;
  className: string;
}) {
  return (
    <div className={className}>
      {items.map((item, index) => (
        <details
          key={item.id}
          className="group px-5 py-4"
          {...(openFirst && index === 0 ? { open: true } : {})}
        >
          <summary className="faq-summary flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-[#1b1733]">
            <span>{item.question}</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#9aa0b8] transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <p className="mt-2 pr-6 text-sm leading-relaxed text-[#5c5878]">
            <FaqAnswer item={item} />
          </p>
        </details>
      ))}
    </div>
  );
}

export function FaqList({
  items,
  heading = "FAQ",
  labelledBy = "faq-heading",
  embedded = false,
  openFirst = false,
  asHeadings = false,
}: {
  items: readonly FaqItem[];
  heading?: string;
  labelledBy?: string;
  /** Render only the accordion, for a parent that already has the heading. */
  embedded?: boolean;
  openFirst?: boolean;
  /** Visible question headings. Used on /faq so questions are in the document outline. */
  asHeadings?: boolean;
}) {
  if (asHeadings) {
    return (
      <section id="faq" className="mt-10 scroll-mt-24" aria-labelledby={labelledBy}>
        <h2 id={labelledBy} className="text-xl font-semibold tracking-tight text-[#1b1733]">
          {heading}
        </h2>
        <div className="mt-4 space-y-6">
          {items.map((item) => (
            <section key={item.id} aria-labelledby={`${labelledBy}-${item.id}`}>
              <h3 id={`${labelledBy}-${item.id}`} className="text-lg font-semibold text-[#1b1733]">
                {item.question}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5c5878]">
                <FaqAnswer item={item} />
              </p>
            </section>
          ))}
        </div>
      </section>
    );
  }
  const list = (
    <FaqItems
      items={items}
      openFirst={openFirst}
      className={
        embedded
          ? "divide-y overflow-hidden rounded-2xl border border-[#e7e4f4] bg-white shadow-sm"
          : "mt-4 divide-y overflow-hidden rounded-xl border bg-card"
      }
    />
  );
  if (embedded) return list;
  return (
    <section id="faq" className="mt-10 scroll-mt-24" aria-labelledby={labelledBy}>
      <h2 id={labelledBy} className="text-xl font-semibold tracking-tight text-[#1b1733]">
        {heading}
      </h2>
      {list}
    </section>
  );
}
