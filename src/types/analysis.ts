// AI 분석 결과의 타입 정의. 실제 형태는 zod 스키마(src/lib/openai/schema.ts)에서
// 파생되며, 여기서는 화면/클라이언트 코드가 import할 공개 타입만 재노출한다.
export type {
  AnalysisResult,
  AnalysisKeyword,
  AnalysisStep1Result,
  AnalysisStep2Result,
  CounterPerspective,
  ImportanceItem,
  MentionType,
  PersonalImpact,
  RelatedCompany,
  RelatedTechnology,
} from "@/lib/openai/schema";

export interface AnalyzeArticleRequest {
  title?: string;
  content: string;
}

export interface AnalyzeArticleErrorResponse {
  error: {
    code: string;
    message: string;
  };
}
