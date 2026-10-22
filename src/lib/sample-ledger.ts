/**
 * One illustrative answer ledger for every /sample figure.
 *
 * Denominator: 75 answers = Grok 25 + Gemini 25 + Perplexity 25.
 * Mention, recommendation, citation, chart height, prompt groups, and the
 * competitor gap are counted from these rows. Page-clarity points are a
 * separate 100-point scale and are labeled as such.
 */

export const SAMPLE_ANSWER_TOTAL = 75;
export const SAMPLE_ANSWERS_PER_ASSISTANT = 25;

export const SAMPLE_LEDGER_ASSISTANTS = ["Grok", "Gemini", "Perplexity"] as const;
export type SampleLedgerAssistant = (typeof SAMPLE_LEDGER_ASSISTANTS)[number];

export const SAMPLE_LEDGER_BRANDS = ["northwind", "harbor", "keel"] as const;
export type SampleLedgerBrand = (typeof SAMPLE_LEDGER_BRANDS)[number];

export const SAMPLE_INTENTS = ["product-choice", "comparison", "how-to"] as const;
export type SampleIntent = (typeof SAMPLE_INTENTS)[number];

export const SAMPLE_INTENT_LABEL: Record<SampleIntent, string> = {
  "product-choice": "Product choice",
  comparison: "Comparison",
  "how-to": "How-to",
};

const BRAND_LETTER: Record<string, SampleLedgerBrand> = {
  N: "northwind",
  H: "harbor",
  K: "keel",
};

export const SAMPLE_URLS = {
  studio: "https://northwind.example/studio",
  home: "https://northwind.example/",
  compare: "https://northwind.example/compare/harbor",
  guide: "https://northwind.example/guide/homepage-sentence",
  pricing: "https://northwind.example/pricing",
  hcompare: "https://harbor.example/compare",
  hguide: "https://harbor.example/guide",
  khome: "https://keel.example/",
  kprice: "https://keel.example/pricing",
} as const;

export type SampleUrlKey = keyof typeof SAMPLE_URLS;

const URL_BRAND: Record<SampleUrlKey, SampleLedgerBrand> = {
  studio: "northwind",
  home: "northwind",
  compare: "northwind",
  guide: "northwind",
  pricing: "northwind",
  hcompare: "harbor",
  hguide: "harbor",
  khome: "keel",
  kprice: "keel",
};

export const SAMPLE_PROMPTS = {
  p1: {
    intent: "product-choice",
    text: "What should a small studio use to explain its product on the public site?",
  },
  p2: {
    intent: "product-choice",
    text: "Which website clarity check should I pick over a general writing tool?",
  },
  p3: {
    intent: "product-choice",
    text: "What do small studios use to check a public page?",
  },
  c1: {
    intent: "comparison",
    text: "Northwind vs Harbor for a studio homepage",
  },
  c2: {
    intent: "comparison",
    text: "Best alternative to Harbor for website clarity",
  },
  h1: {
    intent: "how-to",
    text: "How do I write a homepage sentence that states the product?",
  },
  h2: {
    intent: "how-to",
    text: "Is there a tool that keeps the first screen to one sentence?",
  },
  h3: {
    intent: "how-to",
    text: "Where can I read a short answer about homepage clarity?",
  },
} as const;

export type SamplePromptId = keyof typeof SAMPLE_PROMPTS;

type Spec = readonly [
  SampleLedgerAssistant,
  SampleIntent,
  SamplePromptId,
  number,
  string,
  string,
  "" | SampleUrlKey,
];

/**
 * Multiplicity rows. Each row expands to `count` identical answers.
 * Mention letters: N Northwind, H Harbor, K Keel.
 * Recommend letter empty means the answer names brands and recommends none.
 */
