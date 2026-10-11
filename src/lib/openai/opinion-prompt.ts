import { loadPrompt } from "./load-prompt";

function buildContext(articleContent: string, opinion: string): string {
  return `[기사 본문]\n${articleContent.trim()}\n\n[사용자 의견]\n${opinion.trim()}`;
}

export const OPINION_REFINE_SYSTEM_PROMPT = loadPrompt("opinion-refine");

export function buildRefineInput(articleContent: string, opinion: string): string {
  return buildContext(articleContent, opinion);
}

export const OPINION_EXPAND_SYSTEM_PROMPT = loadPrompt("opinion-expand");

export function buildExpandInput(articleContent: string, opinion: string): string {
  return buildContext(articleContent, opinion);
}

export const OPINION_COUNTER_SYSTEM_PROMPT = loadPrompt("opinion-counter");

export function buildCounterInput(articleContent: string, opinion: string): string {
  return buildContext(articleContent, opinion);
}
