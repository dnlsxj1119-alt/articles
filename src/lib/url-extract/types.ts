export interface ExtractedArticle {
  title: string | null;
  content: string;
}

export type ExtractionMethod = "jsonld" | "readability";
