import type { AnalysisResult } from "@/types/analysis";
import type { SavedArticle, SavedArticleSummary } from "@/types/saved-article";
import type { ArticleRow } from "./article-schema";

export function rowToAnalysisResult(row: ArticleRow): AnalysisResult {
  return {
    title: row.title,
    summary: row.summary,
    fiveLineSummary: row.five_line_summary,
    importance: row.importance,
    keywords: row.keywords,
    companies: row.companies,
    technologies: row.technologies,
    counterPerspective: row.article_counter_perspective,
    personalImpact: row.personal_impact ?? null,
  };
}

export function rowToSavedArticle(row: ArticleRow): SavedArticle {
  return {
    id: row.id,
    originalContent: row.original_content,
    analysis: rowToAnalysisResult(row),
    inputType: row.input_type,
    sourceUrl: row.source_url,
    finalUrl: row.final_url,
    sourceName: row.source_name,
    publishedAt: row.published_at,
    author: row.author,
    extractionMethod: row.extraction_method,
    opinion: row.user_opinion ?? "",
    expandQuestions: row.expansion_questions ?? null,
    counterResult: row.opinion_counter_result ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function rowToSavedArticleSummary(row: ArticleRow): SavedArticleSummary {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    keywords: row.keywords.map((k) => k.name),
    hasOpinion: Boolean(row.user_opinion && row.user_opinion.trim().length > 0),
  };
}
