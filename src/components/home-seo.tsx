import { FaqList } from "@/components/faq-list";
import { DEFINITION_HEADING, HOME_FAQ, PRODUCT_CLARITY_DEFINITION } from "@/lib/public-copy";

export function HomeDefinition() {
  return (
    <section className="mt-16 border-t pt-10" aria-labelledby="product-clarity-definition">
      <p className="eyebrow">Definition</p>
      <h2 id="product-clarity-definition" className="mt-2 text-xl font-semibold tracking-tight">
        {DEFINITION_HEADING}
      </h2>
      <p className="mt-3 max-w-3xl text-muted-foreground">{PRODUCT_CLARITY_DEFINITION}</p>
    </section>
  );
}

export function HomeFaq() {
  return <FaqList items={HOME_FAQ} labelledBy="product-clarity-faq" />;
}
