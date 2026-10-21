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

export function FaqList({
  items,
  heading = "FAQ",
  labelledBy = "faq-heading",
}: {
  items: readonly FaqItem[];
  heading?: string;
  labelledBy?: string;
}) {
  return (
    <section id="faq" className="mt-10 scroll-mt-24" aria-labelledby={labelledBy}>
      <h2 id={labelledBy} className="text-xl font-semibold tracking-tight text-[#1b1733]">
        {heading}
      </h2>
      <div className="mt-4 divide-y overflow-hidden rounded-xl border bg-card">
        {items.map((item) => (
          <details key={item.id} className="px-5 py-4">
            <summary className="cursor-pointer text-base font-medium text-[#1b1733]">
              {item.question}
            </summary>
            <p className="mt-2 text-sm text-muted-foreground">
              <FaqAnswer item={item} />
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
