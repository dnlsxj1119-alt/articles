import { z } from "zod";

// URL 형식의 상세 검증(프로토콜, 사설 IP 차단 등)은 ssrf-guard.ts에서 책임진다.
// 여기서는 요청 형태만 검증한다.
export const extractArticleRequestSchema = z.object({
  url: z.string().min(1),
});
export type ExtractArticleRequest = z.infer<typeof extractArticleRequestSchema>;
