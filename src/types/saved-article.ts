// 기존 타입(AnalysisResult, OpinionCounterResult, ArticleSourceMetadata)을 그대로 재사용한다.
import type { AnalysisResult } from "./analysis";
import type { OpinionCounterResult } from "./opinion";
import type { ArticleSourceMetadata, ExtractionMethod } from "./url-extract";

export type ArticleInputType = "text" | "url";

export interface SavedArticle extends ArticleSourceMetadata {
  id: string;
  originalContent: string;
  analysis: AnalysisResult;
  inputType: ArticleInputType;
  opinion: string;
  expandQuestions: string[] | null;
  counterResult: OpinionCounterResult | null;
  createdAt: string;
  updatedAt: string;
}

// 목록 화면에서 쓰는 가벼운 요약 형태.
export interface SavedArticleSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  keywords: string[];
  hasOpinion: boolean;
}

export interface CreateArticlePayload extends ArticleSourceMetadata {
  originalContent: string;
  analysis: AnalysisResult;
  inputType: ArticleInputType;
  opinion?: string;
  expandQuestions?: string[];
  counterResult?: OpinionCounterResult;
}

export interface UpdateArticlePayload {
  analysis?: AnalysisResult;
  originalContent?: string;
  inputType?: ArticleInputType;
  sourceUrl?: string | null;
  finalUrl?: string | null;
  sourceName?: string | null;
  publishedAt?: string | null;
  author?: string | null;
  extractionMethod?: ExtractionMethod | null;
  opinion?: string | null;
  expandQuestions?: string[] | null;
  counterResult?: OpinionCounterResult | null;
}
