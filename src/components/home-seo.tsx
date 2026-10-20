import { HOME_FAQ, PRODUCT_CLARITY_DEFINITION } from "@/lib/seo";

export function HomeDefinition() {
  return (
    <section className="mt-16 border-t pt-10" aria-labelledby="product-clarity-definition">
      <p className="eyebrow">Definition</p>
      <h2 id="product-clarity-definition" className="mt-2 text-xl font-semibold tracking-tight">
        What is a Product Clarity Audit?
      </h2>
      <p className="mt-3 max-w-3xl text-muted-foreground">{PRODUCT_CLARITY_DEFINITION}</p>
    </section>
  );
}

export function HomeFaq() {
  return (
    <section id="faq" className="mt-10 scroll-mt-24" aria-labelledby="product-clarity-faq">
      <h2 id="product-clarity-faq" className="text-xl font-semibold tracking-tight">
        FAQ
      </h2>
      <div className="mt-4 divide-y overflow-hidden rounded-xl border bg-card">
        {HOME_FAQ.map((item) => (
          <article key={item.question} className="px-5 py-4">
            <h3 className="text-base font-medium">{item.question}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{item.answer}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
