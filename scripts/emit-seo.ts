import { writeFileSync } from "node:fs";
import { renderLlmsFull, renderLlmsTxt, renderSitemapXml } from "../src/lib/public-copy";

writeFileSync("public/llms.txt", renderLlmsTxt());
writeFileSync("public/llms-full.txt", renderLlmsFull());
writeFileSync("public/sitemap.xml", renderSitemapXml());
