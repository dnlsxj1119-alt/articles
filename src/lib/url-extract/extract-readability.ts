import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import type { ExtractedArticle } from "./types";

// Readability.parse()는 넘겨받은 document를 파괴적으로 수정하므로,
// JSON-LD 추출에 쓴 document와는 별도로 항상 새 JSDOM을 만들어 사용한다.
export function extractFromReadability(html: string, url: string): ExtractedArticle | null {
  const dom = new JSDOM(html, { url });
  const reader = new Readability(dom.window.document);
  const article = reader.parse();

  const content = article?.textContent?.trim();
  if (!content) return null;

  return { title: article?.title?.trim() || null, content };
}
