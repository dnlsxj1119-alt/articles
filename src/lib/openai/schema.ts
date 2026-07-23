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

// 이 기사가 "나"(반도체 업계 취업을 준비 중인 한국 거주 대학생)에게 갖는 의미.
export const personalImpactSchema = z.object({
  summary: z.string().min(1),
  opportunities: z.array(z.string().min(1)).min(1),
  risks: z.array(z.string().min(1)).min(1),
});

// fiveLineSummary는 정확히 5개 항목이어야 한다 (요구사항).
// personalImpact는 nullable — 이 필드가 생기기 전에 저장된 기사는 null로 남는다.
export const analysisResultSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  fiveLineSummary: z.array(z.string().min(1)).length(5),
  importance: z.array(importanceItemSchema).min(1),
  keywords: z.array(keywordSchema).min(1),
  companies: z.array(companySchema),
  technologies: z.array(technologySchema),
  counterPerspective: counterPerspectiveSchema,
  personalImpact: personalImpactSchema.nullable(),
});

// 분석을 두 단계로 나눠 순차 호출한다 (첫 응답이 빨리 오도록).
// 1단계: 본문에서 바로 뽑아낼 수 있는 객관적 정보만.
export const analysisStep1Schema = analysisResultSchema.pick({
  title: true,
  summary: true,
  fiveLineSummary: true,
  keywords: true,
});
export type AnalysisStep1Result = z.infer<typeof analysisStep1Schema>;

// 2단계: 해석·추론이 필요한 분석적 정보. personalImpact는 이 단계에서 항상 채워야 한다.
export const analysisStep2Schema = z.object({
  importance: analysisResultSchema.shape.importance,
  companies: analysisResultSchema.shape.companies,
  technologies: analysisResultSchema.shape.technologies,
  counterPerspective: analysisResultSchema.shape.counterPerspective,
  personalImpact: personalImpactSchema,
});
export type AnalysisStep2Result = z.infer<typeof analysisStep2Schema>;

export type AnalysisResult = z.infer<typeof analysisResultSchema>;
export type ImportanceItem = z.infer<typeof importanceItemSchema>;
export type AnalysisKeyword = z.infer<typeof keywordSchema>;
export type RelatedCompany = z.infer<typeof companySchema>;
export type RelatedTechnology = z.infer<typeof technologySchema>;
export type CounterPerspective = z.infer<typeof counterPerspectiveSchema>;
export type PersonalImpact = z.infer<typeof personalImpactSchema>;
export type MentionType = z.infer<typeof mentionTypeSchema>;
