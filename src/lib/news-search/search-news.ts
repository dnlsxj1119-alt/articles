import { fetchGoogleNewsRegion } from "./google-news";
import { buildOrQuery, expandToEnglishTerms } from "./keyword-expansion";
import { NewsSearchRequestError } from "./errors";
import { fetchAllPublisherFeeds } from "./publisher-feeds";
import type { NewsSearchItem, NewsSearchResult, SourceFetchResult } from "./types";

const MAX_RESULTS = 60;

const DEFAULT_KOREAN_QUERY = "반도체";
const DEFAULT_ENGLISH_QUERIES = [
  "AI Semiconductor",
  "HBM",
  "TSMC",
  "Samsung Semiconductor",
  "SK hynix",
  "NVIDIA",
];

function mergeAndSort(results: SourceFetchResult[]): NewsSearchItem[] {
  const seenLinks = new Set<string>();
  const merged: NewsSearchItem[] = [];

  for (const { region, items } of results) {
    for (const item of items) {
      if (seenLinks.has(item.link)) continue;
      seenLinks.add(item.link);
      merged.push({ ...item, region });
    }
  }

  merged.sort((a, b) => {
    const at = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const bt = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return bt - at;
  });

  return merged;
}

function isFulfilled<T>(r: PromiseSettledResult<T>): r is PromiseFulfilledResult<T> {
  return r.status === "fulfilled";
}

// Google News RSS(검색어 기반) + 원문 URL을 직접 주는 언론사/업계지 RSS를 병렬로 함께 검색한다.
// 검색어가 있으면 한국어 검색 + (대표 키워드만 확장한) 영어 검색을 함께 수행한다.
// 검색어가 비어있으면 대표 반도체 키워드 여러 개로 자동 검색한다.
// 개별 요청 중 일부가 실패해도 나머지 결과는 그대로 반환하고, 전부 실패했을 때만 에러를 던진다.
export async function searchNews(rawQuery: string | undefined): Promise<NewsSearchResult> {
  const trimmed = rawQuery?.trim() ?? "";

  const googleFetches: Promise<SourceFetchResult>[] = trimmed
    ? [
        fetchGoogleNewsRegion(trimmed, "kr"),
        fetchGoogleNewsRegion(buildOrQuery(expandToEnglishTerms(trimmed)), "intl"),
      ]
    : [
        fetchGoogleNewsRegion(DEFAULT_KOREAN_QUERY, "kr"),
        ...DEFAULT_ENGLISH_QUERIES.map((q) => fetchGoogleNewsRegion(q, "intl")),
      ];

  const settled = await Promise.allSettled([...googleFetches, ...fetchAllPublisherFeeds(trimmed)]);
  const succeeded = settled.filter(isFulfilled).map((r) => r.value);

  if (succeeded.length === 0) {
    const firstError = settled.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
    throw firstError?.reason ?? new NewsSearchRequestError("All news sources failed");
  }

  return { query: trimmed, items: mergeAndSort(succeeded).slice(0, MAX_RESULTS) };
}
