// 대표 키워드만 우선 지원하는 한국어 -> 영어 검색어 확장 맵.
// 일반적인 번역 시스템이 아니라, 반도체 업계에서 자주 쓰는 용어만 최소한으로 다룬다.
const KEYWORD_EXPANSION: Record<string, string[]> = {
  hbm: ["HBM", "High Bandwidth Memory"],
  packaging: ["Packaging", "Advanced Packaging"],
  패키징: ["Packaging", "Advanced Packaging"],
  euv: ["EUV", "Lithography"],
  ai: ["AI", "AI Semiconductor"],
  gpu: ["GPU", "NVIDIA"],
  nvidia: ["NVIDIA"],
  tsmc: ["TSMC"],
  micron: ["Micron"],
  삼성전자: ["Samsung Electronics", "Samsung Semiconductor"],
  sk하이닉스: ["SK hynix"],
  "sk 하이닉스": ["SK hynix"],
};

export function expandToEnglishTerms(query: string): string[] {
  const key = query.trim().toLowerCase();
  return KEYWORD_EXPANSION[key] ?? [query.trim()];
}

// Google News RSS 쿼리 문법(OR)으로 조합한다. 공백이 있는 구는 따옴표로 묶어 구 단위 검색이 되게 한다.
export function buildOrQuery(terms: string[]): string {
  const unique = Array.from(new Set(terms.map((t) => t.trim()).filter(Boolean)));
  if (unique.length === 0) return "";
  if (unique.length === 1) return unique[0];
  return unique.map((t) => (t.includes(" ") ? `"${t}"` : t)).join(" OR ");
}
