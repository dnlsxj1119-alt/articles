import { NewsSearchRequestError, NewsSearchTimeoutError } from "./errors";
import { parseRssItems } from "./parse-rss";
import type { NewsRegion, SourceFetchResult } from "./types";

const GOOGLE_NEWS_RSS_URL = "https://news.google.com/rss/search";
const FETCH_TIMEOUT_MS = 10_000;
const USER_AGENT = "Mozilla/5.0 (compatible; NewsAnalysisBot/1.0; personal-use news search)";

const REGION_LOCALE: Record<NewsRegion, { hl: string; gl: string; ceid: string }> = {
  kr: { hl: "ko", gl: "KR", ceid: "KR:ko" },
  intl: { hl: "en-US", gl: "US", ceid: "US:en" },
};

// Google News RSS는 검색어 기반 결과를 주지만, 결과의 <link>가 Google 자체 리다이렉트 URL이라
// JS 실행 없이는 실제 기사 URL로 풀리지 않는 경우가 많다 (알려진 한계, 문서에 명시).
export async function fetchGoogleNewsRegion(query: string, region: NewsRegion): Promise<SourceFetchResult> {
  const locale = REGION_LOCALE[region];
  const url = new URL(GOOGLE_NEWS_RSS_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("hl", locale.hl);
  url.searchParams.set("gl", locale.gl);
  url.searchParams.set("ceid", locale.ceid);

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, text/xml" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new NewsSearchTimeoutError();
    }
    throw new NewsSearchRequestError(`Failed to fetch Google News RSS (${region}: ${query})`);
  }

  if (!res.ok) {
    throw new NewsSearchRequestError(`Google News RSS returned HTTP ${res.status} (${region}: ${query})`);
  }

  const xml = await res.text();
  return { region, items: parseRssItems(xml) };
}
