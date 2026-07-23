import { requestStructuredJson } from "./request-json";
import {
  ANALYSIS_STEP1_SYSTEM_PROMPT,
  ANALYSIS_STEP2_SYSTEM_PROMPT,
  buildAnalysisInput,
  buildAnalysisStep2Input,
} from "./prompt";
import {
  analysisStep1Schema,
  analysisStep2Schema,
  type AnalysisStep1Result,
  type AnalysisStep2Result,
} from "./schema";

export interface AnalyzeArticleInput {
  title?: string;
  content: string;
}

export interface AnalyzeArticleStep2Input {
  title?: string;
  content: string;
  step1: AnalysisStep1Result;
}

export function analyzeArticleStep1(input: AnalyzeArticleInput): Promise<AnalysisStep1Result> {
  const userInput = buildAnalysisInput(input.title, input.content);
  return requestStructuredJson(ANALYSIS_STEP1_SYSTEM_PROMPT, userInput, analysisStep1Schema);
}

export function analyzeArticleStep2(input: AnalyzeArticleStep2Input): Promise<AnalysisStep2Result> {
  const userInput = buildAnalysisStep2Input(input.title, input.content, input.step1);
  return requestStructuredJson(ANALYSIS_STEP2_SYSTEM_PROMPT, userInput, analysisStep2Schema);
}
