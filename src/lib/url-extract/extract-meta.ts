export interface MetaTagData {
  ogTitle: string | null;
  ogSiteName: string | null;
  metaAuthor: string | null;
  articlePublishedTime: string | null;
}

function getMetaContent(document: Document, selector: string): string | null {
  const content = document.querySelector(selector)?.getAttribute("content");
  return content && content.trim() ? content.trim() : null;
}

export function extractMetaTagData(document: Document): MetaTagData {
  return {
    ogTitle: getMetaContent(document, 'meta[property="og:title"]'),
    ogSiteName: getMetaContent(document, 'meta[property="og:site_name"]'),
    metaAuthor: getMetaContent(document, 'meta[name="author"]'),
    articlePublishedTime: getMetaContent(document, 'meta[property="article:published_time"]'),
  };
}
