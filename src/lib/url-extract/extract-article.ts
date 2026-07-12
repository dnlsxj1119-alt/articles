import { JSDOM } from "jsdom";
import { MIN_ARTICLE_LENGTH } from "@/lib/constants";
import { ExtractionFailedError } from "./errors";
import { extractJsonLdData } from "./extract-json-ld";
import { extractMetaTagData } from "./extract-meta";
import { extractFromReadability } from "./extract-readability";
import { fetchArticleHtml } from "./fetch-html";
import type { ExtractionMethod } from "./types";

export interface ExtractArticleResult {
  title: string | null;
  content: string;
  sourceUrl: string; // 사용자가 입력한 원본 URL
  finalUrl: string; // 리다이렉트 후 최종 URL
  sourceName: string | null;
  publishedAt: string | null; // ISO 문자열 또는 null
  author: string | null;
  extractionMethod: ExtractionMethod;
}

function normalizeDate(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function hostnameOf(urlString: string): string | null {
  try {
    return new URL(urlString).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

// 본문: 1) JSON-LD articleBody -> 2) Readability 순으로 시도한다.
// 그 외 메타데이터(제목/출처/발행일/작성자)는 JSON-LD, OpenGraph/meta 태그, Readability, 호스트명 순으로
// 각 필드마다 우선순위대로 채운다. 본문 추출이 둘 다 실패(또는 너무 짧음)하면 ExtractionFailedError를 던져
// 클라이언트가 직접 입력으로 전환하도록 한다.
export async function extractArticleFromUrl(rawUrl: string): Promise<ExtractArticleResult> {
  const { html, finalUrl } = await fetchArticleHtml(rawUrl);

  const dom = new JSDOM(html, { url: finalUrl });
  const jsonLd = extractJsonLdData(dom.window.document);
  const meta = extractMetaTagData(dom.window.document);
  // Readability.parse()는 document를 파괴적으로 수정하므로 항상 별도 JSDOM에서 실행한다.
  const readabilityResult = extractFromReadability(html, finalUrl);

  const jsonLdBodyUsable = Boolean(
    jsonLd.articleBody && jsonLd.articleBody.trim().length >= MIN_ARTICLE_LENGTH,
  );
  const readabilityBodyUsable = Boolean(
    readabilityResult && readabilityResult.content.trim().length >= MIN_ARTICLE_LENGTH,
  );

  let content: string;
  let extractionMethod: ExtractionMethod;

  if (jsonLdBodyUsable) {
    content = jsonLd.articleBody!.trim();
    extractionMethod = "jsonld";
  } else if (readabilityBodyUsable) {
    content = readabilityResult!.content;
    extractionMethod = "readability";
  } else {
    throw new ExtractionFailedError();
  }

  return {
    title: jsonLd.headline ?? meta.ogTitle ?? readabilityResult?.title ?? null,
    content,
    sourceUrl: rawUrl,
    finalUrl,
    sourceName: jsonLd.publisherName ?? meta.ogSiteName ?? hostnameOf(finalUrl),
    publishedAt: normalizeDate(jsonLd.datePublished ?? meta.articlePublishedTime),
    author: jsonLd.author ?? meta.metaAuthor ?? null,
    extractionMethod,
  };
}
