import { z } from "zod";

// "문장 다듬기": 핵심 주장/의미는 유지한 채 문장만 다듬은 결과.
export const opinionRefineSchema = z.object({
  refinedText: z.string().min(1),
});
export type OpinionRefineResult = z.infer<typeof opinionRefineSchema>;

// "생각 확장하기": 의견을 대신 써주지 않고, 추가로 고민할 질문 정확히 3개.
export const opinionExpandSchema = z.object({
  questions: z.array(z.string().min(1)).length(3),
});
export type OpinionExpandResult = z.infer<typeof opinionExpandSchema>;

// "내 의견에 대한 반론 생성".
export const opinionCounterSchema = z.object({
  opinionSummary: z.string().min(1),
  premises: z.array(z.string().min(1)).min(1),
  challengePoints: z.array(z.string().min(1)).min(1),
  alternativeInterpretations: z.array(z.string().min(1)).min(1),
  infoToVerify: z.array(z.string().min(1)).min(1),
});
export type OpinionCounterResult = z.infer<typeof opinionCounterSchema>;