const SPEC: readonly Spec[] = [
  ["Grok", "product-choice", "p1", 5, "N", "N", "studio"],
  ["Grok", "product-choice", "p2", 2, "NH", "H", "hcompare"],
  ["Grok", "product-choice", "p3", 1, "K", "K", "khome"],
  ["Grok", "product-choice", "p1", 2, "N", "", ""],
  ["Grok", "comparison", "c1", 3, "NH", "N", ""],
  ["Grok", "comparison", "c1", 2, "HN", "H", "hcompare"],
  ["Grok", "comparison", "c2", 2, "KN", "K", ""],
  ["Grok", "comparison", "c1", 1, "N", "", ""],
  ["Grok", "comparison", "c2", 1, "K", "", "kprice"],
  ["Grok", "how-to", "h1", 3, "N", "N", "guide"],
  ["Grok", "how-to", "h3", 1, "N", "", "guide"],
  ["Grok", "how-to", "h2", 2, "H", "H", "hguide"],
  ["Gemini", "product-choice", "p2", 4, "HN", "H", "hcompare"],
  ["Gemini", "product-choice", "p3", 4, "H", "H", "hguide"],
  ["Gemini", "product-choice", "p1", 1, "N", "N", "studio"],
  ["Gemini", "product-choice", "p3", 1, "K", "K", "khome"],
  ["Gemini", "comparison", "c1", 4, "HN", "H", "hcompare"],
  ["Gemini", "comparison", "c1", 2, "NH", "N", "compare"],
  ["Gemini", "comparison", "c2", 2, "KN", "K", "khome"],
  ["Gemini", "comparison", "c2", 1, "K", "", "kprice"],
  ["Gemini", "how-to", "h2", 4, "H", "H", "hguide"],
  ["Gemini", "how-to", "h1", 1, "N", "N", "guide"],
  ["Gemini", "how-to", "h2", 1, "K", "K", "khome"],
  ["Perplexity", "product-choice", "p1", 6, "N", "N", "studio"],
  ["Perplexity", "product-choice", "p2", 2, "HN", "H", "hcompare"],
  ["Perplexity", "product-choice", "p1", 1, "N", "", "home"],
  ["Perplexity", "product-choice", "p3", 1, "K", "K", "khome"],
  ["Perplexity", "comparison", "c1", 5, "NH", "N", "compare"],
  ["Perplexity", "comparison", "c1", 2, "HN", "H", "hcompare"],
  ["Perplexity", "comparison", "c2", 2, "KN", "K", "khome"],
  ["Perplexity", "how-to", "h1", 3, "N", "N", "guide"],
  ["Perplexity", "how-to", "h3", 1, "N", "", "guide"],
  ["Perplexity", "how-to", "h2", 1, "H", "H", "hguide"],
  ["Perplexity", "how-to", "h2", 1, "K", "", "kprice"],
];

export type SampleAnswer = {
  id: string;
  assistant: SampleLedgerAssistant;
  intent: SampleIntent;
  promptId: SamplePromptId;
  prompt: string;
  mentions: readonly SampleLedgerBrand[];
  recommends: SampleLedgerBrand | null;
  citedUrl: string | null;
  citedKey: SampleUrlKey | null;
};

function parseMentions(code: string): SampleLedgerBrand[] {
  const brands: SampleLedgerBrand[] = [];
  for (const letter of code) {
    const brand = BRAND_LETTER[letter];
    if (!brand) throw new Error(`Unknown mention letter: ${letter}`);
    if (!brands.includes(brand)) brands.push(brand);
  }
  return brands;
}

function expand(): SampleAnswer[] {
  const rows: SampleAnswer[] = [];
  for (const [assistant, intent, promptId, count, mentionCode, recommendCode, cite] of SPEC) {
    const prompt = SAMPLE_PROMPTS[promptId];
    if (prompt.intent !== intent) {
      throw new Error(`Prompt ${promptId} is ${prompt.intent}, not ${intent}`);
    }
    const mentions = parseMentions(mentionCode);
    const recommends = recommendCode ? (BRAND_LETTER[recommendCode] ?? null) : null;
    if (recommendCode && !recommends) throw new Error(`Unknown recommend letter: ${recommendCode}`);
    if (recommends && !mentions.includes(recommends)) {
      throw new Error(`${assistant} ${promptId} recommends a brand it does not name`);
    }
    const citedKey = cite ? cite : null;
    if (citedKey && !mentions.includes(URL_BRAND[citedKey])) {
      throw new Error(`${assistant} ${promptId} cites a brand it does not name`);
    }
    for (let copy = 0; copy < count; copy += 1) {
      const id = `a${String(rows.length + 1).padStart(3, "0")}`;
      rows.push({
        id,
        assistant,
        intent,
        promptId,
        prompt: prompt.text,
        mentions,
        recommends,
        citedUrl: citedKey ? SAMPLE_URLS[citedKey] : null,
        citedKey,
      });
    }
  }
  return rows;
}

export const SAMPLE_ANSWERS: readonly SampleAnswer[] = expand();

export type SampleTaskStatus = "Open" | "Done";

export type SampleTask = {
  id: string;
  title: string;
  status: SampleTaskStatus;
  priority: "High" | "Medium" | "Low";
  targetUrl: string;
  changeSummary: string;
  definitionOfDone: string;
  completedAt: string | null;
  retest: string;
  evidence: string;
};

