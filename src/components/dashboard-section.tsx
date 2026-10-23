import type { SectionModel } from "@/lib/dashboard-model";

export function DashboardSection({ model }: { model: SectionModel }) {
  return (
    <section aria-label={model.title} className="mx-auto max-w-[1100px]">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1c1733]">{model.title}</h1>
      {model.disclaimer ? (
        <p
          data-testid="sample-disclaimer"
          className="mt-3 max-w-2xl text-xs leading-5 text-[#8a86a3]"
        >
          {model.disclaimer}
        </p>
      ) : null}
      {model.lede ? (
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#6d698c]">{model.lede}</p>
      ) : null}
      {model.empty ? (
        <p
          role="status"
          className="mt-6 rounded-2xl border border-dashed border-[#e0dcf0] bg-white p-4 text-sm text-[#3c3758]"
        >
          {model.empty}
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {model.items.map((item) => (
            <li
              key={`${item.title}-${item.detail}`}
              className="rounded-2xl border border-[#eceaf6] bg-white p-4"
            >
              {item.href ? (
                <a
                  href={item.href}
                  className="font-medium text-[#5b46f5] underline-offset-2 hover:underline"
                >
                  {item.title}
                </a>
              ) : (
                <p className="font-medium text-[#1c1733]">{item.title}</p>
              )}
              <p className="mt-1 text-sm text-[#6d698c]">{item.detail}</p>
            </li>
          ))}
        </ul>
      )}
      <a
        href={model.ctaHref}
        className="mt-6 inline-flex items-center rounded-full bg-[#6d4dff] px-5 py-2.5 text-sm font-medium text-white"
      >
        {model.ctaLabel}
      </a>
    </section>
  );
}
