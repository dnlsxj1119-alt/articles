import { expandToEnglishTerms } from "./keyword-expansion";
import { NewsSearchRequestError, NewsSearchTimeoutError } from "./errors";
import { parseRssItems } from "./parse-rss";
import type { NewsRegion, SourceFetchResult } from "./types";

const FETCH_TIMEOUT_MS = 10_000;
const USER_AGENT = "Mozilla/5.0 (compatible; NewsAnalysisBot/1.0; personal-use news search)";

interface PublisherFeed {
  url: string;
  region: NewsRegion;
  sourceName: string;
  // 검색어가 없을 때(기본 목록)도 반도체 관련 키워드로 걸러낼지 여부.
  // 이미 반도체/전자 전문지인 곳(EE Times, Semiconductor Engineering)은 최신 글을 그대로 보여준다.
  filterInDefaultMode: boolean;
}

// Google News RSS의 링크는 실제 기사 URL로 잘 풀리지 않는 경우가 많아(문서화되지 않은 리다이렉트),
// 원문 URL을 직접 주는 언론사/업계지 RSS를 함께 검색해 보완한다.
// 실제로 살아있는 것을 확인한 피드만 등록했다 (Reuters 공개 RSS는 현재 401로 막혀 있어 제외).
const PUBLISHER_FEEDS: PublisherFeed[] = [
  {
    url: "https://www.yna.co.kr/rss/industry.xml",
    region: "kr",
    sourceName: "연합뉴스",
    filterInDefaultMode: true,
  },
  {
    url: "https://rss.etnews.com/Section901.xml",
    region: "kr",
    sourceName: "전자신문",
    filterInDefaultMode: true,
  },
  {
    url: "https://www.eetimes.com/feed/",
    region: "intl",
    sourceName: "EE Times",
    filterInDefaultMode: false,
  },
  {
    url: "https://semiengineering.com/feed/",
    region: "intl",
    sourceName: "Semiconductor Engineering",
    filterInDefaultMode: false,
  },
];

const DEFAULT_FILTER_TERMS_KR = ["반도체", "HBM", "삼성", "SK하이닉스", "TSMC", "메모리", "파운드리"];
const DEFAULT_FILTER_TERMS_EN = ["semiconductor", "chip", "HBM", "TSMC", "samsung", "nvidia", "foundry", "memory"];

function matchesAnyTerm(title: string, terms: string[]): boolean {
  const lower = title.toLowerCase();
  return terms.some((term) => term && lower.includes(term.toLowerCase()));
}

async function fetchOneFeed(feed: PublisherFeed): Promise<string> {
  let res: Response;
  try {
    res = await fetch(feed.url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, text/xml" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new NewsSearchTimeoutError();
    }
    throw new NewsSearchRequestError(`Failed to fetch publisher feed: ${feed.sourceName}`);
  }

  if (!res.ok) {
    throw new NewsSearchRequestError(`Publisher feed returned HTTP ${res.status}: ${feed.sourceName}`);
  }

  return res.text();
}

async function fetchPublisherFeed(feed: PublisherFeed, query: string): Promise<SourceFetchResult> {
  const xml = await fetchOneFeed(feed);
  // 언론사 RSS는 자체 <source> 태그가 없는 경우가 많아, 피드 정의에 있는 발행사명으로 채운다.
  let items = parseRssItems(xml).map((item) => ({ ...item, source: item.source ?? feed.sourceName }));

  if (query) {
    const terms = feed.region === "kr" ? [query] : expandToEnglishTerms(query);
    items = items.filter((item) => matchesAnyTerm(item.title, terms));
  } else if (feed.filterInDefaultMode) {
    const terms = feed.region === "kr" ? DEFAULT_FILTER_TERMS_KR : DEFAULT_FILTER_TERMS_EN;
    items = items.filter((item) => matchesAnyTerm(item.title, terms));
  }

  return { region: feed.region, items };
}

// 언론사/업계지 RSS는 검색 기능이 없는 "최신 기사" 피드이므로, 서버에서 받아온 뒤
// 검색어(또는 기본 모드 키워드)로 제목을 걸러내는 방식으로 흉내낸다.
export function fetchAllPublisherFeeds(query: string): Promise<SourceFetchResult>[] {
  return PUBLISHER_FEEDS.map((feed) => fetchPublisherFeed(feed, query));
}