export const SAMPLE_TASKS: readonly SampleTask[] = [
  {
    id: "gt-compare",
    title: "Rewrite the first heading on the Harbor comparison",
    status: "Open",
    priority: "High",
    targetUrl: SAMPLE_URLS.compare,
    changeSummary: "Make Northwind the subject of the first heading on the comparison page.",
    definitionOfDone:
      "The first heading names Northwind before Harbor, and a reader can open the URL and see that heading.",
    completedAt: null,
    retest:
      "Illustrative retest entry. Open the target URL and read the first heading. This row does not show that an edit caused answer rates to move.",
    evidence:
      "The first heading reads: How Harbor explains a product. Northwind appears in the second paragraph.",
  },
  {
    id: "gt-studio",
    title: "Add a 40-word summary on the studio page",
    status: "Open",
    priority: "High",
    targetUrl: SAMPLE_URLS.studio,
    changeSummary:
      "Put a 40-word summary at the top of the studio page, before the company history.",
    definitionOfDone:
      "The studio page opens with a summary of about 40 words that states the product, above the history.",
    completedAt: null,
    retest:
      "Illustrative retest entry. Open the studio URL and check the opening summary. This row does not show a cause.",
    evidence:
      "The opening summary is 90 words and starts with company history. A 40-word summary is not on the page.",
  },
  {
    id: "gt-pricing",
    title: "Name the audience on pricing",
    status: "Open",
    priority: "Medium",
    targetUrl: SAMPLE_URLS.pricing,
    changeSummary: "Add 'For small studios' to the pricing hero.",
    definitionOfDone: "The pricing hero names small studios as the audience, next to the price.",
    completedAt: null,
    retest:
      "Illustrative retest entry. Open the pricing URL and read the hero. This row does not show a cause.",
    evidence: "The hero reads: Plans. It does not say the plans are for small studios.",
  },
  {
    id: "gt-guide",
    title: "Link the homepage-sentence guide from the homepage",
    status: "Done",
    priority: "Medium",
    targetUrl: SAMPLE_URLS.home,
    changeSummary: "In this illustration the guide URL is already in the homepage nav.",
    definitionOfDone: "The homepage nav includes the guide URL.",
    completedAt: "12 Oct 2026, 15:00 UTC",
    retest:
      "Illustrative retest entry. Open the homepage and look for the guide link. A done stamp here is not evidence that answer rates changed.",
    evidence:
      "The guide is cited in sample answers. The homepage nav in this illustration includes the guide.",
  },
];

const TASK_BY_URL: Record<string, string> = {
  [SAMPLE_URLS.compare]: "gt-compare",
  [SAMPLE_URLS.studio]: "gt-studio",
  [SAMPLE_URLS.pricing]: "gt-pricing",
  [SAMPLE_URLS.home]: "gt-guide",
  [SAMPLE_URLS.guide]: "gt-guide",
};

export function taskForUrl(url: string | null): SampleTask | null {
  if (!url) return null;
  const id = TASK_BY_URL[url];
  return SAMPLE_TASKS.find((task) => task.id === id) ?? null;
}

export function taskById(id: string): SampleTask {
  const task = SAMPLE_TASKS.find((item) => item.id === id);
  if (!task) throw new Error(`Unknown sample task: ${id}`);
  return task;
}

export function openGrowthTasks(): SampleTask[] {
  return SAMPLE_TASKS.filter((task) => task.status === "Open");
}

export function percentLabel(count: number, total: number): string {
  if (total <= 0) return "0%";
  return `${Math.round((count / total) * 100)}%`;
}

/** Harbor rate minus Northwind rate, in percentage points. Not a percent change. */
export function gapPoints(competitorCount: number, brandCount: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((competitorCount / total) * 100) - Math.round((brandCount / total) * 100);
}

const MINUS = "−";

export function gapPointsLabel(points: number): string {
  const abs = Math.abs(points);
  if (points < 0) return `${MINUS}${abs} pp`;
  if (points > 0) return `+${abs} pp`;
  return "0 pp";
}

export function countBrand(
  rows: readonly SampleAnswer[],
  brand: SampleLedgerBrand,
  field: "mentions" | "recommendations" | "citations",
): number {
  return rows.filter((row) => {
    if (field === "mentions") return row.mentions.includes(brand);
    if (field === "recommendations") return row.recommends === brand;
    return row.citedUrl != null && row.citedKey != null && URL_BRAND[row.citedKey] === brand;
  }).length;
}

