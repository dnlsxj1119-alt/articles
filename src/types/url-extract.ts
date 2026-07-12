export type ExtractionMethod = "jsonld" | "readability";

// 기사 출처 메타데이터. src/types/saved-article.ts의 SavedArticle/CreateArticlePayload가
// 이 타입을 그대로 재사용한다 (추출 결과와 저장 데이터의 출처 필드는 동일한 모양이다).
export interface ArticleSourceMetadata {
  sourceUrl: string | null;
  finalUrl: string | null;
  sourceName: string | null;
  publishedAt: string | null;
  author: string | null;
  extractionMethod: ExtractionMethod | null;
}

export interface ExtractArticleResponse extends ArticleSourceMetadata {
  title: string | null;
  content: string;
}

export interface ExtractArticleErrorResponse {
  error: {
    code: string;
    message: string;
  };
}
