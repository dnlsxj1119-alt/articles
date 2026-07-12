import { createHash } from "node:crypto";

// 원문 기사 본문 기준으로 중복 저장을 판단한다 (제목은 AI가 매번 다르게 생성할 수 있어 기준으로 쓰지 않는다).
export function hashArticleContent(originalContent: string): string {
  return createHash("sha256").update(originalContent.trim()).digest("hex");
}