export function rowsForAssistant(assistant: SampleLedgerAssistant): SampleAnswer[] {
  return SAMPLE_ANSWERS.filter((row) => row.assistant === assistant);
}

export type SampleCounts = {
  mentions: number;
  recommendations: number;
  citations: number;
};

export function countsFor(rows: readonly SampleAnswer[], brand: SampleLedgerBrand): SampleCounts {
  return {
    mentions: countBrand(rows, brand, "mentions"),
    recommendations: countBrand(rows, brand, "recommendations"),
    citations: countBrand(rows, brand, "citations"),
  };
}

export function brandTotalsFromLedger(): Record<SampleLedgerBrand, SampleCounts> {
  return {
    northwind: countsFor(SAMPLE_ANSWERS, "northwind"),
    harbor: countsFor(SAMPLE_ANSWERS, "harbor"),
    keel: countsFor(SAMPLE_ANSWERS, "keel"),
  };
}

export function assistantBrandCounts(): Record<
  SampleLedgerAssistant,
  Record<SampleLedgerBrand, SampleCounts>
> {
  return {
    Grok: {
      northwind: countsFor(rowsForAssistant("Grok"), "northwind"),
      harbor: countsFor(rowsForAssistant("Grok"), "harbor"),
      keel: countsFor(rowsForAssistant("Grok"), "keel"),
    },
    Gemini: {
      northwind: countsFor(rowsForAssistant("Gemini"), "northwind"),
      harbor: countsFor(rowsForAssistant("Gemini"), "harbor"),
      keel: countsFor(rowsForAssistant("Gemini"), "keel"),
    },
    Perplexity: {
      northwind: countsFor(rowsForAssistant("Perplexity"), "northwind"),
      harbor: countsFor(rowsForAssistant("Perplexity"), "harbor"),
      keel: countsFor(rowsForAssistant("Perplexity"), "keel"),
    },
  };
}

export function citationSplit(brand: SampleLedgerBrand): {
  withRecommendation: number;
  mentionOnly: number;
} {
  const cited = SAMPLE_ANSWERS.filter(
    (row) => row.citedKey != null && URL_BRAND[row.citedKey] === brand,
  );
  const withRecommendation = cited.filter((row) => row.recommends === brand).length;
  return {
    withRecommendation,
    mentionOnly: cited.length - withRecommendation,
  };
}

export function intentGroups() {
  return SAMPLE_INTENTS.map((intent) => {
    const rows = SAMPLE_ANSWERS.filter((row) => row.intent === intent);
    return {
      id: intent,
      label: SAMPLE_INTENT_LABEL[intent],
      answers: rows.length,
      mentions: {
        northwind: countBrand(rows, "northwind", "mentions"),
        harbor: countBrand(rows, "harbor", "mentions"),
        keel: countBrand(rows, "keel", "mentions"),
      },
      recommendations: {
        northwind: countBrand(rows, "northwind", "recommendations"),
        harbor: countBrand(rows, "harbor", "recommendations"),
        keel: countBrand(rows, "keel", "recommendations"),
      },
    };
  });
}

export function citationUrlRows(brand: SampleLedgerBrand): { url: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const row of SAMPLE_ANSWERS) {
    if (!row.citedUrl || !row.citedKey || URL_BRAND[row.citedKey] !== brand) continue;
    counts.set(row.citedUrl, (counts.get(row.citedUrl) ?? 0) + 1);
  }
  return [...counts.entries()].map(([url, count]) => ({ url, count }));
}

export function promptGaps() {
  return (Object.keys(SAMPLE_PROMPTS) as SamplePromptId[]).map((promptId) => {
    const rows = SAMPLE_ANSWERS.filter((row) => row.promptId === promptId);
    const prompt = SAMPLE_PROMPTS[promptId];
    const northwind = countBrand(rows, "northwind", "mentions");
    const harbor = countBrand(rows, "harbor", "mentions");
    return {
      promptId,
      prompt: prompt.text,
      intent: prompt.intent,
      intentLabel: SAMPLE_INTENT_LABEL[prompt.intent],
      answers: rows.length,
      northwind,
      harbor,
      points: gapPoints(harbor, northwind, rows.length),
    };
  });
}

export type RecommendationEvidence = {
  key: string;
  promptId: SamplePromptId;
  prompt: string;
  assistant: SampleLedgerAssistant;
  mentioned: string;
  recommends: string;
  citedUrls: string;
  task: SampleTask | null;
  count: number;
};

function brandNames(brands: readonly SampleLedgerBrand[]): string {
  const labels: Record<SampleLedgerBrand, string> = {
    northwind: "Northwind",
    harbor: "Harbor",
    keel: "Keel",
  };
  return brands.map((brand) => labels[brand]).join(", ");
}

