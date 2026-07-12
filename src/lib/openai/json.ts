// 일부 모델(특히 OpenAI가 아닌 모델)은 순수 JSON 대신 마크다운 코드블록이나
// 부연 설명을 덧붙여서 응답하는 경우가 있다. JSON.parse 전에 이를 보정한다.
export function extractJsonPayload(text: string): string {
  const trimmed = text.trim();

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    return fenced[1].trim();
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }

  return trimmed;
}
