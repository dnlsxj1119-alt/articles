// 산업 뉴스 분석 서비스의 핵심 데이터 구조.
// 3~4단계(사용자 의견, 저장)에서 채워질 필드는 지금은 옵셔널로 비워둔다.

import { AnalysisResult } from "./analysis";

export type ArticleSource = "url" | "text" | "keyword";

export interface Article {
  id: string;
  source: ArticleSource;
  title: string;
  content: string;
  url?: string;
  createdAt: string; // ISO 8601

  // --- 2단계: AI 분석 결과 ---
  analysis?: AnalysisResult;

  // --- 3단계: 사용자 의견 & 그에 대한 반대 관점 (아직 미구현) ---
  userOpinion?: string;
  userOpinionCounterView?: string;
}

// 입력 폼에서 사용하는 값 (id, createdAt은 제출 시점에 생성)
export type ArticleDraft = Pick<Article, "title" | "content">;
