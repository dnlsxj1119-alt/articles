export type NewsRegion = "kr" | "intl";

// RSS에서 그대로 파싱한 원본 항목 (지역 태그가 붙기 전).
export interface RawNewsItem {
  title: string;
  link: string;
  source: string | null;
  publishedAt: string | null;
}

export interface NewsSearchItem extends RawNewsItem {
  region: NewsRegion;
}

export interface NewsSearchResult {
  query: string;
  items: NewsSearchItem[];
}

// 소스 하나(Google News의 한 지역 검색, 또는 언론사 RSS 피드 하나)를 가져온 결과.
export interface SourceFetchResult {
  region: NewsRegion;
  items: RawNewsItem[];
}
