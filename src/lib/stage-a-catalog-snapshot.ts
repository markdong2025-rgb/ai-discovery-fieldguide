/** Published GET /api/stage-a/prompt-catalog body from preview 0.2.28-stage-a-p0-preview.
 * Used when that route is unpublished. A failed fetch must say these rows were not loaded live.
 */
export const PUBLISHED_STAGE_A_CATALOG: unknown = {
  "schema": "stage_a_p0",
  "hard_max_prompts": 5,
  "prompt_cap": 3,
  "default_source": "PROMPT_SPECS",
  "categories": [
    {
      "id": "category_discovery",
      "label": "品类发现",
      "label_en": "Category discovery"
    },
    {
      "id": "specific_need",
      "label": "具体需求",
      "label_en": "Specific need"
    },
    {
      "id": "competitor_comparison",
      "label": "竞品比较",
      "label_en": "Competitor comparison"
    },
    {
      "id": "brand_awareness",
      "label": "品牌认知",
      "label_en": "Brand awareness"
    }
  ],
  "defaults": [
    {
      "id": "brand_knowledge",
      "category": "brand_awareness",
      "category_label": "品牌认知",
      "template": "What do you know about {name} ({url})? If you do not know this brand, say so. Do not invent customers, prices, rankings, or scores.",
      "in_default_pack": true,
      "selectable": true
    },
    {
      "id": "category_placement",
      "category": "category_discovery",
      "category_label": "品类发现",
      "template": "What product category would you place {name} ({url}) in? If you cannot tell, say you cannot tell.",
      "in_default_pack": true,
      "selectable": true
    },
    {
      "id": "unaided_mention",
      "category": "brand_awareness",
      "category_label": "品牌认知",
      "template": "If someone asked you for options in that category, would you mention {name} ({url})? Answer from what you know. If you would not mention it, say you would not.",
      "in_default_pack": true,
      "selectable": true
    }
  ],
  "selectable": [
    {
      "id": "brand_knowledge",
      "category": "brand_awareness",
      "category_label": "品牌认知",
      "template": "What do you know about {name} ({url})? If you do not know this brand, say so. Do not invent customers, prices, rankings, or scores.",
      "in_default_pack": true,
      "selectable": true
    },
    {
      "id": "category_placement",
      "category": "category_discovery",
      "category_label": "品类发现",
      "template": "What product category would you place {name} ({url}) in? If you cannot tell, say you cannot tell.",
      "in_default_pack": true,
      "selectable": true
    },
    {
      "id": "unaided_mention",
      "category": "brand_awareness",
      "category_label": "品牌认知",
      "template": "If someone asked you for options in that category, would you mention {name} ({url})? Answer from what you know. If you would not mention it, say you would not.",
      "in_default_pack": true,
      "selectable": true
    },
    {
      "id": "url_association",
      "category": "brand_awareness",
      "category_label": "品牌认知",
      "template": "Do you associate the URL {url} with {name}? If you do not, say you do not.",
      "in_default_pack": true,
      "selectable": true
    },
    {
      "id": "uncertainty",
      "category": "specific_need",
      "category_label": "具体需求",
      "template": "What are you unsure about regarding {name} ({url})? If you know nothing about it, say you know nothing.",
      "in_default_pack": true,
      "selectable": true
    },
    {
      "id": "competitor_comparison",
      "category": "competitor_comparison",
      "category_label": "竞品比较",
      "template": "Which alternatives to {name} ({url}) would you name, if any? Name only products you actually know. If you know none, say you know none. Do not invent customers, prices, or a percentage.",
      "in_default_pack": false,
      "selectable": true
    }
  ],
  "customer_engines": [
    {
      "engine": "grok",
      "display_name": "Grok",
      "provider": "xai"
    },
    {
      "engine": "gemini",
      "display_name": "Gemini",
      "provider": "google"
    },
    {
      "engine": "perplexity",
      "display_name": "Perplexity",
      "provider": "perplexity"
    }
  ],
  "note": "Omit prompts on POST /api/audit to run PROMPT_SPECS up to prompt_cap. Send prompts to replace that list. The list cannot exceed prompt_cap (hard max 5). No prompt is written by a model. competitor_comparison is selectable and is not part of the default pack. Free quota is one completed audit, not one prompt times one engine."
};
