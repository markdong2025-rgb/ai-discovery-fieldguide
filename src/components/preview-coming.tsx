import { AppShell } from "@/components/app-shell";
import { PREVIEW_STAMP, type PreviewComingPage } from "@/lib/report-nav";

export function PreviewComing({ page }: { page: PreviewComingPage }) {
  return (
    <AppShell currentPath={page.path}>
      <section aria-label={page.title} className="mx-auto max-w-3xl space-y-4">
        <p className="text-[11px] font-medium tracking-wide text-[#4338ca]">{PREVIEW_STAMP}</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1b1733]">{page.title}</h1>
        <p className="text-sm font-medium text-[#4338ca]">Coming · Preview</p>
        <p className="text-sm leading-6 text-[#3c3758]">{page.body}</p>
        <ul className="space-y-2 text-sm text-[#3c3758]">
          {page.notes.map((note) => (
            <li key={note} className="rounded-xl border border-[#e7e4f4] bg-white px-3 py-2">
              {note}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3 pt-2">
          {page.links.map((link) => (
            <a key={link.href} href={link.href} className="btn btn-outline">
              {link.label}
            </a>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