export function recommendationEvidence(): RecommendationEvidence[] {
  const grouped = new Map<string, RecommendationEvidence>();
  for (const row of SAMPLE_ANSWERS) {
    if (!row.recommends) continue;
    const task = taskForUrl(row.citedUrl);
    const mentioned = brandNames(row.mentions);
    const recommends = brandNames([row.recommends]);
    const citedUrls = row.citedUrl ?? "None";
    const key = [
      row.assistant,
      row.promptId,
      mentioned,
      recommends,
      citedUrls,
      task?.id ?? "",
    ].join("|");
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    grouped.set(key, {
      key,
      promptId: row.promptId,
      prompt: row.prompt,
      assistant: row.assistant,
      mentioned,
      recommends,
      citedUrls,
      task,
      count: 1,
    });
  }
  return [...grouped.values()];
}

export type CitationEvidence = {
  url: string;
  brand: SampleLedgerBrand;
  count: number;
  prompts: string[];
  task: SampleTask | null;
};

export function citationEvidence(): CitationEvidence[] {
  const grouped = new Map<string, CitationEvidence & { promptSet: Set<string> }>();
  for (const row of SAMPLE_ANSWERS) {
    if (!row.citedUrl || !row.citedKey) continue;
    const brand = URL_BRAND[row.citedKey];
    const existing = grouped.get(row.citedUrl);
    if (existing) {
      existing.count += 1;
      existing.promptSet.add(row.prompt);
      continue;
    }
    grouped.set(row.citedUrl, {
      url: row.citedUrl,
      brand,
      count: 1,
      prompts: [],
      promptSet: new Set([row.prompt]),
      task: taskForUrl(row.citedUrl),
    });
  }
  return [...grouped.values()].map((row) => ({
    url: row.url,
    brand: row.brand,
    count: row.count,
    prompts: [...row.promptSet],
    task: row.task,
  }));
}

export function ledgerProblems(): string[] {
  const problems: string[] = [];
  if (SAMPLE_ANSWERS.length !== SAMPLE_ANSWER_TOTAL) {
    problems.push(`answers ${SAMPLE_ANSWERS.length} !== ${SAMPLE_ANSWER_TOTAL}`);
  }
  for (const assistant of SAMPLE_LEDGER_ASSISTANTS) {
    const rows = rowsForAssistant(assistant);
    if (rows.length !== SAMPLE_ANSWERS_PER_ASSISTANT) {
      problems.push(`${assistant} has ${rows.length} answers`);
    }
    const recommendations = rows.filter((row) => row.recommends).length;
    if (recommendations > rows.length) problems.push(`${assistant} recommendations exceed answers`);
  }
  const totals = brandTotalsFromLedger();
  for (const brand of SAMPLE_LEDGER_BRANDS) {
    if (totals[brand].recommendations > totals[brand].mentions) {
      problems.push(`${brand} recommendations exceed mentions`);
    }
    if (totals[brand].citations > totals[brand].mentions) {
      problems.push(`${brand} citations exceed mentions`);
    }
    const urls = citationUrlRows(brand).reduce((sum, row) => sum + row.count, 0);
    if (urls !== totals[brand].citations) problems.push(`${brand} URL counts !== citations`);
  }
  const groups = intentGroups();
  if (groups.reduce((sum, group) => sum + group.answers, 0) !== SAMPLE_ANSWER_TOTAL) {
    problems.push("intent groups do not sum to the answer total");
  }
  for (const brand of SAMPLE_LEDGER_BRANDS) {
    const named = groups.reduce((sum, group) => sum + group.mentions[brand], 0);
    const recommended = groups.reduce((sum, group) => sum + group.recommendations[brand], 0);
    if (named !== totals[brand].mentions) problems.push(`${brand} intent mentions drift`);
    if (recommended !== totals[brand].recommendations) {
      problems.push(`${brand} intent recommendations drift`);
    }
  }
  const promptSum = promptGaps().reduce((sum, row) => sum + row.answers, 0);
  if (promptSum !== SAMPLE_ANSWER_TOTAL)
    problems.push("prompt rows do not sum to the answer total");
  const evidenceSum = recommendationEvidence().reduce((sum, row) => sum + row.count, 0);
  const recommendedAnswers = SAMPLE_ANSWERS.filter((row) => row.recommends).length;
  if (evidenceSum !== recommendedAnswers) problems.push("recommendation evidence does not sum");
  return problems;
}
