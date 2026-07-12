import { z } from "zod";

// AI 응답(JSON)을 파싱한 뒤 이 스키마로 형태와 세부 규칙(.min, .length 등)을 검증한다.

export const mentionTypeSchema = z.enum(["direct", "inferred"]);

export const keywordTypeSchema = z.enum([
  "기업",
  "기술",
  "정책",
  "국가",
  "시장",
  "제품",
  "공정",
  "기타",
]);

export const technologyCategorySchema = z.enum([
  "메모리",
  "공정",
  "패키징",
  "장비",
  "소재",
  "설계",
  "소프트웨어",
  "기타",
]);

export const importanceItemSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
});

export const keywordSchema = z.object({
  name: z.string().min(1),
  type: keywordTypeSchema,
});

export const companySchema = z.object({
  name: z.string().min(1),
  mentionType: mentionTypeSchema,
  reason: z.string().min(1),
});

export const technologySchema = z.object({
  name: z.string().min(1),
  category: technologyCategorySchema,
  mentionType: mentionTypeSchema,
  reason: z.string().min(1),
});

export const counterPerspectiveSchema = z.object({
  summary: z.string().min(1),
  arguments: z.array(z.string().min(1)).min(1),
  assumptions: z.array(z.string().min(1)).min(1),
});

// fiveLineSummary는 정확히 5개 항목이어야 한다 (요구사항).
export const analysisResultSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  fiveLineSummary: z.array(z.string().min(1)).length(5),
  importance: z.array(importanceItemSchema).min(1),
  keywords: z.array(keywordSchema).min(1),
  companies: z.array(companySchema),
  technologies: z.array(technologySchema),
  counterPerspective: counterPerspectiveSchema,
});

export type AnalysisResult = z.infer<typeof analysisResultSchema>;
export type ImportanceItem = z.infer<typeof importanceItemSchema>;
export type AnalysisKeyword = z.infer<typeof keywordSchema>;
export type RelatedCompany = z.infer<typeof companySchema>;
export type RelatedTechnology = z.infer<typeof technologySchema>;
export type CounterPerspective = z.infer<typeof counterPerspectiveSchema>;
export type MentionType = z.infer<typeof mentionTypeSchema>;
