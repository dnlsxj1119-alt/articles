import { requestStructuredJson } from "./request-json";
import { ANALYSIS_SYSTEM_PROMPT, buildAnalysisInput } from "./prompt";
import { analysisResultSchema, type AnalysisResult } from "./schema";

export interface AnalyzeArticleInput {
  title?: string;
  content: string;
}

export function analyzeArticle(input: AnalyzeArticleInput): Promise<AnalysisResult> {
  const userInput = buildAnalysisInput(input.title, input.content);
  return requestStructuredJson(ANALYSIS_SYSTEM_PROMPT, userInput, analysisResultSchema);
}
