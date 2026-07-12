"use client";

import { useEffect, useState } from "react";
import { extractArticle } from "@/lib/api/extract-article";
import type {
  NewsRegion,
  NewsSearchErrorResponse,
  NewsSearchItem,
  NewsSearchResponse,
} from "@/types/news-search";
import type { ExtractArticleResponse } from "@/types/url-extract";

interface NewsSearchFormProps {
  onExtracted: (result: ExtractArticleResponse) => void;
  onSwitchToTextTab: () => void;
}

type SearchOutcome = { ok: true; data: NewsSearchResponse } | { ok: false; error: string };

type RegionFilter = "all" | NewsRegion;

const SUGGESTED_KEYWORDS = ["HBM", "TSMC", "삼성전자", "SK하이닉스", "NVIDIA", "Micron", "Packaging", "EUV"];

const REGION_FILTER_LABEL: Record<RegionFilter, string> = {
  all: "전체",
  kr: "한국",
  intl: "해외",
};

const REGION_BADGE: Record<NewsRegion, string> = {
  kr: "🇰🇷 한국",
  intl: "🇺🇸 해외",
};

async function fetchNews(query: string): Promise<SearchOutcome> {
  const res = await fetch(`/api/search-news?q=${encodeURIComponent(query)}`);
  const json = await res.json().catch(() => null);

  if (!res.ok || !json) {
    const message =
      (json as NewsSearchErrorResponse | null)?.error?.message ?? "뉴스 검색에 실패했습니다.";
    return { ok: false, error: message };
  }

  return { ok: true, data: json.data as NewsSearchResponse };
}

function formatPublishedAt(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString("ko-KR");
}

export default function NewsSearchForm({ onExtracted, onSwitchToTextTab }: NewsSearchFormProps) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<NewsSearchItem[]>([]);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("all");
  // 진입 시 자동으로 기본 검색이 실행되므로 초기값을 true로 시작한다.
  const [isSearching, setIsSearching] = useState(true);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [extractingLink, setExtractingLink] = useState<string | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);

  function applySearchResult(result: SearchOutcome) {
    setIsSearching(false);
    if (!result.ok) {
      setSearchError(result.error);
      setItems([]);
    } else {
      setSearchError(null);
      setItems(result.data.items);
    }
  }

  // 검색어가 비어있으면 대표 반도체 키워드들로 최신 뉴스를 자동 검색한다.
  useEffect(() => {
    let cancelled = false;

    fetchNews("").then((result) => {
      if (cancelled) return;
      applySearchResult(result);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function runSearch(q: string) {
    if (isSearching) return; // 중복 클릭 방지

    setIsSearching(true);
    setSearchError(null);

    const result = await fetchNews(q);
    applySearchResult(result);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runSearch(query);
  }

  function handleSuggestedClick(keyword: string) {
    setQuery(keyword);
    runSearch(keyword);
  }

  async function handleCardClick(item: NewsSearchItem) {
    if (extractingLink) return; // 중복 클릭 방지

    setExtractingLink(item.link);
    setExtractError(null);

    // 기존 URL 추출 API를 그대로 재사용한다 (새로운 추출 로직 없음).
    const result = await extractArticle(item.link);

    setExtractingLink(null);

    if (result.error) {
      setExtractError(result.error.message);
      return;
    }

    onExtracted(result.data);
    onSwitchToTextTab();
  }

  const displayedItems = regionFilter === "all" ? items : items.filter((item) => item.region === regionFilter);

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="검색어를 입력하세요 (비워두면 반도체 뉴스)"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
        />
        <button
          type="submit"
          disabled={isSearching}
          className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isSearching ? "검색 중..." : "검색"}
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {SUGGESTED_KEYWORDS.map((keyword) => (
          <button
            key={keyword}
            type="button"
            onClick={() => handleSuggestedClick(keyword)}
            disabled={isSearching}
            className="rounded-full border border-slate-300 px-2.5 py-1 text-xs text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {keyword}
          </button>
        ))}
      </div>

      <div className="flex gap-1.5">
        {(["all", "kr", "intl"] as RegionFilter[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setRegionFilter(key)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              regionFilter === key
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {REGION_FILTER_LABEL[key]}
          </button>
        ))}
      </div>

      {extractError && (
        <p className="text-sm text-red-600" role="alert">
          {extractError}
        </p>
      )}

      {isSearching && items.length === 0 && <p className="text-sm text-slate-400">검색 중...</p>}

      {!isSearching && searchError && <p className="text-sm text-red-600">{searchError}</p>}

      {!searchError && !isSearching && displayedItems.length === 0 && (
        <p className="text-sm text-slate-400">검색 결과가 없습니다.</p>
      )}

      {displayedItems.length > 0 && (
        <ul className="flex flex-col gap-2">
          {displayedItems.map((item) => (
            <li key={item.link}>
              <button
                type="button"
                onClick={() => handleCardClick(item)}
                disabled={extractingLink !== null}
                className="w-full rounded-lg border border-slate-200 p-3 text-left transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 text-sm font-semibold text-slate-800">{item.title}</p>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                    {REGION_BADGE[item.region]}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-400">
                  {item.source && <span>{item.source}</span>}
                  {formatPublishedAt(item.publishedAt) && <span>{formatPublishedAt(item.publishedAt)}</span>}
                </div>
                {extractingLink === item.link && (
                  <p className="mt-1.5 text-xs text-slate-500">본문 가져오는 중...</p>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
