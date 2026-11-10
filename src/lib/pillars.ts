import { PAGES, type IndexablePath } from "@/lib/public-copy";

export type PillarKey = "aeo" | "geo" | "comparison" | "methodology" | "howItWorks" | "guides";

export type PillarMeta = {
  key: PillarKey;
  path: IndexablePath;
  title: string;
  description: string;
  h1: string;
  lede: string;
  crumb: string;
  parent?: { href: IndexablePath; label: string };
};

function pillar(key: PillarKey, path: IndexablePath): PillarMeta {
  const page = PAGES[path];
  return {
    key,
    path,
    title: page.title,
    description: page.description,
    h1: page.h1,
    lede: page.lead,
    crumb: page.crumb,
  };
}

export const PILLARS: Record<PillarKey, PillarMeta> = {
  aeo: pillar("aeo", "/aeo"),
  geo: pillar("geo", "/geo"),
  comparison: pillar("comparison", "/guides/seo-vs-aeo-vs-geo"),
  methodology: pillar("methodology", "/methodology"),
  howItWorks: pillar("howItWorks", "/how-it-works"),
  guides: pillar("guides", "/guides"),
};

export const PILLAR_LIST = Object.values(PILLARS);
