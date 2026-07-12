export interface JsonLdData {
  headline: string | null;
  articleBody: string | null;
  datePublished: string | null;
  author: string | null;
  publisherName: string | null;
}

function collectJsonLdNodes(value: unknown, acc: Record<string, unknown>[]): void {
  if (Array.isArray(value)) {
    for (const item of value) collectJsonLdNodes(item, acc);
    return;
  }
  if (value && typeof value === "object") {
    const node = value as Record<string, unknown>;
    acc.push(node);
    if (node["@graph"]) collectJsonLdNodes(node["@graph"], acc);
  }
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function extractPersonOrOrgName(value: unknown): string | null {
  if (typeof value === "string") return asNonEmptyString(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      const name = extractPersonOrOrgName(item);
      if (name) return name;
    }
    return null;
  }
  if (value && typeof value === "object") {
    return asNonEmptyString((value as Record<string, unknown>).name);
  }
  return null;
}

// schema.org NewsArticle/Article 계열 노드를 찾아 필드별로 채운다.
// @type을 엄격히 매칭하기보다, 각 필드(articleBody 등)의 존재 자체를 신호로 사용하고
// 여러 JSON-LD 블록에 필드가 흩어져 있어도 문서 순서상 처음 발견한 값을 채택한다.
export function extractJsonLdData(document: Document): JsonLdData {
  const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
  const nodes: Record<string, unknown>[] = [];

  for (const script of scripts) {
    const raw = script.textContent;
    if (!raw || !raw.trim()) continue;

    try {
      collectJsonLdNodes(JSON.parse(raw), nodes);
    } catch {
      continue;
    }
  }

  const data: JsonLdData = {
    headline: null,
    articleBody: null,
    datePublished: null,
    author: null,
    publisherName: null,
  };

  for (const node of nodes) {
    data.headline ??= asNonEmptyString(node.headline);
    data.articleBody ??= asNonEmptyString(node.articleBody);
    data.datePublished ??= asNonEmptyString(node.datePublished);
    data.author ??= extractPersonOrOrgName(node.author);
    data.publisherName ??= extractPersonOrOrgName(node.publisher);
  }

  return data;
}
