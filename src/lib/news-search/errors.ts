// 뉴스 검색 관련 에러 타입. OpenAI/Supabase/URL 추출 에러와는 분리해서 다룬다.

export class NewsSearchTimeoutError extends Error {
  constructor() {
    super("News search request timed out");
    this.name = "NewsSearchTimeoutError";
  }
}

export class NewsSearchRequestError extends Error {
  constructor(message = "Failed to fetch news search results") {
    super(message);
    this.name = "NewsSearchRequestError";
  }
}

export class NewsSearchParseError extends Error {
  constructor(message = "Failed to parse news search results") {
    super(message);
    this.name = "NewsSearchParseError";
  }
}
