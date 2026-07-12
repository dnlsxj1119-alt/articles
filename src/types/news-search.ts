export type NewsRegion = "kr" | "intl";

export interface NewsSearchItem {
  title: string;
  link: string;
  source: string | null;
  publishedAt: string | null;
  region: NewsRegion;
}

export interface NewsSearchResponse {
  query: string;
  items: NewsSearchItem[];
}

export interface NewsSearchErrorResponse {
  error: {
    code: string;
    message: string;
  };
}
