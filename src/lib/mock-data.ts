import { Article } from "@/types/article";

// OpenAI / Supabase 연동 전, 화면 확인용으로만 사용하는 임시 데이터.
export const SAMPLE_ARTICLE: Article = {
  id: "sample-1",
  source: "text",
  title: "삼성전자, 차세대 HBM4 양산 준비 착수",
  content:
    "삼성전자가 차세대 고대역폭메모리(HBM4) 양산을 위한 공정 준비에 착수했다고 밝혔다. " +
    "업계에서는 AI 가속기 수요 증가에 따라 HBM 시장 경쟁이 더욱 치열해질 것으로 전망하고 있다. " +
    "SK하이닉스와 마이크론 역시 관련 제품 개발에 속도를 내고 있는 것으로 알려졌다.",
  createdAt: new Date().toISOString(),
};

export function createArticleId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `article-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
