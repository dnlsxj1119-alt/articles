import { z } from "zod";
import {
  analysisResultSchema,
  companySchema,
  counterPerspectiveSchema,
  importanceItemSchema,
  keywordSchema,
  personalImpactSchema,
  technologySchema,
} from "@/lib/openai/schema";
import { opinionCounterSchema } from "@/lib/openai/opinion-schema";

export const inputTypeSchema = z.enum(["text", "url"]);
export const extractionMethodSchema = z.enum(["jsonld", "readability"]);

// 기사 출처 메타데이터. 요청 스키마(생성)에서 재사용한다.
// 직접 입력 기사는 이 필드들을 아예 안 보낼 수도 있으므로 optional로 둔다 (누락 시 null로 취급).
const sourceMetadataFields = {
  sourceUrl: z.string().nullable().optional(),
  finalUrl: z.string().nullable().optional(),
  sourceName: z.string().nullable().optional(),
  publishedAt: z.string().nullable().optional(),
  author: z.string().nullable().optional(),
  extractionMethod: extractionMethodSchema.nullable().optional(),
};

// DB row (snake_case) — Supabase에서 그대로 돌아오는 형태를 검증한다.
// 기존 zod 서브 스키마(importanceItemSchema 등)를 그대로 재사용해 중복 정의를 피한다.
export const articleRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  original_content: z.string(),
  summary: z.string(),
  five_line_summary: z.array(z.string()),
  importance: z.array(importanceItemSchema),
  keywords: z.array(keywordSchema),
  companies: z.array(companySchema),
  technologies: z.array(technologySchema),
  article_counter_perspective: counterPerspectiveSchema,
  // 이 필드가 생기기 전에 저장된 기사는 null, 아직 마이그레이션(add_personal_impact.sql)을
  // 돌리지 않아 컬럼 자체가 없으면 undefined로 돌아온다. 두 경우 모두 허용한다.
  personal_impact: personalImpactSchema.nullish(),
  user_opinion: z.string().nullish(),
  expansion_questions: z.array(z.string()).nullish(),
  opinion_counter_result: opinionCounterSchema.nullish(),
  source_url: z.string().nullable(),
  final_url: z.string().nullable(),
  source_name: z.string().nullable(),
  published_at: z.string().nullable(),
  author: z.string().nullable(),
  input_type: inputTypeSchema,
  extraction_method: extractionMethodSchema.nullable(),
  content_hash: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type ArticleRow = z.infer<typeof articleRowSchema>;

// POST /api/articles 요청 본문. analysis는 기존 analysisResultSchema를 그대로 중첩 재사용한다.
export const createArticleRequestSchema = z.object({
  originalContent: z.string().min(1),
  analysis: analysisResultSchema,
  inputType: inputTypeSchema.default("text"),
  ...sourceMetadataFields,
  opinion: z.string().optional(),
  expandQuestions: z.array(z.string()).optional(),
  counterResult: opinionCounterSchema.optional(),
});
export type CreateArticleRequest = z.infer<typeof createArticleRequestSchema>;

// PATCH /api/articles/[id] 요청 본문 — 의견/질문/반론 등 부분 수정. 출처 메타데이터도 필요하면 고칠 수 있다.
export const updateArticleRequestSchema = z
  .object({
    analysis: analysisResultSchema.optional(),
    originalContent: z.string().min(1).optional(),
    inputType: inputTypeSchema.optional(),
    sourceUrl: z.string().nullable().optional(),
    finalUrl: z.string().nullable().optional(),
    sourceName: z.string().nullable().optional(),
    publishedAt: z.string().nullable().optional(),
    author: z.string().nullable().optional(),
    extractionMethod: extractionMethodSchema.nullable().optional(),
    opinion: z.string().nullable().optional(),
    expandQuestions: z.array(z.string()).nullable().optional(),
    counterResult: opinionCounterSchema.nullable().optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, { message: "수정할 내용이 없습니다." });
export type UpdateArticleRequest = z.infer<typeof updateArticleRequestSchema>;

// GET /api/articles 쿼리 파라미터.
export const listArticlesQuerySchema = z.object({
  title: z.string().optional(),
  keyword: z.string().optional(),
});
export type ListArticlesQuery = z.infer<typeof listArticlesQuerySchema>;
